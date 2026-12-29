import { fotmobExpected } from '../src/app/lib/expectedStats.ts';
import { integrityFields, leagueWeek, matchIntegrity } from '../src/app/lib/matchIntegrity.ts';
import { recoveryFields } from './recovery-fields.mjs';
import verified from './backfills/reviewed-corrections-001.json' with { type: 'json' };

const competitions = {
  Barcelona: new Set(['La Liga', 'Champions Lg', 'Copa del Rey', 'Supercopa de Espana']),
  Spain: new Set(['FIFA World Cup', 'UEFA Euro', 'UEFA Euro Qualifying', 'UEFA Nations League', 'WCQ', 'Friendlies (M)', 'Friendly']),
};

const locationValues = new Set(['Home', 'Away', 'Neutral']);
const positions = new Set(['AM', 'FW', 'LW', 'RM', 'RW', 'WB']);
const requiredCounts = [
  'penalty_goals', 'penalty_attempts', 'shots_total', 'shots_on_target', 'touches',
  'passes_completed', 'passes_attempted', 'tackles', 'interceptions', 'blocks',
];
const stages = {
  'Champions Lg': ['Group stage', 'League Phase', 'Knockout phase play-offs', 'Round of 16', 'Quarter-finals', 'Semi-finals', 'Final'],
  'Copa del Rey': ['First Round', 'Second Round', 'Round of 32', 'Round of 16', 'Quarter-finals', 'Semi-finals', 'Final'],
  'Supercopa de Espana': ['Semi-finals', 'Final'],
  'FIFA World Cup': ['Group Stage', 'Round of 32', 'Round of 16', 'Quarterfinals', 'Semifinals', 'Final'],
  'UEFA Euro': ['Group stage', 'Round of 16', 'Quarter-finals', 'Semi-finals', 'Final'],
  'UEFA Euro Qualifying': ['Group stage'],
  'UEFA Nations League': ['League A', 'Quarter-finals', 'Semi-finals', 'Final'],
  'WCQ': ['First Round', 'Second Round'],
  'Friendly': ['Friendly'],
  'Friendlies (M)': ['Friendlies (M)'],
};
const opponentAliases = new Map([
  ['fc barcelona', 'Barcelona'],
  ['real betis', 'Betis'],
  ['levante ud', 'Levante'],
  ['borussia dortmund', 'Dortmund'],
  ['paris saint-germain', 'Paris S-G'],
  ['paris saint germain', 'Paris S-G'],
  ['psg', 'Paris S-G'],
  ['real madrid cf', 'Real Madrid'],
  ['fc bayern munchen', 'Bayern Munich'],
  ['fc bayern munich', 'Bayern Munich'],
  ['bayern munchen', 'Bayern Munich'],
  ['atletico de madrid', 'Atletico Madrid'],
  ['atleti', 'Atletico Madrid'],
  ['inter milan', 'Inter'],
]);

function requireValue(condition, message) {
  if (!condition) throw new Error(message);
}

function readNumber(value, field, { min = 0, max = 1000, integer = true } = {}) {
  requireValue(
    Number.isFinite(value) && value >= min && value <= max && (!integer || Number.isInteger(value)),
    `Invalid ${field}`,
  );
  return value;
}

function readText(value, field) {
  requireValue(typeof value === 'string' && value.trim().length > 0 && value.length <= 120, `Invalid ${field}`);
  return value.trim();
}

function readRound(value, competition) {
  const round = readText(value, 'round');
  if (competition === 'La Liga') {
    const number = leagueWeek(round);
    requireValue(number, 'Expected a La Liga matchweek from 1 to 38');
    return `Matchweek ${number}`;
  }
  const label = competition === 'UEFA Nations League' ? round.split(',')[0].trim() : round;
  const normalized = stages[competition].find(stage => stage.toLowerCase() === label.toLowerCase());
  requireValue(normalized, `Unrecognized round for ${competition}`);
  return normalized;
}

function readOpponent(value) {
  const name = readText(value, 'opponent').normalize('NFD').replace(/\p{Diacritic}/gu, '');
  return opponentAliases.get(name.toLowerCase()) ?? name;
}

