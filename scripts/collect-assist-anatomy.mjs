import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import assists from './backfills/assist-recipients.json' with { type: 'json' };
import anatomy from './backfills/assist-anatomy.json' with { type: 'json' };

// Limit the search to the assister clause. For instance, "bottom right
// corner" describes the finish, not a preceding set piece.
export function describeAssist(text) {
  const clause = text.replace(/\s+/g, ' ').match(/\bAssisted by Lamine Yamal\b([^.]*)(?:\.|$)/)?.[1];
  assert.notEqual(clause, undefined, 'No explicit Yamal assist');
  const delivery = clause.includes('with a cross') ? 'cross' :
    clause.includes('with a through ball') ? 'through' : null;
  const phase = clause.includes('following a corner') ? 'corner' :
    clause.includes('following a set piece situation') ? 'set-piece' :
    clause.includes('following a fast break') ? 'counter' : null;
  return { delivery, phase };
}

export function observeAssists(fixture, report) {
  const game = new URL(fixture.url).searchParams.get('event');
  const side = fixture.team === 'Barcelona' ? '83' : '164';
  assert.equal(report.header.id, game);
  const [match] = report.header.competitions;
  assert.equal(match.status.type.completed, true);
  assert.equal(match.date.slice(0, 10), fixture.date);
  const team = match.competitors.find(c => c.team.id === side);
  const opponent = match.competitors.find(c => c.team.id !== side);
  assert.equal(team.score + '-' + opponent.score, fixture.score);
  return fixture.goals.map(g => {
    const linked = report.keyEvents.filter(k => Number(k.id) === g.eventId);
    assert.equal(linked.length, 1);
    const [event] = linked;
    assert.equal(event.team.id, side);
    assert.equal(event.clock.displayValue, g.minute);
    assert.equal(event.type.text, g.type);
    assert.equal(event.scoringPlay, true);
    assert.equal(event.shootout, false);
    assert.deepEqual(event.participants.slice(0, 2).map(p => Number(p.athlete.id)), [g.playerId, assists.playerId]);
    const comment = report.commentary.find(c => c.play?.id === event.id);
    assert.equal(comment?.text, event.text);
    return { id: fixture.id, link: 'goal:' + g.eventId, ...describeAssist(event.text),
      espnUrl: 'https://www.espn.com/soccer/commentary/_/gameId/' + game };
  });
}

// Validate the ESPN portion only. Secondary match reports are individually
// cited in the ledger and must be reviewed separately before changing them.
export function verifyObservation(row, event) {
  assert.equal(row.id, event.id);
  assert.equal(row.link, event.link);
  assert.equal(row.espnUrl, event.espnUrl);
  assert.equal(row.delivery, event.source === 'ESPN' ? event.delivery : null);
  assert.equal(row.phase, event.phase === 'open' ? null : event.phase);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ids = new Set(process.argv.slice(2).map(Number));
  const fixtures = assists.reports.filter(f => ids.has(f.id));
  assert.ok(ids.size && fixtures.length === ids.size, 'Provide reviewed fixture IDs');
  const saved = new Map(anatomy.events.map(e => [e.link, e]));
  for (const f of fixtures) {
    assert.match(f.url, /^https:\/\/site\.api\.espn\.com\/apis\/site\/v2\/sports\/soccer\/[a-z0-9._]+\/summary\?event=\d+$/);
    const response = await fetch(f.url, { signal: AbortSignal.timeout(12000), redirect: 'error' });
    assert.ok(response.ok, 'HTTP ' + response.status);
    for (const row of observeAssists(f, await response.json())) {
      verifyObservation(row, saved.get(row.link));
      console.log(JSON.stringify(row));
    }
    await wait(700);
  }
}
