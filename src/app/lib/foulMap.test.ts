import test from 'node:test';
import assert from 'node:assert/strict';
import archive from '../../../scripts/backfills/espn-fouls-drawn.json' with { type: 'json' };
import context from '../../../scripts/backfills/espn-match-context.json' with { type: 'json' };
import { foulMap, foulPosition } from './foulMap.ts';

const club = { team: 'Club', competition: 'all', period: null } as const;
const spain = { ...club, team: 'International' } as const;

// Exercise every archived incident against an aligned fixture in ledger order.
// The site passes live totals instead; drift is tested separately below.
const rows = context.reports.map(({ id, date, opponent, team, score }, index) => {
  const item = archive.reports[index];
  assert.equal(item.id, id);
  return {
    id, date, opponent, team, result_score: score, competition: 'test', season: '2025/26', year: Number(date.slice(0, 4)),
    type: team === 'Barcelona' ? 'Club' as const : 'International' as const,
    fouls_drawn: (item.events ?? item.laliga ?? []).length,
  };
});

test('reconciled events retain their commentary clock, team and source; no guessed or disputed points', () => {
  const barca = foulMap(rows, club);
  const national = foulMap(rows, spain);
  assert.deepEqual([barca.verified, barca.games, national.verified, national.games], [169, 170, 38, 38]);
  const matches = [...barca.matches, ...national.matches];
  const fouls = matches.flatMap(m => m.events);
  assert.ok(!matches.some(m => m.id === 288));
  assert.equal(fouls.length, 345);
  assert.equal(fouls.filter(f => f.position).length, 321);
  assert.equal(fouls.filter(f => f.zone === 'right').length, 142);
  assert.equal(fouls.filter(f => f.zone === 'penalty').length, 14);
  assert.equal(matches.find(m => m.id === 189)?.events[1].minute, '90+2′');
  assert.equal(matches.find(m => m.id === 217)?.events[0].player, 'Mikel Jauregizar');
  assert.equal(matches.filter(m => m.source.includes('laliga.com')).length, 4);
  assert.deepEqual(matches.filter(m => m.events.some(f => !f.position)).map(m => m.id).sort(),
    [138, 217, 218, 276, 279, 280, 281, 311, 327, 338]);
});

test('half-pitch orientation matches Euro 2024 right flank, own half and attacking locations', () => {
  // ESPN #188 Albania 83′, #189 Georgia 50′, #190 Germany 31′,
  // #191 France 35′; orientation checked against the corresponding
  // Spain Foul Won events in StatsBomb Open Data (competition 55, season 282).
  const euro = foulMap(rows, { ...spain, period: 'year:2024' });
  const point = (id: number) => euro.matches.find(m => m.id === id)?.events[0].position;
  assert.deepEqual(point(188), { x: 63.9, y: 82.5 });
  assert.deepEqual(point(189), { x: 80.8, y: 54 });
  assert.deepEqual(point(190), { x: 58.6, y: 80.2 });
  assert.deepEqual(point(191), { x: 26.3, y: 97.1 });
  assert.equal(point(313), undefined);
});

test('percentage feed reverses the fouling team’s axis; contradictory commentary or unknown coordinates yield no dot', () => {
  assert.deepEqual(foulPosition('full', 'right', 15.4, 83.6), { x: 84.6, y: 83.6 });
  assert.deepEqual(foulPosition('full', 'defensive', 70.6, 94.2), { x: 29.4, y: 94.2 });
  assert.equal(foulPosition('full', 'right', 81.8, 15.4), null);
  assert.equal(foulPosition('full', 'defensive', 40.2, 2.8), null);
  assert.equal(foulPosition('full', 'attacking', 55.8, 32), null);
  assert.equal(foulPosition('half', 'defensive', null, null), null);
  assert.equal(foulPosition('half', 'right', 20, 90), null);
  assert.equal(foulPosition('half', 'left', 0.86, .93), null);
  assert.equal(foulPosition('full', 'penalty', 5, 95), null);
  assert.equal(foulPosition('half', 'attacking', NaN, .5), null);
});

test('competition and season filters apply, and even a matching foul count cannot override a misidentified match', () => {
  const row = rows.find(r => r.id === 131);
  assert.ok(row);
  assert.equal(foulMap([row], club).verified, 1);
  assert.equal(foulMap([row, row], club).verified, 0);
  assert.equal(foulMap([row], { ...club, period: 'season:2024/25' }).games, 0);
  assert.equal(foulMap([row], { ...club, competition: 'Champions Lg' }).games, 0);
  for (const change of [{ team: 'Spain' }, { date: '2027-01-01' }, { opponent: 'Other' },
    { result_score: '0–0' }, { fouls_drawn: 3 }, { fouls_drawn: null }]) {
    assert.equal(foulMap([{ ...row, ...change }], club).verified, 0);
  }
});