function expectedFields(input) {
  const { expected_source_url: url, fotmob_xg: xg, fotmob_npxg: npxg, fotmob_xa: xa } = input;
  if (url == null && xg == null && npxg == null && xa == null) return {};
  const report = typeof url === 'string' && fotmobExpected(input);
  requireValue(report, 'Expected a FotMob match report for Lamine Yamal with valid fotmob_xg or fotmob_xa');
  requireValue(input.ball_recoveries_source_url == null || input.ball_recoveries_source_url === url,
    'FotMob expected stats and recoveries must use the same report');
  // The display reader hides invalid metrics; reject them instead of silently dropping a supplied value.
  requireValue(report.xg === (xg ?? null), 'Invalid fotmob_xg');
  requireValue(report.npxg === (npxg ?? null), 'Invalid fotmob_npxg');
  requireValue(report.xa === (xa ?? null), 'Invalid fotmob_xa');
  return { expected_source_url: url, fotmob_xg: report.xg, fotmob_npxg: report.npxg, fotmob_xa: report.xa };
}

export function parseAppearance(fixture, { stats, fotmobId }) {
  const { team, date, competition, location, opponent, teamGoals, opponentGoals, shootoutOutcome } = fixture;
  requireValue(['starting', 'substitute'].includes(fixture.participation)
    && stats.start === (fixture.participation === 'starting'), 'Unconfirmed appearance or starter mismatch');
  requireValue(stats.assistDefinition === 'opta', 'Only verified Opta assists are supported');
  requireValue(/^[1-9]\d+$/.test(fotmobId) &&
    stats.ball_recoveries_source_url === `https://www.fotmob.com/match/${fotmobId}?player=1467236`, 'Conflicting player report');
  requireValue(!fixture.round || !stats.round || readRound(fixture.round, competition) === readRound(stats.round, competition),
    'Competition rounds disagree');
  const year = Number(date.slice(0, 4));
  // Spain's summer tournaments belong to the season that just ended.
  const start = year - Number(Number(date.slice(5, 7)) < (team === 'Spain' ? 8 : 7));
  return parseMatch({
    ...stats, team, date, competition, location, opponent, teamGoals, opponentGoals, shootoutOutcome,
    round: fixture.round ?? stats.round, season: start + '/' + String(start + 1).slice(-2), finished: true,
    sourceUrl: stats.ball_recoveries_source_url, rating: null, motm: null, progressive_passes: null,
    progressive_carries: null, pass_completion_pct: null,
  }, true).match;
}

