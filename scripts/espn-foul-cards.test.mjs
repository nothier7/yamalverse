import assert from 'node:assert/strict';
import test from 'node:test';
import archive from './backfills/espn-foul-cards.json' with { type: 'json' };
import fouls from './backfills/espn-fouls-drawn.json' with { type: 'json' };
import lineups from './backfills/espn-lineups.json' with { type: 'json' };

const matches = new Map(fouls.reports.map(row => [row.id, row]));
const links = archive.reports.flatMap(row => (row.cards ?? []).map(card => ({ id: row.id, ...card })));

test('card links require a tracked opponent foul in the same reported period and sequence', () => {
  assert.equal(archive.through, fouls.through);
  assert.deepEqual(archive.reports.map(r => r.id), [...matches.keys()]);
  assert.deepEqual(archive.reports.filter(r => r.skip).map(r => r.id), [217, 218, 279, 280]);
  const checked = new Set(), cards = new Set(), linked = new Set();
  for (const row of archive.reports) {
    const source = matches.get(row.id);
    if (row.skip) {
      assert.equal(row.skip, 'no ESPN fouls');
      assert.ok(source.laliga);
      assert.equal(row.checked, undefined);
      assert.equal(row.cards, undefined);
      continue;
    }
    const tracked = source.events.filter(([, play]) => play !== null &&
      (row.id !== fouls.conflict.id || fouls.conflict.confirmed.includes(play)));
    assert.equal(row.checked, tracked.length);
    for (const [, play] of tracked) checked.add(play);
    for (const link of row.cards) {
      const [seq, , period, , seconds, , , offender] = tracked.find(e => e[1] === link.foul);
      assert.equal(link.player, offender);
      assert.equal(link.period, period);
      assert.match(link.clock, /^\d+'(?:\+\d+')?$/);
      assert.ok(link.seconds >= seconds && Number.isSafeInteger(link.seconds));
      if (link.upgrade) {
        assert.equal(link.sequence, link.upgrade + 1);
        assert.equal(link.upgrade, seq + 1);
        assert.equal(link.kind, 'red');
      } else {
        assert.ok(link.sequence === seq + 1 || link.sequence === seq + 2);
        assert.ok(link.seconds - seconds < 60);
      }
      assert.ok(Number.isSafeInteger(link.card) && link.card > 0);
      assert.ok(['yellow', 'second yellow', 'red'].includes(link.kind));
      assert.ok([null, 'foul', 'violent conduct'].includes(link.reason));
      assert.ok(!cards.has(link.card) && !linked.has(link.foul));
      linked.add(link.foul);
      cards.add(link.card);
    }
  }
  assert.equal(checked.size, 329);
  assert.equal(cards.size, 72);
  assert.equal(new Set(links.map(e => e.id)).size, 58);
  assert.equal(links.filter(e => !e.upgrade).length, 70);
  assert.equal(links.filter(e => e.reason === 'foul').length, 64);
  assert.equal(links.filter(e => e.reason === null).length, 7);
  assert.equal(links.filter(e => e.reason === 'violent conduct').length, 1);
  assert.deepEqual(links.filter(e => e.upgrade).map(e => e.id), [250, 302]);
  assert.ok(!cards.has(47373076), 'Nico González was cautioned for handball');
  assert.ok(!cards.has(46334735), 'intervening booking to Yamal');
});

test('every dismissal has an explicit report, including the one second yellow', () => {
  assert.deepEqual(links.filter(e => e.kind !== 'yellow').map(({ id, foul, card, player, kind }) =>
    ({ id, foul, card, player, kind })), archive.dismissalReports.map(({ url, ...row }) => {
    assert.ok(['www.fcbarcelona.com', 'www.mundodeportivo.com', 'www.englandfootball.com'].includes(new URL(url).hostname));
    return row;
  }));
  assert.deepEqual(archive.dismissalReports.map(r => r.id), [250, 255, 277, 289, 302, 320]);
  assert.deepEqual(archive.dismissalReports.filter(r => r.kind === 'second yellow').map(r => r.id), [255]);
});

test('UEFA evidence keeps 109 provider clocks, both attribution conflicts and separate card timelines', () => {
  const ids = new Set(), players = new Set(), conflicts = [], reversed = [], unlinked = [];
  const phases = [null, 'FIRST_HALF', 'SECOND_HALF', 'EXTRA_TIME_FIRST_HALF', 'EXTRA_TIME_SECOND_HALF'];
  const name = s => s.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('’', "'").toLowerCase();
  function clock([event, offset, minute, added, second]) {
    assert.match(event, /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/);
    assert.ok(!ids.has(event));
    ids.add(event);
    assert.ok(Number.isInteger(offset) && offset >= 0 && offset % 100 === 0);
    assert.ok([minute, added, second].every(n => Number.isInteger(n) && n >= 0));
    assert.ok(second < 60);
    return (minute + added) * 60 + second;
  }
  assert.equal(archive.uefaReports.length, 62);
  const fixtures = new Map(lineups.uefaReports.map(r => [r.id, r]));
  assert.deepEqual(archive.uefaReports.map(r => r.id), [...matches.keys()].filter(id => fixtures.has(id)));
  let count = 0, cards = 0;
  for (const { id, opposition, fouls: rows } of archive.uefaReports) {
    const original = matches.get(id).events;
    assert.equal(rows.length, original.length);
    assert.equal(opposition === null, rows.length === 0);
    assert.notEqual(opposition, fixtures.get(id).team);
    for (const [index, [sequence, event, offset, phase, minute, added, second, actor, card]] of rows.entries()) {
      const [seq, play, period, , , , , offender] = original[index];
      assert.equal(sequence, seq);
      if (period) assert.equal(phase, phases[period]);
      if (name(archive.uefaPlayers[actor]) !== name(fouls.players[offender])) {
        conflicts.push({ id, sequence, espn: offender, uefa: actor });
      }
      players.add(actor);
      count++;
      const time = clock([event, offset, minute, added, second]);
      if (!card) continue;
      cards++;
      const delta = clock(card) - time;
      assert.ok(Math.abs(delta) < 60);
      if (delta < 0) reversed.push(id);
      const match = links.find(e => e.foul === play);
      if (!match) unlinked.push(id);
      assert.equal(card[5], match?.kind === 'red' ? 'RED_CARD' : 'YELLOW_CARD');
    }
  }
  assert.equal(count, 109);
  assert.equal(cards, 25);
  assert.deepEqual(players, new Set(Object.keys(archive.uefaPlayers)));
  assert.deepEqual(conflicts, archive.attributionConflicts);
  assert.deepEqual(conflicts.map(c => c.id), [234, 254]);
  assert.deepEqual(reversed, [197]);
  assert.deepEqual(unlinked, [266]);
});
