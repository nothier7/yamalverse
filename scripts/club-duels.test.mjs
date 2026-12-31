import assert from 'node:assert/strict';
import test from 'node:test';
import club from './backfills/club-duels.json' with { type: 'json' };
import recovery from './backfills/recoveries-fotmob.json' with { type: 'json' };
import historic from './backfills/team-sheets-2023-26.json' with { type: 'json' };
import autumn from './backfills/team-sheets-2026-autumn.json' with { type: 'json' };
import otherClub from './backfills/appearance-evidence-98.json' with { type: 'json' };
import internationals from './backfills/progression-evidence-98.json' with { type: 'json' };

const { reports, seasons, quotedGroundDuels } = club;
const sheets = [...historic, ...autumn].filter(s => s.id !== null);
const ids = rows => rows.map(r => r.id);
const count = n => Number.isSafeInteger(n) && n >= 0;

function checkIdentity(row, competition) {
  for (const source of [recovery, sheets]) {
    const matches = source.filter(m => m.id === row.id);
    assert.equal(matches.length, 1);
    const [match] = matches;
    assert.equal(match.team, club.team);
    assert.equal(match.competition, competition);
    for (const key of ['date', 'opponent', 'score']) assert.equal(row[key], match[key]);
    if (source === sheets && row.venue) assert.equal(row.venue, match.location);
  }
  for (const key of ['goals', 'assists', 'rating', 'progressive_passes', 'progressive_carries']) {
    assert.ok(!Object.hasOwn(row, key));
  }
}

test('one Barcelona report per La Liga appearance, joined to the correct season page and fixture', () => {
  assert.equal(club.provider, 'Footholics');
  assert.equal(club.player, 'Lamine Yamal');
  assert.equal(club.team, 'Barcelona');
  assert.equal(club.competition, 'La Liga');
  const expected = recovery.filter(m => m.date <= club.through && m.team === club.team && m.competition === club.competition);
  assert.equal(expected.length, 116);
  assert.deepEqual(ids(reports), ids(expected).sort((a, b) => a - b));
  assert.equal(new Set(seasons.map(s => s.url)).size, 5);
  for (const row of reports) {
    checkIdentity(row, club.competition);
    const year = Number(row.date.slice(0, 4)) - Number(row.date.slice(5, 7) < '07');
    assert.equal(row.season, year + '/' + String(year + 1).slice(2));
    const source = seasons.filter(s => s.season === row.season);
    assert.equal(source.length, 1);
    assert.equal(source[0].url, 'https://footholics.com/jugador.php?eq=83&j=Lamine+Yamal&t=' +
      year + '%2F' + (year + 1) + '&v=partidos#partidos');
    assert.ok(!('ground_won' in row || 'ground_total' in row));
  }
});

test('published season controls match fixture counts without supplying missing denominators', () => {
  for (const season of seasons) {
    const rows = reports.filter(r => r.season === season.season);
    assert.equal(rows.length, season.count);
    for (const [published, numerator, denominator] of [
      [season.duels, 'duel_won', 'duel_total'], [season.aerials, 'aerial_won', 'aerial_total'],
      [season.dribbles, 'dribbles_succeeded', 'dribbles_attempted'],
    ]) {
      const [wins, attempts] = published.split('/').map(Number);
      for (const row of rows) {
        assert.ok(count(row[numerator]));
        assert.ok(row[denominator] === null || (count(row[denominator]) && row[denominator] >= row[numerator]));
      }
      assert.equal(rows.reduce((n, r) => n + r[numerator], 0), wins);
      const measured = rows.filter(r => r[denominator] !== null);
      if (attempts === undefined) assert.equal(measured.length, 0);
      else assert.equal(measured.reduce((n, r) => n + r[denominator], 0), attempts);
    }
  }
  assert.deepEqual(ids(reports.filter(r => r.duel_total === null)), [295]);
  assert.deepEqual(ids(reports.filter(r => r.aerial_total !== null)), [141, 147, 193, 237, 250, 257, 265, 270, 271, 283, 322]);
  assert.deepEqual(ids(reports.filter(r => r.dribbles_attempted === null)), [129, 130, 135, 137, 144, 152, 295, 330]);
  assert.equal(reports.find(r => r.id === 130).dribbles_succeeded, 2);
});

test('independent ground-duel reports are attributed, not mixed into other sources or double-counted', () => {
  assert.deepEqual(ids(quotedGroundDuels), [219, 224, 227, 230, 242, 282]);
  assert.equal(new Set(quotedGroundDuels.map(r => r.url)).size, quotedGroundDuels.length);
  for (const row of quotedGroundDuels) {
    checkIdentity(row, row.competition);
    assert.match(row.url, /^https:\/\/(?:semprebarca|getfootballnewsspain)\.com\/[a-z0-9-]+\/$/);
    assert.ok(count(row.ground_won) && count(row.dribbles_succeeded));
    for (const [won, total] of [[row.ground_won, row.ground_total], [row.dribbles_succeeded, row.dribbles_attempted]]) {
      if (row.id === 282) assert.equal(total, null);
      else assert.ok(count(total) && won <= total);
    }
    const league = reports.find(r => r.id === row.id);
    if (!league) assert.ok([219, 242].includes(row.id));
    else {
      assert.equal(row.dribbles_succeeded, league.dribbles_succeeded);
      if (row.dribbles_attempted !== null) assert.equal(row.dribbles_attempted, league.dribbles_attempted);
    }
  }
  const prior = [...ids(otherClub.reports), ...ids(internationals.reports)];
  const unique = new Set([...ids(reports), ...ids(quotedGroundDuels)]);
  assert.equal(unique.size, 118);
  assert.ok(prior.every(id => !unique.has(id)));
  assert.equal(new Set([...prior, ...unique]).size, 159);
});