export function parseMatch(input, automatic = false) {
  requireValue(input && typeof input === 'object' && input.finished === true, 'Expected a verified finished match');
  const { team, date, season, competition, location } = input;
  requireValue(Object.hasOwn(competitions, team), 'Expected Barcelona or Spain');
  requireValue(competitions[team].has(competition), 'Unknown competition label for the team');
  requireValue(locationValues.has(location), 'Expected Home, Away, or Neutral');
  requireValue(typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date), 'Expected an ISO match date');
  const matchDay = new Date(`${date}T00:00:00Z`);
  requireValue(Number.isFinite(+matchDay) && matchDay.toISOString().slice(0, 10) === date, 'Invalid match date');
  requireValue(+matchDay <= Date.now(), 'Match date is in the future');
  const year = matchDay.getUTCFullYear();
  requireValue(typeof season === 'string' && /^\d{4}\/\d{2}$/.test(season), 'Invalid season format');
  const seasonStart = Number(season.slice(0, 4));
  requireValue(
    [seasonStart, seasonStart + 1].includes(year)
      && (team !== 'Barcelona' || seasonStart === (matchDay.getUTCMonth() < 6 ? year - 1 : year))
      && season.slice(-2) === String(seasonStart + 1).slice(-2),
    'Invalid season for the match date',
  );
  const source = new URL(readText(input.sourceUrl, 'source URL'));
  if (!automatic) requireValue(
    source.origin === 'https://www.sofascore.com' && !source.username && !source.password && /^\/football\/match\/.+/.test(source.pathname),
    'Expected a public Sofascore football match URL',
  );
  requireValue(typeof input.start === 'boolean' && (input.motm == null || typeof input.motm === 'boolean'), 'Verify starter and player-of-the-match status');
  const teamGoals = readNumber(input.teamGoals, 'team goals', { max: 30 });
  const opponentGoals = readNumber(input.opponentGoals, 'opponent goals', { max: 30 });
  let outcome = teamGoals === opponentGoals ? 'D' : teamGoals > opponentGoals ? 'W' : 'L';
  if (input.shootoutOutcome !== undefined) {
    requireValue(outcome === 'D' && ['W', 'L'].includes(input.shootoutOutcome), 'Invalid shootout outcome');
    outcome = input.shootoutOutcome;
  }
  const attempts = readNumber(input.take_ons_attempted, 'dribble attempts');
  const goals = readNumber(input.goals, 'goals', { max: teamGoals });
  // Existing match jobs send the standard assist count without a definition tag.
  requireValue(input.assistDefinition === undefined || input.assistDefinition === 'opta',
    'Only Opta goal assists are supported. Review the scoring events before importing.');
  const position = automatic && input.position == null ? null
    : readText(input.position, 'position').split(',').map(value => value.trim().toUpperCase());
  requireValue(!position || position.every(value => positions.has(value)), 'Expected an existing position code, such as RW');
  const recoveries = input.ball_recoveries == null && input.ball_recoveries_source_url == null
    ? {} : recoveryFields(input.ball_recoveries, input.ball_recoveries_source_url);
  const match = {
    ...recoveries,
    ...expectedFields(input),
    date, season, year, team, competition, location,
    type: team === 'Barcelona' ? 'Club' : 'International',
    opponent: readOpponent(input.opponent),
    day: new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' }).format(matchDay),
    round: readRound(input.round, competition),
    start: input.start,
    position: position?.join(',') ?? null,
    result_score: `${teamGoals}-${opponentGoals}`,
    result_outcome: outcome,
    goals,
    assists: readNumber(input.assists, 'assists', { max: teamGoals - goals }),
    minutes: readNumber(input.minutes, 'minutes', { min: 1, max: 120 }),
    yellow_cards: readNumber(input.yellow_cards, 'yellow cards', { max: 2 }),
    red_cards: readNumber(input.red_cards, 'red cards', { max: 1 }),
    take_ons_attempted: attempts,
    take_ons_successful: readNumber(input.take_ons_successful, 'successful dribbles', { max: attempts }),
    motm: input.motm ?? null,
    rating: input.rating == null ? null : readNumber(input.rating, 'Sofascore rating', { min: 3, max: 10, integer: false }),
  };
  for (const field of requiredCounts) {
    match[field] = automatic && field === 'blocks' ? null : readNumber(input[field], field);
  }
  requireValue(match.shots_on_target <= match.shots_total, 'Shots on target exceed total shots');
  requireValue(match.penalty_goals <= match.penalty_attempts && match.penalty_goals <= goals, 'Invalid penalty totals');
  for (const field of ['progressive_passes', 'progressive_carries']) {
    match[field] = input[field] == null ? null : readNumber(input[field], field);
  }
  requireValue(match.progressive_passes == null || match.progressive_passes <= match.passes_completed,
    'Progressive passes exceed completed passes');
  match.xg = automatic ? null : readNumber(input.xg, 'xg', { integer: false });
  match.xa = automatic ? null : readNumber(input.xa, 'xa', { integer: false });
  match.npxg = automatic || match.penalty_attempts === 0 ? match.xg : readNumber(input.npxg, 'npxg', { max: match.xg, integer: false });
  const { passes_completed: completed, passes_attempted: attempted } = match;
  const calculatedPercentage = attempted ? completed / attempted * 100 : 0;
  const percentage = input.pass_completion_pct ?? Number(calculatedPercentage.toFixed(automatic ? 0 : 2));
  match.pass_completion_pct = readNumber(percentage, 'pass completion percent', { max: 100, integer: false });
  return { match, sourceUrl: source.href };
}

function preflight(match, history, notes, write) {
  const { errors, review } = matchIntegrity(match, history ?? [], verified);
  requireValue(!errors.length, errors.join('; '));
  const result = { archiveChecked: history !== null, review };
  if (write) {
    requireValue(notes === undefined || (notes && typeof notes === 'object' && !Array.isArray(notes)
      && Object.keys(notes).every(key => review.some(({ code }) => code === key))),
    'Unexpected integrityReview. Supply only the exact review codes for this match.');
    const unresolved = review.filter(({ code }) => {
      const note = notes?.[code];
      return note?.date !== match.date || typeof note.reason !== 'string' || note.reason.trim().length < 12;
    });
    requireValue(!unresolved.length,
      'Review before publishing: ' + unresolved.map(({ code, reason }) => code + ' (' + reason + ')').join('; ')
      + '. Correct the values or explain each one with at least 12 characters: '
      + JSON.stringify({ integrityReview: Object.fromEntries(unresolved.map(({ code }) =>
        [code, { date: match.date, reason: '' }])) }));
    if (review.length) result.integrityReview = Object.fromEntries(review.map(({ code }) =>
      [code, { date: match.date, reason: notes[code].reason.trim() }]));
  }
  return result;
}

