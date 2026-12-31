import assert from 'node:assert/strict';
import test from 'node:test';
import evidence from './backfills/verified-match-supplement-109.json' with { type: 'json' };
import historic from './backfills/team-sheets-2023-26.json' with { type: 'json' };
import autumn from './backfills/team-sheets-2026-autumn.json' with { type: 'json' };
import footholics from './backfills/club-duels.json' with { type: 'json' };

const { reports } = evidence;
const pair = row => [row.dribbles_succeeded, row.dribbles_attempted];
const totals = rows => pair(rows[0]).map((_, i) => rows.reduce((sum, row) => sum + pair(row)[i], 0));

test('StatMuse evidence matches every 2026 league appearance by date, opponent, venue and score', () => {
  assert.deepEqual([evidence.provider, evidence.player, evidence.team, evidence.competition, evidence.year],
    ['StatMuse', 'Lamine Yamal', 'Barcelona', 'La Liga', 2026]);
  const appearances = [...historic, ...autumn].filter(r => r.id !== null && r.team === evidence.team &&
    r.competition === evidence.competition && r.date.startsWith('2026-') && r.date <= evidence.through)
    .sort((a,b) => a.date.localeCompare(b.date));
  assert.equal(appearances.length, 29);
  assert.deepEqual(reports.map(({id,date,opponent,score,venue}) => [id,date,opponent,score,venue]),
    appearances.map(({id,date,opponent,score,location}) => [id,date,opponent,score,location]));
});

test('StatMuse totals keep explicit 0/0 separate from missing denominators and other providers', () => {
  for (const row of reports) {
    const [made, attempts] = pair(row);
    assert.ok(Number.isSafeInteger(made) && Number.isSafeInteger(attempts) && made >= 0 && made <= attempts);
  }
  assert.deepEqual(totals(reports.slice(0,14)), [54,102]);
  assert.deepEqual(totals(reports.slice(14)), [60,106]);
  assert.deepEqual(totals(reports), [114,208]);
  const zeros = reports.filter(r => r.dribbles_attempted === 0);
  assert.deepEqual(zeros.map(r => r.id), [295,330]);
  for (const {id} of zeros) assert.deepEqual(pair(footholics.reports.find(r => r.id === id)), [0,null]);
  assert.deepEqual([287,317,318,325].map(id => pair(reports.find(r => r.id === id))),
    [[2,6],[7,11],[3,6],[4,6]]);
});
