import assert from 'node:assert/strict';
import test from 'node:test';
import { fixtureGuide, fixtureReport } from './fixtureGuide.ts';
import { calendarFile, fixtureHref } from './kickoff.ts';
import { derby, parseEventSummary, validEventId } from './matchday.ts';
import type { MatchLogRow } from './queries/getMatchLog';
import { canonicalPath, siteAlternates, siteLanguages } from './siteLanguages.ts';
import { SITE_ORIGIN } from './siteOrigin.ts';
import { getMatchdayHub } from './queries/getMatchday.ts';
import { engagementSurface } from './engagement.ts';

const game = {
  id: derby.id, date: derby.kickoff, status: { type: { state: 'post', name: 'STATUS_FULL_TIME', completed: true } },
  competitors: [
    { homeAway: 'home', team: { id: '88', displayName: 'Espanyol' }, score: '0' },
    { homeAway: 'away', team: { id: '83', displayName: 'Barcelona' }, score: '2' },
  ],
};
const header = {
  id: derby.id, timeValid: true, league: { slug: 'esp.1', name: 'Spanish LALIGA' }, competitions: [game],
};
const at = Date.parse(derby.kickoff);
const row: MatchLogRow = {
  id: 7, type: 'Club', team: 'Barcelona', date: derby.kickoff.slice(0, 10), opponent: 'Espanyol', competition: 'La Liga',
  result_score: '2-0', result_outcome: 'W', goals: 1, assists: 0, location: 'Away', minutes: 64, year: 2027,
  rating: null, season: null, round: null, yellow_cards: null, red_cards: null, take_ons_successful: null, take_ons_attempted: null,
};

test('the same event ID survives schedule rollover; only a completed match and recorded appearance unlock a report', () => {
  const scheduled = { ...game, status: { type: { name: 'STATUS_SCHEDULED', state: 'pre', completed: false } } };
  const data = { header: { ...header, competitions: [scheduled] } };
  const preview = parseEventSummary(data, derby.id, at - 1);
  assert.deepEqual(preview, { kind: 'upcoming', fixture: derby, selection: 'unknown' });
  assert.deepEqual(parseEventSummary(data, derby.id, at), { kind: 'pending', fixture: derby });
  const current = { ...game, status: { type: { name: 'STATUS_FIRST_HALF', state: 'in', completed: false } } };
  const live = parseEventSummary({ header: { ...header, competitions: [current] } }, derby.id, at + 60000);
  assert.ok(live && preview);
  assert.equal(fixtureReport(live, [row]), null);
  assert.equal(fixtureReport(preview, [row]), null);
  const final = parseEventSummary({ header }, derby.id, at + 7200000);
  assert.ok(final);
  assert.equal(fixtureReport(final, []), null);
  assert.equal(fixtureReport(final, [row])?.id, 7);
});

test('matchday keeps the original game alongside the next fixture, including a delayed stats import', async () => {
  const later = { ...game, id: '109', date: '2027-01-07T20:00Z', timeValid: true,
    status: { type: { name: 'STATUS_SCHEDULED', state: 'pre', completed: false } } };
  const recent = { ...header, competitions: [{ ...game, timeValid: true }] };
  const upcoming = { ...header, id: later.id, competitions: [later] };
  const read = async (path: string) => {
    if (path === 'summary?event=' + derby.id) return { header };
    if (path.startsWith('teams/164/')) return null;
    return { team: { id: '83' }, events: path.endsWith('?fixture=true') ? [upcoming] : [recent] };
  };
  const hub = await getMatchdayHub(read, () => at + 7200000);
  assert.equal(hub.fixture?.id, later.id);
  assert.equal(hub.partial, true);
  assert.ok(hub.current);
  assert.equal(fixtureReport(hub.current.event, []), null);
  assert.equal(fixtureReport(hub.current.event, [row])?.id, row.id);
  assert.equal((await getMatchdayHub(read, () => at + 86400000)).current, null);
  assert.equal((await getMatchdayHub(read, () => at - 1)).current, null);
  assert.equal((await getMatchdayHub(async () => null, () => at + 1)).fixture, undefined);
  const unrelated = (path: string) => path.startsWith('summary?') ? Promise.resolve({ header: { ...header, id: '123' } }) : read(path);
  assert.equal((await getMatchdayHub(unrelated, () => at + 7200000)).current, null);
});

test('the permanent matchday address and its shares stay in the calendar family in all languages', () => {
  for (const lang of siteLanguages) {
    const links = siteAlternates('/matchday', lang);
    assert.equal(canonicalPath(links.canonical), '/matchday');
    assert.equal(engagementSurface(links.canonical), 'calendar');
    assert.equal(Object.keys(links.languages).length, 6);
  }
});