export async function importMatch(match, notes, write, { env = process.env, request: send = fetch, verify } = {}) {
  // The scheduler explicitly loads the workspace's .env file before invoking the script.
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const key = write ? env.SUPABASE_SERVICE_ROLE_KEY : env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!write && !verify && !(url && key)) {
    return { status: 'dry_run', row: match, ...preflight(match, null, notes, false) };
  }
  requireValue(url && key, 'Missing server-side Supabase configuration');
  const project = new URL(url);
  requireValue(project.protocol === 'https:' && /^[a-z0-9-]+\.supabase\.co$/.test(project.host)
    && !project.username && !project.password, 'Unexpected Supabase project URL');
  const relation = new URL('/rest/v1/yamal_matches', project);
  const headers = { apikey: key };
  if (key.split('.').length === 3) headers.Authorization = `Bearer ${key}`;

  async function request(method, query, body) {
    const target = new URL(relation);
    target.search = new URLSearchParams(query).toString();
    const response = await send(target, {
      method, redirect: 'error', signal: AbortSignal.timeout(15_000),
      headers: body ? { ...headers, 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=representation' } : headers,
      body: body && JSON.stringify(body),
    });
    if (!response.ok) {
      const failure = await response.json().catch(() => ({}));
      const code = /^[\dA-Z]+$/.test(failure.code ?? '') ? ` (${failure.code})` : '';
      throw new Error(`Supabase ${method} failed with HTTP ${response.status}${code}`);
    }
    return response.json();
  }

  async function findMatch() {
    const rows = await request('GET', {
      select: ['id', ...Object.keys(match)].join(','),
      team: `eq.${match.team}`,
      date: `eq.${match.date}`,
    });
    if (rows.length === 0) return null;
    const [row] = rows;
    requireValue(
      rows.length === 1 && row.team === match.team && row.date === match.date
        && typeof row.opponent === 'string' && readOpponent(row.opponent).toLowerCase() === match.opponent.toLowerCase()
        && row.competition === match.competition,
      'Conflicting match row for this team and date. Review it before importing.',
    );
    const changed = Object.entries(match).filter(([field, value]) => {
      if (field === 'opponent' || value === null) return false;
      if (field === 'result_score') return row[field]?.replace('–', '-') !== value;
      if (typeof value === 'number') return row[field] == null || Number(row[field]) !== value;
      return row[field] !== value;
    }).map(([field]) => field);
    requireValue(!changed.length,
      'Existing match statistics differ: ' + changed.join(', ') + '. Review the fixture before retrying.');
    return row;
  }

  async function readHistory() {
    const history = [];
    // Page by ID until exhausted, even if the server caps pages below our limit.
    for (;;) {
      const page = await request('GET', {
        select: ['id', ...integrityFields].join(','), order: 'id.desc', limit: '500',
        ...(history.length ? { id: 'lt.' + history.at(-1).id } : {}),
      });
      requireValue(Array.isArray(page), 'Invalid archive response');
      if (!page.length) break;
      for (const row of page) {
        requireValue(Number.isSafeInteger(row.id) && row.id > 0 && (!history.length || history.at(-1).id > row.id)
          && integrityFields.every(field => Object.hasOwn(row, field)), 'Incomplete or unordered match archive');
        history.push(row);
      }
    }
    requireValue(history.length, 'Empty match archive; review access before importing');
    return history;
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    // Recheck against concurrent inserts before allocating the next ID on retry.
    const history = await readHistory();
    requireValue(!history.some(row => row.date === match.date && row.team !== match.team),
      'Another team already has an appearance on this date');
    if (write || verify) {
      const existing = await findMatch();
      if (existing) {
        verify?.(existing);
        return { status: 'already_present', row: existing };
      }
    }
    const checks = preflight(match, history, notes, write || Boolean(verify));
    const id = history[0].id + 1;
    requireValue(Number.isSafeInteger(id) && id > 0 && id <= 2_147_483_647, 'Invalid next match ID');

    const row = { ...match, id };
    verify?.(row);
    if (!write) return { status: 'dry_run', row: verify ? row : match, ...checks };
    const inserted = await request('POST', { on_conflict: 'id' }, row);
    if (inserted.length === 0) continue;
    const stored = await findMatch();
    requireValue(stored?.id === id, 'Could not read back the saved match');
    return { status: 'inserted', row: stored, ...checks };
  }
  throw new Error('Could not allocate the next consecutive match ID after three attempts');
}
