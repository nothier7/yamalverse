import assert from 'node:assert/strict';
import test from 'node:test';
import evidence from './backfills/european-duels-supplement.json' with { type: 'json' };
import european from './backfills/european-duels.json' with { type: 'json' };
import archive from './backfills/recoveries-fotmob.json' with { type: 'json' };
import historic from './backfills/team-sheets-2023-26.json' with { type: 'json' };
import autumn from './backfills/team-sheets-2026-autumn.json' with { type: 'json' };

const { reports, seasons } = evidence;

test('StatMuse aerial evidence matches all 37 reviewed Champions League appearances', () => {
  assert.deepEqual([evidence.provider, evidence.player, evidence.team, evidence.competition],
    ['StatMuse', 'Lamine Yamal', 'Barcelona', 'Champions Lg']);
  const ids = archive.filter(row => row.team === evidence.team && row.competition === evidence.competition &&
    row.date <= evidence.through).map(row => row.id).sort((a, b) => a - b);
  assert.equal(ids.length, 37);
  assert.deepEqual(reports.map(row => row.id), ids);
  assert.deepEqual(european.reports.map(row => row.id), ids);
  const sheets = [...historic, ...autumn];
  for (const row of reports) {
    const sheet = sheets.find(match => match.id === row.id);
    assert.equal(row.location, sheet.location);
    for (const source of [sheet, archive.find(match => match.id === row.id)]) {
      for (const field of ['date', 'opponent', 'score']) assert.equal(row[field], source[field]);
    }
    const year = Number(row.date.slice(0, 4)) - Number(row.date.slice(5, 7) < '07');
    assert.equal(row.season, year + '/' + String(year + 1).slice(-2));
  }
});

test('only paired AER-W and AER-L tables supply both sides; non-attempts require two explicit zeroes', () => {
  assert.deepEqual(seasons.map(source => reports.filter(r => r.season === source.season).length), [10, 13, 10, 4]);
  for (const source of seasons) {
    const suffix = '+by+game+' + encodeURIComponent(source.season);
    const base = 'https://www.statmuse.com/fc/ask?l=ucl&q=lamine+yamal+';
    assert.equal(source.won, base + 'aerial+duels+won' + suffix);
    assert.equal(source.lost, source.season === '2023/24' ? base + 'aer-l' + suffix : null);
    for (const row of reports.filter(r => r.season === source.season)) {
      assert.ok(Number.isSafeInteger(row.aerial_won) && row.aerial_won >= 0);
      if (source.lost === null) assert.equal(row.aerial_lost, null);
      else assert.ok(Number.isSafeInteger(row.aerial_lost) && row.aerial_lost >= 0);
    }
  }
  assert.deepEqual(reports.filter(r => r.aerial_won).map(r => [r.id, r.aerial_won]), [[167, 1], [223, 1], [336, 1]]);
  assert.deepEqual(reports.filter(r => r.aerial_lost).map(r => [r.id, r.aerial_lost]), [[154, 1], [167, 3], [170, 1]]);
  for (const prior of european.reports.filter(r => r.aerial_won !== null)) {
    const row = reports.find(r => r.id === prior.id);
    assert.equal(row.aerial_won, prior.aerial_won);
    if (row.aerial_lost !== null) assert.equal(row.aerial_won + row.aerial_lost, prior.aerial_total);
  }
});
