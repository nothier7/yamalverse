import test from 'node:test';
import assert from 'node:assert/strict';
import { availabilityHref, availabilityReport as report, teamSheets as live, verifiedGap as gap } from './availability.ts';
import { noteByDate, reports } from './availabilityNotes.ts';

const teamSheets = live.filter(s => s.date <= '2026-12-19');
const availabilityReport = (query: Parameters<typeof report>[0]) => report(query, teamSheets);
const verifiedGap = (latest: string, now: number) => gap(latest, now, teamSheets);

test('reviewed schedules use local dates, count appearances once and keep unused subs distinct', () => {
  const all = availabilityReport({ season: 'all' });
  assert.equal(all.fixtures.length, 253);
  assert.equal(new Set(teamSheets.map(g => g.date)).size, 253);
  assert.equal(new Set(teamSheets.map(g => g.url)).size, 253);
  assert.equal(teamSheets.find(g => g.date === '2023-05-02')?.url, 'https://www.espn.com/soccer/match/_/gameId/644095');
  assert.equal(all.played, 208);
  assert.deepEqual(all.counts, { starting: 175, substitute: 33, unused: 3, absent: 42 });
  assert.equal(teamSheets.find(g => g.id === 309)?.date, '2026-06-26');
  assert.equal(teamSheets.find(g => g.opponent === 'Peru')?.date, '2026-06-08');
  assert.equal(all.injuries.some(({ note }) => String(note.reason) === 'suspension'), false);
  assert.equal(reports.flatMap(n => n.dates).length, noteByDate.size);
  for (const [date, note] of noteByDate) {
    assert.equal(teamSheets.find(g => g.date === date)?.selection, 'absent');
    assert.ok(note.date <= date);
  }
});

test('period and team selection scope the streak and the next appearance, not the missed-only view', () => {
  const current = availabilityReport({ view: 'missed' });
  assert.equal(current.played, 24);
  assert.equal(current.longest, 20);
  assert.equal(current.streak, 0);
  assert.equal(current.injuries[0].next, undefined);
  assert.equal(current.injuries[0].missed.length, 5);
  assert.equal(current.injuries[1].next?.opponent, 'Deportivo Coruna');
  const spain = availabilityReport({ team: 'international', season: '2026', view: 'injuries' });
  assert.equal(spain.injuries.find(i => i.note.reason === 'recovery')?.next?.id, 307);
  assert.equal(availabilityHref('es', spain.filters), '/es/disponibilidad?team=international&season=2026&view=injuries');
  assert.equal(availabilityReport({team:'club', season:'2025-26'}).injuries[0].next?.id, 315);
  assert.deepEqual(availabilityReport({ team:['club'], season:'bad', view:'x' }).filters, availabilityReport({}).filters);
});

test('the homepage gap cannot survive a newer match, an old archive, or an expired update', () => {
  const today = Date.parse('2026-12-27');
  assert.deepEqual(verifiedGap('2026-12-02',today), { count: 5, through:'2026-12-19' });
  for (const date of ['2026-11-29','2027-01-02']) assert.equal(verifiedGap(date,today), null);
  for (const date of ['2026-12-07','2027-02-01']) assert.equal(verifiedGap('2026-12-02', Date.parse(date)), null);
});
