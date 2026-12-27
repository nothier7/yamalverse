import assert from 'node:assert/strict';
import test from 'node:test';
import archive from './backfills/espn-lineups.json' with { type: 'json' };
import context from './backfills/espn-match-context.json' with { type: 'json' };
import stints from './backfills/espn-substitutions.json' with { type: 'json' };
import uefa from './backfills/uefa-match-stats.json' with { type: 'json' };

const { reports, playerId, players, roles, uefaPlayers, uefaReports } = archive;
const byId = new Map(reports.map(r => [r.id, r]));
const starts = (r, id) => r.xi.some(([starter]) => starter === id);

test('each formation and starting XI belongs to one verified fixture', () => {
  assert.equal(archive.through, context.through);
  assert.equal(playerId, context.playerId);
  assert.equal(byId.size, 208);
  assert.deepEqual(reports.map(r => r.id), context.reports.map(r => r.id));
  for (const [i, row] of reports.entries()) {
    const fixture = context.reports[i];
    assert.equal(row.date, fixture.date);
    assert.equal(String(row.match), new URL(fixture.url).searchParams.get('event'));
    assert.ok(['home', 'away'].includes(row.side));
    for (const label of [row.formation, row.opposition]) {
      assert.match(label, /^[1-5](?:-[1-5]){2,}$/);
      assert.equal(label.split('-').reduce((total, n) => total + Number(n), 0), 10);
    }
    assert.equal(row.xi.length, 11);
    assert.equal(new Set(row.xi.map(([id]) => id)).size, 11);
    assert.equal(row.xi.filter(([, role]) => role === 'G').length, 1);
    for (const [id, role] of row.xi) {
      assert.ok(players[id]?.trim());
      assert.ok(roles[role]?.trim());
    }
  }
});

test('substitution pairs preserve both the entering and departing player, including a replacement coming off', () => {
  const replacedSubs = [];
  let total = 0;
  for (const [i, { id, match, xi, changes }] of reports.entries()) {
    const ref = stints.reports[i];
    assert.equal(ref.id, id);
    assert.equal(ref.match, match);
    const seen = new Set(xi.map(([starter]) => starter));
    const replaced = new Set();
    for (const [incoming, outgoing] of changes) {
      assert.ok(players[incoming]?.trim() && !seen.has(incoming));
      assert.ok(seen.has(outgoing) && !replaced.has(outgoing));
      if (!starts(byId.get(id), outgoing)) replacedSubs.push(id);
      seen.add(incoming);
      replaced.add(outgoing);
      total++;
    }
    assert.ok(seen.has(playerId));
    const { change } = ref;
    const expected = !change ? [] : change.action === 'on'
      ? [[playerId, change.partner]] : [[change.partner, playerId]];
    assert.deepEqual(changes.filter(pair => pair.includes(playerId)), expected);
  }
  assert.equal(total, 981);
  assert.deepEqual(replacedSubs, [163, 292, 302]);
});

test('co-starts exclude bench appearances for both players', () => {
  const starting = reports.filter(r => starts(r, playerId));
  assert.equal(starting.length, 175);
  assert.equal(starts(byId.get(128), playerId), false);
  assert.equal(starts(byId.get(130), playerId), true);
  assert.deepEqual(byId.get(158).changes[0], [playerId, 231050]);
  assert.equal(players[231050], 'Raphinha');
  for (const [id, name, club, country] of [[368992, 'Pau Cubarsí', 108, 13], [250465, 'Pedri', 100, 19]]) {
    assert.equal(players[id], name);
    const together = context.reports.filter(row => starts(byId.get(row.id), id) && starts(byId.get(row.id), playerId));
    assert.equal(together.filter(r => r.team === 'Barcelona').length, club);
    assert.equal(together.filter(r => r.team === 'Spain').length, country);
  }
});

test('all 62 UEFA starting XIs match by identity, independently of formation order', () => {
  assert.equal(uefaPlayers['250176450'][0], playerId);
  assert.equal(new Set(Object.values(uefaPlayers).map(([espn]) => espn)).size, Object.keys(uefaPlayers).length);
  assert.equal(uefaReports.length, 62);
  assert.deepEqual(new Set(uefaReports.map(r => r.id)), new Set(uefa.map(r => r.id)));
  for (const { id, url, team, side, starters } of uefaReports) {
    const fixture = uefa.find(row => row.id === id);
    const row = byId.get(id);
    assert.equal(url, 'https://match.uefa.com/v5/matches/' + fixture.url.split('/').at(-1) + '/lineups');
    assert.equal(team, fixture.team === 'Barcelona' ? '50080' : '122');
    assert.equal(side, row.side);
    assert.equal(starters.length, 11);
    assert.deepEqual(new Set(starters.map(code => uefaPlayers[code][0])), new Set(row.xi.map(([p]) => p)));
  }
});
