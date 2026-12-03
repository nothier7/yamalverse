import assert from 'node:assert/strict';
import test from 'node:test';
import { honours } from './honoursData.ts';
import { buildHonoursTimeline, type HonourFinal } from './honoursTimeline.ts';

const final: HonourFinal = {
  id: 20, team: 'Barcelona', competition: 'Supercopa de Espana', season: '2025/26',
  year: 2026, result_outcome: 'W', round: 'Final',
};

test('groups titles by ending year and gives repeat wins separate entries', () => {
  const timeline = buildHonoursTimeline(honours, [], 'team');
  assert.deepEqual(timeline.map(({ year, entries }) => [year, entries.length]), [
    [2026, 3], [2025, 3], [2024, 1], [2023, 1],
  ]);
  assert.deepEqual(timeline.flatMap(({ entries }) => entries.filter(({ honour }) => honour.title === 'La Liga')
    .map(({ period }) => period)), ['2025/26', '2024/25', '2022/23']);
});

test('keeps the two Kopa Trophy awards in their respective years with the official source', () => {
  const timeline = buildHonoursTimeline(honours, [final], 'individual');
  const kopa = timeline.flatMap(({ year, entries }) => entries.filter(({ honour }) => honour.title === 'Kopa Trophy')
    .map(({ honour, finalId }) => [year, finalId, new URL(honour.sourceUrl).hostname]));
  assert.deepEqual(kopa, [[2025, null, 'www.fcbarcelona.com'], [2024, null, 'www.fcbarcelona.com']]);
  assert.equal(timeline.flatMap(({ entries }) => entries).some(({ honour }) => honour.title === 'FIFA World Cup'), false);
});

test('links only unique winning finals in the right period and competition', () => {
  const finals: HonourFinal[] = [
    final,
    { ...final, id: 21, season: '2024/25', result_outcome: 'L' },
    { ...final, id: 22, season: '2024/25', round: 'Semi-finals' },
    { ...final, id: 30, team: 'Spain', competition: 'FIFA World Cup', year: 2026, season: '2026/27' },
    { ...final, id: 40, competition: 'La Liga' },
  ];
  const linked = (rows: HonourFinal[]) => buildHonoursTimeline(honours, rows, 'team')
    .flatMap(({ entries }) => entries.filter(({ finalId }) => finalId !== null)
      .map(({ honour, period, finalId }) => [honour.title, period, finalId]));
  assert.deepEqual(linked(finals), [['FIFA World Cup', '2026', 30], ['Spanish Super Cup', '2025/26', 20]]);
  assert.deepEqual(linked([...finals, { ...final, id: 24 }]), [['FIFA World Cup', '2026', 30]]);
});
