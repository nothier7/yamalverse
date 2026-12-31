import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { leagues } from '../src/app/lib/pitchClient.ts';

// node --experimental-strip-types scripts/competitive-dribbles.mjs manifest.json reports.json
// Private manifest: {year,source,fixtures:[{id,date,league,kind,senior,outfield:[player IDs]}]}.
// Independently review the schedule AND all outfield appearances (including
// substitutes) across both seasons in the UTC calendar year. The builder
// cannot detect a match excluded from both inputs. Use canonical league and
// club names, stable m_ and p_ IDs and one provider's completed take-ons.
// kind: league | cup (all club cups) | international | friendly. Youth and
// friendly rows can omit outfield and need no report. All other rows must
// have a corresponding report in the second file, an array of:
// {source,id,date,league,lines:[{id,name,team,dribbles}]}.
// The public projection alone goes to stdout. This never publishes data.

const domestic = new Set(Object.values(leagues));
const kinds = new Set(['league', 'cup', 'international', 'friendly']);
const label = s => typeof s === 'string' && !!s.trim() && s.length <= 128 && !/[\p{Cc}<>]/u.test(s);
const playerId = id => typeof id === 'string' && /^p_[\w-]{1,48}$/.test(id);

function verifySchedule({year, source, fixtures}, reports) {
  if (!Number.isInteger(year) || year < 1900 || year > 9999 || !label(source) ||
      !Array.isArray(fixtures) || !Array.isArray(reports)) throw Error('Invalid year or source manifest');
  const expected = new Map();
  for (const fixture of fixtures) {
    const {id, date, league, kind, senior} = fixture;
    if (typeof id !== 'string' || !/^m_[\w-]{1,48}$/.test(id) || expected.has(id) ||
        typeof date !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(date) || !date.startsWith(year + '-') ||
        !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date ||
        !label(league) || !kinds.has(kind) || typeof senior !== 'boolean' ||
        (domestic.has(league) && kind !== 'league') ||
        (/\bfriendl(?:y|ies)\b/i.test(league) && kind !== 'friendly')) {
      throw Error('Duplicate or invalid manifest fixture');
    }
    expected.set(id, fixture);
  }
  const games = [];
  for (const report of reports) {
    const fixture = expected.get(report.id);
    if (!fixture || report.source !== source || report.date !== fixture.date || report.league !== fixture.league) {
      throw Error('Unexpected, duplicate or mismatched fixture report');
    }
    expected.delete(report.id);
    if (fixture.senior && fixture.kind !== 'friendly') games.push({fixture, lines:report.lines});
  }
  for (const fixture of expected.values()) {
    if (fixture.senior && fixture.kind !== 'friendly') throw Error('Missing fixture ' + fixture.id);
  }
  const scopes = new Set(games.map(({fixture}) => fixture.kind === 'league' ? fixture.league : fixture.kind));
  if (![...domestic, 'cup', 'international'].every(scope => scopes.has(scope))) {
    throw Error('Incomplete competition coverage');
  }
  return games.sort((a, b) => a.fixture.date.localeCompare(b.fixture.date));
}

export function competitiveDribbles(manifest, reports) {
  const players = new Map();
  for (const {fixture, lines} of verifySchedule(manifest, reports)) {
    const {id:match, date, league, kind, outfield} = fixture;
    if (!Array.isArray(outfield) || !outfield.length || !outfield.every(playerId) ||
        !Array.isArray(lines) || lines.length !== outfield.length || new Set(outfield).size !== outfield.length) {
      throw Error('Incomplete or duplicate outfield roster for ' + match);
    }
    const remaining = new Set(outfield);
    const month = Number(date.slice(5, 7));
    for (const line of lines) {
      const {id, name, team, dribbles} = line;
      if (!remaining.delete(id) || !label(name) || !label(team) ||
          ('source' in line && line.source !== manifest.source) ||
          !Number.isSafeInteger(dribbles) || dribbles < 0) {
        throw Error('Duplicate, unknown or invalid player reading for ' + match);
      }
      const player = players.get(id) ?? {id, name, eligible:false, total:0, totals:Array(12).fill(0), clubs:[]};
      if (player.name !== name) throw Error('Inconsistent identity for ' + id);
      player.eligible ||= kind === 'league' && domestic.has(league);
      player.total += dribbles;
      if (!Number.isSafeInteger(player.total)) throw Error('Invalid cumulative total for ' + id);
      player.totals[month - 1] += dribbles;
      if (kind !== 'international' && player.clubs.at(-1)?.club !== team) {
        player.clubs.push({month, club:team});
      }
      players.set(id, player);
    }
  }

  // Eligibility applies to the whole year, even ahead of a player's first
  // domestic league appearance. Keep this final group fixed for all 12 stops.
  const finalists = [...players.values()].filter(p => p.eligible)
    .sort((a, b) => b.total - a.total || a.id.localeCompare(b.id, 'en')).slice(0, 5);
  if (finalists.length < 5) throw Error('Fewer than five eligible players');
  return {year:manifest.year, players:finalists.map(({id, name, clubs, totals}) => {
    if (clubs.length > 2) throw Error('Multiple transfers cannot be represented for ' + id);
    for (let i = 1; i < totals.length; i++) totals[i] += totals[i - 1];
    return {id, name, club:clubs[0].club, totals, ...(clubs[1] ? {transfer:clubs[1]} : {})};
  })};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const paths = process.argv.slice(2);
  if (paths.length !== 2) throw Error('Expected manifest.json reports.json');
  const [manifest, reports] = await Promise.all(paths.map(async path => JSON.parse(await readFile(path, 'utf8'))));
  process.stdout.write(JSON.stringify(competitiveDribbles(manifest, reports), null, 2) + '\n');
}
