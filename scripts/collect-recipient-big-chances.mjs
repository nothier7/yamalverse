import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';
import fixtures from './backfills/fotmob-shot-events.json' with { type: 'json' };
import misses from './backfills/recipient-shot-maps.json' with { type: 'json' };
import goals from './backfills/recipient-goal-maps.json' with { type: 'json' };
import recipients from './backfills/espn-shot-recipients.json' with { type: 'json' };

export const targets = new Map(fixtures.reports.map((fixture, index) => {
  const rows = [misses.reports[index], goals.reports[index]];
  for (const row of rows) assert.equal(row.id, fixture.id);
  return [fixture.id, rows.flatMap(row => row.shots ?? row.chart)];
}));
const gaps = new Set(recipients.gaps.map(row => row.id));
const yamal = 1467236;

function stat(player, key) {
  const fields = player.stats.flatMap(group => Object.values(group.stats)).filter(s => s.key === key);
  if (!fields.length) return null;
  assert.equal(fields.length, 1);
  const n = fields[0].stat.value;
  assert.ok(Number.isSafeInteger(n) && n >= 0);
  return n;
}

// Audit the same public HTML used by the shot ledgers. Do not query
// unreviewed URLs or treat missing player statistics as zeros.
export function observe(fixture, html) {
  const raw = html.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s)?.[1];
  assert.ok(raw, 'Missing public match report');
  const { general, header, content } = JSON.parse(raw).props.pageProps;
  const creator = content.playerStats[yamal];
  assert.equal(general.finished, true);
  assert.equal(fixture.url, 'https://www.fotmob.com/match/' + general.matchId + '?player=' + yamal);
  assert.equal(creator.teamName, fixture.team);
  assert.equal(Number(creator.id), yamal);
  const date = new Intl.DateTimeFormat('sv-SE', {
    timeZone: fixture.id === 309 ? 'America/Mexico_City' : 'UTC',
  }).format(new Date(general.matchTimeUTCDate));
  assert.equal(date, fixture.date);
  const home = general.homeTeam.name === fixture.team;
  const score = header.status.scoreStr.split(/\s*-\s*/);
  assert.equal((home ? score : score.reverse()).join('-'), fixture.score);

  const team = content.stats.Periods.All.stats.flatMap(group => group.stats);
  const read = key => {
    const fields = team.filter(s => s.key === key);
    assert.equal(fields.length, 1);
    const count = fields[0].stats[home ? 0 : 1];
    assert.ok(Number.isSafeInteger(count) && count >= 0);
    return count;
  };
  const inPlay = shot => shot.period !== 'PenaltyShootout' && !shot.isOwnGoal;
  const shots = content.shotmap.shots.filter(s => Number(s.teamId) === Number(creator.teamId) && inPlay(s));
  const players = new Map();
  for (const shot of targets.get(fixture.id)) {
    const playerId = shot.playerId;
    const player = content.playerStats[playerId];
    assert.equal(Number(player.teamId), Number(creator.teamId));
    const list = shots.filter(s => s.playerId === playerId);
    const ids = list.map(s => s.id);
    const goalsIds = list.filter(s => s.eventType === 'Goal').map(s => s.id);
    const playerShots = player.shotmap.filter(inPlay);
    assert.deepEqual(playerShots.map(s => s.id), ids);
    assert.equal(stat(player, 'total_shots'), ids.length);
    assert.equal(stat(player, 'goals'), goalsIds.length);
    const index = ids.indexOf(shot.id);
    assert.ok(index !== -1 && ids.lastIndexOf(shot.id) === index);
    for (const event of [list[index], playerShots[index]]) {
      for (const key of ['min','minAdded','period','shotType','eventType','playerId','x','y','expectedGoals']) {
        assert.equal(event[key], shot[key], fixture.id + ' / ' + shot.id + ' ' + key);
      }
    }
    players.set(playerId, {
      playerId, shots: ids.length, goals: goalsIds.length, missed: stat(player, 'big_chance_missed_title'),
      ids, goalsIds,
    });
  }
  return {
    creator: stat(creator, 'big_chance_created_team_title'), chances: stat(creator, 'chances_created'),
    assists: stat(creator, 'assists'), teamBig: read('big_chance'), teamMissed: read('big_chance_missed_title'),
    players: [...players.values()],
  };
}

export function classify(id, row) {
  const attempts = targets.get(id);
  const complete = row && !gaps.has(id) && row.creator > 0 && row.chances === attempts.length &&
    row.assists === attempts.filter(s => s.eventType === 'Goal').length;
  const events = attempts.map(s => {
    const goal = s.eventType === 'Goal';
    const p = row?.players.find(p => p.playerId === s.playerId);
    const event = { link: s.link, event: s.id ?? s.key, player: s.playerId ?? s.memberId };
    if (row) {
      assert.ok(p?.ids.includes(s.id));
      assert.equal(p.goalsIds.includes(s.id), goal);
      if (goal ? row.teamBig === row.teamMissed : row.teamMissed === 0) {
        return { ...event, bigChance: false, basis: goal ? 'no-big-goals' : 'no-big-misses' };
      }
      if (complete && !goal && p.missed > 0 && p.missed === p.shots - p.goals) {
        return { ...event, bigChance: true, basis: 'shooter-all' };
      }
      if (complete && row.creator === row.chances && (goal ? s.assistPlayerId === yamal : p.missed > 0)) {
        return { ...event, bigChance: true, basis: 'creator-all' };
      }
    }
    return { ...event, bigChance: null, basis: null };
  });
  // Do not distribute unassigned counts across multiple possible attempts.
  // The only further conclusion permitted is that no credits remain.
  if (complete && events.filter(s => s.bigChance).length === row.creator) {
    for (const event of events) {
      if (event.bigChance !== null) continue;
      event.bigChance = false;
      event.basis = 'creator-exhausted';
    }
  }
  return events.map(event => {
    const known = event.bigChance !== null;
    const url = known ? row.url.replace('?player=' + yamal, '?player=' + event.player) : null;
    return { ...event, evidence: known ? 'reconciled' : null, source: known ? 'FotMob' : null, url };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ids = process.argv.slice(2).map(Number);
  assert.ok(ids.length && ids.every(id => targets.has(id)), 'Provide reviewed match IDs');
  for (const id of new Set(ids)) {
    const fixture = fixtures.reports.find(r => r.id === id);
    assert.ok(targets.get(id).length && fixture.shots !== null);
    assert.match(fixture.url, /^https:\/\/www\.fotmob\.com\/match\/\d+\?player=1467236$/);
    const response = await fetch(fixture.url, { signal: AbortSignal.timeout(15000) });
    assert.ok(response.ok, 'HTTP ' + response.status);
    const row = { id, source: 'FotMob', url: fixture.url, ...observe(fixture, await response.text()) };
    console.log(JSON.stringify({ ...row, shots: classify(id, row) }));
    await wait(350);
  }
}
