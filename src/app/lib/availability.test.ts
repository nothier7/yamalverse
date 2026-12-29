import test from 'node:test';
import assert from 'node:assert/strict';
import { availabilityHref, availabilityReport as report, teamSheets as live, verifiedGap as gap, coversAppearances } from './availability.ts';
import { noteByDate, reports } from './availabilityNotes.ts';

const teamSheets = live.filter(s => s.date <= '2026-12-19');
const availabilityReport = (query: Parameters<typeof report>[0]) => report(query, teamSheets);
const verifiedGap = (latest: string, now: number) => gap(latest, now, teamSheets);

test('never publish a truncated archive as the latest form even when its last row looks current', () => {
  const rows = live.filter(row => row.id !== null);
  assert.equal(coversAppearances(rows.slice(0, 1)), false);
  assert.equal(coversAppearances([...rows.slice(1), rows[1]]), false);
  assert.equal(coversAppearances(rows.toReversed()), false);
  assert.equal(coversAppearances(rows), true);
  assert.equal(coversAppearances([...rows, { id: 9999, date: '2099-01-01' }]), true);
});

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

test('debut-season absences are contextual, not senior appearances or injuries', () => {
  const debut = availabilityReport({ team: 'club', season: '2022-23', view: 'missed' });
  assert.equal(debut.played, 1);
  assert.equal(debut.injuries.length, 0);
  assert.equal(noteByDate.has('2023-05-02'), false); // unused substitute
  assert.deepEqual(debut.fixtures.filter(g => g.selection === 'absent').map(g =>
    [g.date, g.opponent, g.score, g.url.split('/').at(-1), noteByDate.get(g.date)?.reason]), [
    ['2023-05-14', 'Espanyol', '4-2', '644108', 'spainU17'],
    ['2023-05-20', 'Real Sociedad', '1-2', '644119', 'spainU17'],
    ['2023-05-23', 'Valladolid', '1-3', '644127', 'spainU17'],
    ['2023-05-28', 'Mallorca', '3-0', '644137', 'spainU17'],
    ['2023-06-04', 'Celta Vigo', '1-2', '644141', 'reserves'],
  ]);
  assert.equal(teamSheets.filter(g => g.selection === 'absent' && !noteByDate.has(g.date)).length, 0);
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