test('a matching score cannot override a confirmed absence or unused substitute', () => {
  const starters = Array.from({ length: 18 }, (_, i) => ({ athlete: { id: String(i + 1) }, starter: i < 11 }));
  for (const subbedIn of [null, false, true]) {
    const roster = subbedIn === null ? starters : [...starters, { athlete: { id: '362150' }, starter: false, subbedIn }];
    const event = parseEventSummary({ header, rosters: [{ team: { id: '83' }, roster }] }, derby.id, at + 7200000);
    assert.ok(event);
    assert.equal(fixtureReport(event, [row]), subbedIn ? row : null);
  }
});

test('ambiguous, stale, incomplete and conflicting reports stay unlinked', () => {
  const final = parseEventSummary({ header }, derby.id, at + 7200000);
  assert.ok(final);
  assert.equal(fixtureReport(final, [row, { ...row, id: 8 }]), null);
  for (const change of [
    { date: '2027-01-03' }, { location: 'Home' }, { competition: 'Copa del Rey' }, { team: 'Spain' },
    { opponent: 'Osasuna' }, { result_score: '0-2' }, { result_outcome: 'L' }, { result_score: null }, { id: 0 },
  ]) assert.equal(fixtureReport(final, [{ ...row, ...change }]), null);
});

test('summary rejects unrelated teams, conflicting IDs, non-finals and invalid results', () => {
  assert.equal(parseEventSummary({ header }, '999', at), null);
  assert.equal(parseEventSummary({ header }, derby.id, at - 1), null);
  for (const change of [
    { id: '777' }, { competitors: [game.competitors[0]] },
    { competitors: [game.competitors[0], { ...game.competitors[1], team: { id: '99' } }] },
    { competitors: [game.competitors[0], { ...game.competitors[1], score: '-1' }] },
    { status: { type: { state: 'post', name: 'STATUS_POSTPONED', completed: true } } },
  ]) assert.equal(parseEventSummary({ header: { ...header, competitions: [{ ...game, ...change }] } }, derby.id, at), null);
});

test('Spain fixtures match only previous national appearances, not the current game, later games or club rows', () => {
  const spain = { ...row, team: 'Spain', type: 'International', opponent: 'France', competition: 'UEFA Nations League',
    location: 'Home', result_score: '0-2', result_outcome: 'L' } satisfies MatchLogRow;
  const international = { ...game, competitors: [
    { ...game.competitors[0], team: { id: '164', displayName: 'Spain' } },
    { ...game.competitors[1], team: { id: '478', displayName: 'France' } },
  ] };
  const final = parseEventSummary({ header: { ...header, league: { name: 'UEFA Nations League', slug: 'uefa.nations' },
    competitions: [international] } }, derby.id, at + 7200000);
  assert.ok(final);
  const rows = [spain, { ...spain, date: '2027-04-01', id: 1 }, { ...spain, id: 3, date: '2025-01-01' },
    { ...row, id: 2, opponent: 'France', date: '2026-01-01' }];
  assert.equal(fixtureReport(final, rows), spain);
  assert.deepEqual(fixtureGuide(final.fixture, rows).meetings.map(m => m.id), [3]);
});

test('all five calendar links localize, round-trip and remain stable after kickoff changes', () => {
  const english = fixtureHref(derby.id, 'en');
  for (const lang of siteLanguages) {
    const path = fixtureHref(derby.id, lang);
    assert.equal(canonicalPath(path), english);
    assert.equal(siteAlternates(english, lang).canonical, path);
    const url = SITE_ORIGIN + path + '?utm_source=calendar&utm_medium=reminder';
    for (const kickoff of [derby.kickoff, '2027-02-01T20:30Z']) {
      const ics = calendarFile({ ...derby, kickoff }, 'Test', at - 1, lang)?.replaceAll('\r\n ', '');
      assert.ok(ics?.includes('URL:' + url + '\r\n'));
      assert.ok(ics?.includes('DESCRIPTION:Yamalverse · ' + url));
      assert.ok(ics?.includes('TRIGGER:-PT15M'));
      assert.ok(!ics?.includes('espn.com'));
    }
  }
  for (const id of ['0', '0001', '1/2', '12345678901', '1\r\nUID:2']) {
    assert.equal(validEventId(id), false);
    assert.equal(calendarFile({ ...derby, id }, 'Test', at - 1), null);
  }
});
