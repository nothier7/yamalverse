import assert from 'node:assert/strict';
import test from 'node:test';
import { buildStatsPeriods } from './statsPeriods.ts';

test('makes newly recorded seasons and calendar years selectable once', () => {
  assert.deepEqual(
    buildStatsPeriods([
      { season: '2027/28', year: 2028 },
      { season: '2026/27', year: 2026 },
      { season: '2025/26', year: 2026 },
      { season: '2027/28', year: 2027 },
      { season: null, year: null },
    ]),
    { seasons: ['2025/26', '2026/27', '2027/28'], years: [2026, 2027, 2028] }
  );
});

test('keeps the season picker usable when match metadata is unavailable', () => {
  assert.deepEqual(buildStatsPeriods([]), {
    seasons: ['2022/23', '2023/24', '2024/25', '2025/26', '2026/27'],
    years: [2023, 2024, 2025, 2026],
  });
});
