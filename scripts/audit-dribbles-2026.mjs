// node --experimental-strip-types --env-file=.env --env-file=.env.local scripts/audit-dribbles-2026.mjs
// No writes, no provider API calls. Use the existing local PitchAPI seed cache.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { createClient } from '@supabase/supabase-js';
import { fixtures } from '../src/app/lib/pitchMatches.ts';
import { yamalId } from '../src/app/lib/topRight.ts';

const competitions = new Set(['La Liga', 'Champions Lg', 'Copa del Rey', 'Supercopa de Espana',
  'FIFA World Cup', 'UEFA Nations League', 'Friendly']);
const valid = n => Number.isSafeInteger(n) && n >= 0;
const validPair = (won, attempted) => valid(won) && valid(attempted) && won <= attempted;

export function auditDribbles2026(rows, pitch, expected) {
  if (!Array.isArray(expected) || expected.length !== 12 ||
      expected.some((n, i) => !valid(n) || (i && n < expected[i-1]))) throw Error('Invalid race totals');
  const byId = new Map(pitch.map(m => [m.id, m]));
  if (!byId.size || byId.size !== pitch.length) throw Error('Missing or duplicate PitchAPI matches');

  const monthly = Array(12).fill(0);
  const seen = new Set();
  const discrepancies = [];
  let friendlies = 0, excluded = 0, archived = 0, cached = 0;
  for (const row of rows) {
    const { id, date, competition, take_ons_successful: won, take_ons_attempted: attempted } = row;
    if (!valid(id) || seen.has(id) || !/^2026-\d\d-\d\d$/.test(date) ||
        !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date ||
        !competitions.has(competition) || !validPair(won, attempted)) throw Error('Invalid or duplicate archive row');
    seen.add(id);
    if (competition === 'Friendly') {
      friendlies++;
      excluded += won;
      continue;
    }
    monthly[Number(date.slice(5, 7)) - 1] += won;
    if (competition !== 'La Liga') continue;
    const match = byId.get(row.pitchapi_match_id);
    if (!match || match.date !== date || match.score !== row.result_score?.replace('–','-') ||
        !validPair(match.won, match.attempted)) throw Error('Invalid or unmatched league fixture #' + id);
    byId.delete(match.id);
    archived += won;
    cached += match.won;
    if (won !== match.won) discrepancies.push({
      id, date, opponent: row.opponent, pitchId: match.id, archive: won, pitch: match.won,
    });
  }
  if (byId.size) throw Error('PitchAPI appearances missing from the archive');
  const totals = monthly.map((_, i) => monthly.slice(0,i+1).reduce((sum, n) => sum + n, 0));
  const mismatches = totals.flatMap((actual, i) => actual === expected[i] ? [] :
    [{ month: i+1, actual, expected: expected[i] }]);
  return {
    league: { appearances: pitch.length, archived, cached, discrepancies },
    competitive: { appearances: rows.length - friendlies, monthly, totals, mismatches },
    friendlies: { appearances: friendlies, excluded },
  };
}

function cachedAppearances() {
  const dir = new URL('../.superpowers/pitch-api/', import.meta.url);
  const load = name => readFileSync(new URL(name, dir));
  const league = 'l_0ErfuF';
  const matches = [];
  for (const year of [2025, 2026]) {
    const raw = JSON.parse(load(year + '-' + league + '.json'));
    if (raw.league.id !== league) throw Error('Wrong league in cache');
    for (const game of fixtures(raw, league)) {
      if (!game.date.startsWith('2026-') || ![game.home,game.away].includes('Barcelona')) continue;
      const report = JSON.parse(gunzipSync(load(game.id + '-advanced-players.gz')));
      const lines = report.players.filter(p => p.player.id === yamalId);
      if (report.match_id !== game.id || lines.length > 1) throw Error('Invalid cached player report');
      if (!lines.length) continue;
      const home = game.home === 'Barcelona';
      if (lines[0].team_id !== (home ? game.homeId : game.awayId)) throw Error('Wrong team in cache');
      const { take_ons_won: won, take_ons: attempted } = lines[0].carrying;
      const score = home ? game.score : game.score.split('-').reverse().join('-');
      matches.push({ id: game.id, date: game.date, score, won, attempted });
    }
  }
  return matches;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { competitive2026 } = await import('../src/app/lib/competitiveDribbles.ts');
  const expected = competitive2026.players.find(p => p.id === yamalId)?.totals;
  const pitch = cachedAppearances();
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { auth: { persistSession: false } });
  const { data, count, error } = await db.from('yamal_matches')
    .select('id,date,competition,opponent,result_score,pitchapi_match_id,take_ons_successful,take_ons_attempted',
      { count: 'exact' })
    .gte('date','2026-01-01').lt('date','2027-01-01').order('date').limit(100);
  if (error || !data || data.length !== count || count !== 59) throw Error('Expected all 59 appearances for 2026');
  const audit = auditDribbles2026(data, pitch, expected);
  console.log(JSON.stringify(audit, null, 2));
  // Provider differences are diagnostic; only the competitive race must agree.
  if (audit.competitive.mismatches.length) process.exitCode = 1;
}
