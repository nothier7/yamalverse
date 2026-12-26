import assert from 'node:assert/strict';
import test from 'node:test';
import { defenseHref, defenseImage, defenseReport } from './defense.ts';
import type { DefenseRow } from './queries/getMatchLog';

function game(id: number, changes: Partial<DefenseRow> = {}): DefenseRow {
  return {
    id, date: '2025-10-18', season: '2025/26', year: 2025, team: 'Barcelona', type: 'Club',
    competition: 'La Liga', opponent: 'Girona', result_score: '2-1', result_outcome: 'W',
    round: null, location: 'Home', minutes: 90, goals: 0, assists: 0, yellow_cards: 0,
    red_cards: 0, rating: null, take_ons_attempted: null, take_ons_successful: null,
    tackles: 1, interceptions: 2, blocks: null, ball_recoveries: null, ...changes,
  };
}

test('only direct recoveries count, including zero; per 90 uses covered minutes', () => {
  const report = defenseReport([game(1), game(2, { ball_recoveries: 0 }), game(3, { minutes: 45, ball_recoveries: 3 })], new URLSearchParams());
  assert.deepEqual(report.summary, { key: 'ball_recoveries', games: 2, minutes: 135, total: 3, per90: 2 });
  assert.equal(report.overview[3].total, null);
  assert.equal(report.overview[1].total, 3);
  assert.deepEqual(report.best.map(b => b.row.id), [3, 2]);
});

test('Spain year and competition selection is preserved in localized links and cards', () => {
  const query = 'team=international&period=year%3A2024&competition=UEFA+Euro&stat=interceptions&mode=per90';
  const r = defenseReport([game(1), game(2, { team: 'Spain', type: 'International', year: 2024, competition: 'UEFA Euro' })], new URLSearchParams(query));
  assert.equal(r.appearances, 1);
  assert.equal(defenseHref('pt', r.filters), '/pt/defesa?' + query);
  assert.equal(defenseImage('fr', r.filters), '/defense/chart?locale=fr&' + query);
});
