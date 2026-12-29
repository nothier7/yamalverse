import assert from 'node:assert/strict';
import test from 'node:test';
import { availability, nextGames, parseSchedule, readLineup, update, type Fixture } from './matchday.ts';

const now = Date.parse('2026-12-26T12:00Z');
const club = { id: '83', displayName: 'Barcelona' };
const country = { id: '164', displayName: 'Spain' };
const game = {
  id: '401882754', date: '2027-01-02T20:00Z', timeValid: true,
  status: { type: { name: 'STATUS_SCHEDULED', state: 'pre', completed: false } },
  competitors: [
    { homeAway: 'away', team: club },
    { homeAway: 'home', team: { id: '88', displayName: 'Espanyol' } },
  ],
};
const event = {
  id: game.id, date: game.date, timeValid: true, competitions: [game],
  league: { slug: 'esp.1', name: 'Spanish LALIGA' },
};
const derby: Fixture = {
  id: '401882754', team: 'Barcelona', home: 'Espanyol', away: 'Barcelona',
  competition: 'La Liga', kickoff: '2027-01-02T20:00Z', timed: true,
};

test('the earliest match across Spain and Barcelona wins, even when the schedules arrive unordered', () => {
  const nations = {
    ...game, id: '401936104', date: '2027-03-25T19:45Z',
    competitors: [
      { homeAway: 'home', team: country },
      { homeAway: 'away', team: { id: '478', displayName: 'France' } },
    ],
  };
  const spain = parseSchedule({ team: country, events: [{
    id: nations.id, date: nations.date, timeValid: true, competitions: [nations],
    league: { slug: 'uefa.nations', name: 'UEFA Nations League' },
  }] }, 'Spain', now);
  const later = { ...game, id: '999', date: '2027-04-02T19:00Z' };
  const barcelona = parseSchedule({ team: club, events: [
    { ...event, id: later.id, date: later.date, competitions: [later] }, event,
  ] }, 'Barcelona', now);
  assert.ok(barcelona);
  assert.deepEqual(barcelona[0], derby);
  assert.deepEqual(nextGames(barcelona, spain, now).map(f => f.id), ['401882754', '401936104', '999']);
  assert.deepEqual(nextGames(barcelona.slice(1), spain, Date.parse(game.date))[0], {
    id: '401936104', team: 'Spain', home: 'Spain', away: 'France',
    competition: 'UEFA Nations League', kickoff: '2027-03-25T19:45Z', timed: true,
  });
});

test('a date without a confirmed time remains a fixture but has no countdown', () => {
  for (const [timeValid, gameTime] of [[true, false], [false, true], [true, undefined]]) {
    const pending = { ...event, timeValid, competitions: [{ ...game, timeValid: gameTime }] };
    assert.deepEqual(parseSchedule({ team: club, events: [pending] }, 'Barcelona', now), [{ ...derby, timed: false }]);
  }
});

test('bad, unrelated, postponed and already started fixtures never replace the next match', () => {
  const invalid = [
    null, { ...game, id: '42' }, { ...game, date: 'invalid' }, { ...game, date: '2027-01-01T12:00' },
    { ...game, date: '2027Z' }, { ...game, date: '2027-02-30T12:00Z' },
    { ...game, competitors: [{ homeAway: 'home', team: { displayName: 'Espanyol' } }, game.competitors[0]] },
    { ...game, status: { type: { name: 'STATUS_POSTPONED' } } },
    { ...game, competitors: [{ homeAway: 'away', team: country }, game.competitors[1]] },
    { ...game, competitors: [{ homeAway: 'home', team: club }, game.competitors[0]] },
  ].map(value => ({ ...event, competitions: [value] }));
  const data = { team: club, events: [null, {}, ...invalid, event] };
  assert.deepEqual(parseSchedule(data, 'Barcelona', now), [derby]);
  assert.deepEqual(parseSchedule(data, 'Barcelona', Date.parse(game.date)), []);
  assert.equal(parseSchedule(data, 'Spain', now), null);
});

test('the offline fixture expires at kickoff and a valid empty schedule overrides it', () => {
  const offline = parseSchedule(null, 'Barcelona', now);
  assert.deepEqual(nextGames(offline, null, now), [derby]);
  assert.deepEqual(nextGames(offline, null, Date.parse(game.date)), []);
  const cleared = parseSchedule({ team: club, events: [] }, 'Barcelona', now);
  assert.deepEqual(nextGames(cleared, null, now), []);
});

const header = { id: game.id, competitions: [{ id: game.id, date: game.date }] };
const squad = Array.from({ length: 22 }, (_, i) => ({ athlete: { id: String(i + 1) }, starter: i < 11 }));
const yamal = { athlete: { id: '362150' }, starter: true };

function summary(roster: unknown[]) {
  return { header, rosters: [{ team: club, roster }] };
}

test('only a matching lineup distinguishes starting, on the bench and not in the squad', () => {
  const starting = summary([yamal, ...squad.slice(1)]);
  assert.equal(readLineup(starting, derby), 'starting');
  assert.equal(readLineup(summary([...squad, { ...yamal, starter: false }]), derby), 'bench');
  assert.equal(readLineup(summary(squad), derby), 'absent');
  assert.equal(readLineup(starting, { ...derby, id: '401882700' }), 'unknown');
  assert.equal(readLineup(starting, { ...derby, kickoff: '2027-01-02T17:00Z' }), 'unknown');
  assert.equal(readLineup({ header, rosters: [{ team: country, roster: [yamal, ...squad.slice(1)] }] }, derby), 'unknown');
});

test('partial, duplicated or malformed roster data cannot confirm selection or absence', () => {
  assert.equal(readLineup(null, derby), 'unknown');
  for (const roster of [
    squad.slice(0, 11), [yamal, ...squad], [...squad, squad[11]], [...squad, null],
    [...squad, { starter: false, athlete: { id: '' } }], [...squad, { athlete: yamal.athlete }],
  ]) {
    assert.equal(readLineup(summary(roster), derby), 'unknown');
  }
});

test('the club update is scoped to the derby, expires and yields to newer appearances or a lineup', () => {
  const last = '2026-12-02';
  const published = Date.parse('2026-12-29T18:00Z');
  assert.equal(update.date, '2026-12-29');
  assert.equal(availability(derby, 'unknown', last, published), 'update');
  assert.equal(availability(derby, 'unknown', undefined, published), 'unknown');
  assert.equal(availability(derby, 'unknown', '2026-12-30', published + 86400000), 'unknown');
  assert.equal(availability(derby, 'unknown', last, now), 'unknown');
  assert.equal(availability(derby, 'unknown', last, Date.parse(game.date)), 'unknown');
  assert.equal(availability({ ...derby, id: '401945504' }, 'unknown', last, published), 'unknown');
  assert.equal(availability(derby, 'bench', last, published), 'bench');
  assert.equal(availability(derby, 'absent', last, published), 'absent');
  const early = { ...derby, kickoff: '2027-01-02T17:00Z' };
  assert.equal(availability(early, 'unknown', last, Date.parse(early.kickoff)), 'unknown');
});
