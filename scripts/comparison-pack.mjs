import assert from 'node:assert/strict';
import archive from './backfills/score-sequences.json' with { type: 'json' };
import { postMatch } from '../src/app/lib/postMatch.ts';
import { messiArchive } from '../src/app/lib/messiArchive.ts';
import { ronaldoArchive } from '../src/app/lib/ronaldoArchive.ts';
import { buildMatchup, compareAt } from '../src/app/lib/careerRace.ts';
import { barRace } from '../src/app/lib/barRace.ts';
import { comparisonPost } from '../src/app/lib/comparisonFinding.ts';
import { shortDate } from '../src/app/lib/careerRaceLabels.ts';

const defaultSequences = [...archive.reports, ...postMatch.sequence];
const opponents = [
  { rival: 'both', archive: { messi: messiArchive, ronaldo: ronaldoArchive } },
  { rival: 'messi', archive: messiArchive },
  { rival: 'ronaldo', archive: ronaldoArchive },
];

function appearance(row) {
  const { id, date, team, opponent, goals, score } = row;
  assert.ok(team === 'Barcelona' || team === 'Spain', 'Invalid team');
  assert.ok(typeof opponent === 'string' && opponent.trim() && !/[<>\r\n]/u.test(opponent), 'Invalid opponent');
  assert.ok(Array.isArray(goals), 'Missing scoring events');
  const events = new Set();
  let scored = 0, assisted = 0, teamGoals = 0;
  for (const { event, side, role } of goals) {
    assert.ok(Number.isSafeInteger(event) && event > 0 && !events.has(event), 'Invalid or duplicate scoring event');
    events.add(event);
    assert.ok(side === 'for' || side === 'against', 'Invalid scoring side');
    assert.ok(role === null || (side === 'for' && (role === 'goal' || role === 'assist')), 'Invalid goal attribution');
    if (side === 'for') teamGoals++;
    if (role === 'goal') scored++;
    if (role === 'assist') assisted++;
  }
  assert.equal(teamGoals + '-' + (goals.length - teamGoals), score, 'Score does not match events for #' + id);
  return { id, date, type: team === 'Spain' ? 'International' : 'Club', opponent,
    goals: scored, assists: assisted, minutes: null };
}

function clipFor(log, rival, context) {
  const equalGames = buildMatchup(log, rival, 'games', 'all');
  const race = equalGames.limited ? buildMatchup(log, rival, 'age', 'all') : equalGames;
  const score = compareAt(race, race.max);
  assert.ok(!race.limited && score.yamal.games === log.length && score.yamal.last?.id === log.at(-1).id,
    'Extend the ' + rival.rival + ' archive before generating this fixture');
  assert.ok(score.entries.every(({ line }) => Number.isSafeInteger(line.ga)), 'Incomplete comparison');
  const post = comparisonPost({ race, score, stat: 'ga', locale: 'en' }, null);
  const film = barRace({ race, stat: 'ga', at: score.at });
  const caption = [context, post.caption, post.url].join('\n');
  return { slug: new URL(post.url).pathname.slice(1), film, caption, url: post.url };
}

export function comparisonPack(id, sequences = defaultSequences) {
  // Historical IDs are not in appearance order. Only the selected prefix can enter the race.
  const seen = new Set();
  for (const [i, row] of sequences.entries()) {
    assert.ok(Number.isSafeInteger(row?.id) && row.id > 0 && !seen.has(row.id), 'Invalid or duplicate fixture ID');
    seen.add(row.id);
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(row.date) && Number.isFinite(Date.parse(row.date)) &&
      new Date(row.date).toISOString().slice(0, 10) === row.date &&
      (!i || sequences[i - 1].date < row.date), 'Invalid or unordered fixture date');
  }
  const index = sequences.findIndex(row => row.id === id);
  assert.ok(index >= 0, 'No verified appearance for #' + id);
  const { date, team, opponent } = sequences[index];
  const log = sequences.slice(0, index + 1).map(appearance);
  const { goals, assists } = log.at(-1);
  const context = 'Yamal for ' + team + ' vs ' + opponent + ' (' + shortDate(date, 'en') + '): ' +
    goals + (goals === 1 ? ' goal' : ' goals') + ', ' + assists + (assists === 1 ? ' assist.' : ' assists.');
  return { id, date, team, opponent, games: log.length, clips: opponents.map(rival => clipFor(log, rival, context)) };
}
