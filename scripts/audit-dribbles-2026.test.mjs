import assert from 'node:assert/strict';
import test from 'node:test';
import { auditDribbles2026 } from './audit-dribbles-2026.mjs';

const league = { id:287, date:'2026-02-07', competition:'La Liga', opponent:'Mallorca', result_score:'3–0',
  pitchapi_match_id:'m_0y0s4k', take_ons_successful:2, take_ons_attempted:6 };
const pitch = { id:'m_0y0s4k', date:league.date, score:'3-0', won:1, attempted:5 };
const totals = [0,2,2,2,2,2,2,2,2,2,2,2];

test('competitive checkpoints use the archive, skip friendlies and retain the separate provider difference', () => {
  const games = [
    { ...league, id:290, date:'2026-03-27', competition:'Friendly' },
    { ...league, id:305, date:'2026-06-01', competition:'FIFA World Cup' },
    league,
    { ...league, id:282, date:'2026-01-04', competition:'Copa del Rey' },
  ];
  const expected = [2,4,4,4,4,6,6,6,6,6,6,6];
  const audit = auditDribbles2026(games, [pitch], expected);
  assert.deepEqual(audit.league, { appearances:1, archived:2, cached:1, discrepancies:[
    { id:287, date:league.date, opponent:'Mallorca', pitchId:pitch.id, archive:2, pitch:1 },
  ] });
  assert.deepEqual(audit.friendlies, { appearances:1, excluded:2 });
  assert.deepEqual(audit.competitive, { appearances:3, monthly:[2,2,0,0,0,2,0,0,0,0,0,0], totals:expected, mismatches:[] });
});

test('a matching final count cannot mask incorrect earlier checkpoints', () => {
  const audit = auditDribbles2026([league],[pitch],[0,1,...totals.slice(2)]);
  assert.deepEqual(audit.competitive.mismatches, [{ month:2, actual:2, expected:1 }]);
});

test('incomplete or ambiguous evidence is rejected', () => {
  for (const change of [{ date:'2025-02-01' }, { date:'2026-02-30' }, { competition:'Unknown' },
    { take_ons_successful:null }, { take_ons_attempted:1 }, { pitchapi_match_id:null }, { result_score:'0-3' }]) {
    assert.throws(() => auditDribbles2026([{...league,...change}],[pitch],totals), /Invalid/);
  }
  for (const change of [{ date:'2026-02-09' }, { won:null }, { won:6 }, { attempted:null }]) {
    assert.throws(() => auditDribbles2026([league],[{...pitch,...change}],totals), /fixture/);
  }
  assert.throws(() => auditDribbles2026([league,league],[pitch],totals), /duplicate/);
  assert.throws(() => auditDribbles2026([league],[pitch,pitch],totals), /duplicate/);
  assert.throws(() => auditDribbles2026([], [pitch],totals), /missing/);
  assert.throws(() => auditDribbles2026([league],[pitch],totals.slice(1)), /race totals/);
});
