import assert from 'node:assert/strict';
import { parseEventSummary, teams } from '../src/app/lib/matchday.ts';
import { extractRecoveries } from './fotmob-recoveries.mjs';
import { archiveName } from './auto-fixtures.mjs';

const player = '362150';
const aliases = new Map([
  ['racing santander', 'r racing club'],
  ['deportivo', 'deportivo coruna'], ['deportivo la coruna', 'deportivo coruna'],
  ['alaves', 'deportivo alaves'], ['athletic bilbao', 'athletic club'], ['real betis', 'betis'],
  ['atletico de madrid', 'atletico madrid'], ['paris saint germain', 'paris s g'], ['psg', 'paris s g'],
  ['bayern munchen', 'bayern munich'], ['borussia dortmund', 'dortmund'], ['inter milan', 'inter'],
  ['celta de vigo', 'celta vigo'], ['real valladolid', 'valladolid'], ['real oviedo', 'oviedo'],
]);
function normalized(value) {
  const name = value.normalize('NFD').replace(/\p{Mark}/gu, '').toLowerCase()
    .replace(/\b(fc|cf|ud)\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  return aliases.get(name) ?? name;
}
function positive(value) {
  assert.ok(Number.isSafeInteger(value) && value > 0, 'Invalid provider identifier');
  return value;
}
function label(value) {
  assert.ok(typeof value === 'string' && value.trim() && value.length < 100 && !/[<>\r\n]/u.test(value), 'Invalid provider label');
  return value;
}

function espn(row, report, url) {
  const id = new URL(url).searchParams.get('event');
  const match = parseEventSummary(report, id, Date.now());
  assert.equal(match?.kind, 'final', 'ESPN not final');
  const { fixture, teamScore, opponentScore } = match;
  const score = teamScore + '-' + opponentScore;
  const home = fixture.home === row.team;
  const { team, date, competition, opponent, location } = row;
  assert.ok(fixture.team === team && fixture.competition === competition && fixture.kickoff.slice(0, 10) === date &&
    normalized(archiveName(home ? fixture.away : fixture.home)) === normalized(opponent) &&
    score === row.result_score.replace('–', '-'), 'ESPN fixture mismatch');
  const game = report.header.competitions[0];
  assert.ok(location === 'Neutral' || location === (home ? 'Home' : 'Away'), 'Venue mismatch');
  const squad = report.rosters.find(r => r.team.id === teams[team]).roster;
  const roster = new Map(squad.map(p => [p.athlete.id, p]));
  const p = roster.get(player);
  assert.ok(p && p.starter === row.start && p.subbedIn === !row.start && typeof p.subbedOut === 'boolean',
    'ESPN selection mismatch');
  const selection = p.starter ? 'starting' : 'substitute';
  const sheet = { id: row.id, team, date, competition, opponent, score, location, selection, url, squad: squad.length };
  const goals = [], assisted = [];
  let change = null;
  const teamGoals = [];
  const seen = new Set();
  let us = 0, them = 0;
  for (const event of report.keyEvents) {
    if (event.shootout) continue;
    const people = event.participants?.map(p => p.athlete?.id) ?? [];
    const swap = event.type.text.includes('Substitution') && people.includes(player);
    if (!swap && !event.scoringPlay) continue;
    const key = positive(Number(event.id));
    assert.ok(!seen.has(key), 'Duplicate ESPN event');
    seen.add(key);
    const period = event.period.number;
    const stamp = event.clock.displayValue;
    const clock = /^(\d+)'(?:\+(\d+)')?$/.exec(stamp);
    assert.ok(clock && [1,2,3,4].includes(period), 'Unknown ESPN clock');
    const minute = Number(clock[1]), added = Number(clock[2] ?? 0);
    assert.ok(minute >= [0,0,45,90,105][period] && minute <= [0,45,90,105,120][period], 'Inconsistent period');
    const ownSide = event.team.id === teams[team];
    if (swap) {
      const peer = people[p.subbedIn ? 1 : 0];
      assert.ok(!change && ownSide && people[p.subbedIn ? 0 : 1] === player && peer !== player && roster.has(peer),
        'Inconsistent substitution');
      change = { event: key, action: p.subbedIn ? 'on' : 'off', partner: positive(Number(peer)),
        period, minute, added, goalsBefore: goals.length };
      continue;
    }
    assert.ok(game.competitors.some(c => c.id === event.team.id || c.team.id === event.team.id), 'Unknown scoring team');
    if (ownSide) us++;
    else them++;
    const ownGoal = event.type.text.includes('Own');
    const [scorer, creator] = people;
    const role = !ownSide || ownGoal ? null : scorer === player ? 'goal' : creator === player ? 'assist' : null;
    if (role) assert.ok(change ? change.action === 'on' : p.starter, 'Contribution outside playing time');
    if (role === 'assist') {
      assert.ok(roster.has(scorer) && /Assisted by Lamine Yamal\b/i.test(event.text), 'Unconfirmed goal recipient');
      assisted.push({ eventId: key, minute: stamp, playerId: positive(Number(scorer)),
        name: label(roster.get(scorer).athlete.displayName), type: label(event.type.text) });
    }
    if (role === 'goal') teamGoals.push({ minute, added, score: home ? [us, them] : [them, us] });
    goals.push({ event: key, minute, added, side: ownSide ? 'for' : 'against', role });
  }
  const rosterAssists = p.stats?.find(stat => stat.name === 'goalAssists')?.value ?? null;
  assert.ok(assisted.length === row.assists && (rosterAssists === null || rosterAssists === row.assists) &&
    us === teamScore && them === opponentScore && teamGoals.length === row.goals, 'Scoring or assist counts disagree');
  assert.equal(Number(!!change), Number(p.subbedOut) + Number(p.subbedIn), 'Missing substitution');
  const finish = game.status.type.name.replace('STATUS_', '');
  const end = report.keyEvents.at(-1)?.clock?.value;
  const nominalMinutes = finish === 'FINAL_PEN' ? ([5400,7200].includes(end) ? end / 60 : null)
    : finish === 'FINAL_AET' ? 120 : 90;
  assert.ok(nominalMinutes, 'Unverified shootout duration');
  const substitution = { id: row.id, date, match: Number(id), finish, nominalMinutes, change };
  const sequence = { id: row.id, date, team, opponent, competition, score, url, goals };
  const recipients = { id: row.id, date, team, opponent, score, url,
    assists: assisted.length, espnRosterAssists: rosterAssists, goals: assisted };
  return { sheet, sequence, recipients, substitution, teamGoals };
}

function shotFields(event) {
  const { id, min, minAdded, period, eventType, shotType, situation, isBlocked, isOnTarget,
    x, y, goalCrossedY, goalCrossedZ, expectedGoals, expectedGoalsOnTarget } = event;
  positive(id);
  assert.ok(event.playerId === 1467236 && !event.isOwnGoal && ['LeftFoot','RightFoot','Header'].includes(shotType)
    && ['Miss','Goal','AttemptSaved','Post'].includes(eventType)
    && [x,y,goalCrossedY,goalCrossedZ,expectedGoals].every(Number.isFinite)
    && x >= 0 && x <= 105 && y >= 0 && y <= 68 && expectedGoals >= 0 && expectedGoals <= 1
    && (expectedGoalsOnTarget == null || Number.isFinite(expectedGoalsOnTarget) &&
      expectedGoalsOnTarget >= 0 && expectedGoalsOnTarget <= 1)
    && typeof isBlocked === 'boolean' && typeof isOnTarget === 'boolean' &&
    Number.isInteger(min) && min > 0 && min <= 120 && Number.isInteger(minAdded ?? 0), 'Invalid shot evidence');
  return { id, min, minAdded: minAdded ?? null, period: label(period), eventType, shotType, situation: label(situation),
    isBlocked, isOnTarget, x, y, goalCrossedY, goalCrossedZ, expectedGoals, expectedGoalsOnTarget: expectedGoalsOnTarget ?? null };
}

export function reconcile(row, { summary, url, fotmobId, report }) {
  const { sheet, sequence, substitution, recipients, teamGoals } = espn(row, summary, url);
  const { id, team, opponent, date, competition, score } = sheet;
  const fixture = { id, team, opponent, date, competition, score };
  const fm = extractRecoveries(fotmobId, fixture, report);
  const raw = JSON.parse(report.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s)?.[1] ?? report);
  const { general, content } = raw.props?.pageProps ?? raw;
  const home = general.homeTeam.name === team;
  const opponentId = positive(Number((home ? general.awayTeam : general.homeTeam).id));
  const p = content.playerStats[1467236];
  const fields = p.stats.flatMap(group => Object.values(group.stats));
  const stat = name => {
    const field = fields.find(f => f.key === name);
    if (field?.stat?.value == null) return null;
    const n = field.stat.value;
    assert.ok(Number.isFinite(n) && n >= 0 && n < 1000, 'Invalid FotMob stat');
    return n;
  };
  assert.ok(stat('goals') === row.goals && stat('assists') === row.assists &&
    (stat('total_shots') ?? (p.shotmap?.length === 0 ? 0 : null)) === row.shots_total, 'Player totals conflict');
  const map = p.shotmap?.filter(s => s.period !== 'PenaltyShootout');
  assert.ok(map && map.length === row.shots_total && new Set(map.map(s => s.id)).size === map.length,
    'Incomplete shot map');
  const shots = { ...fixture, url: fm.url, total_shots: map.length, ShotsOnTarget: stat('ShotsOnTarget'),
    chances_created: stat('chances_created'), big_chance_missed_title: stat('big_chance_missed_title'),
    expected_goals: stat('expected_goals'), expected_goals_on_target_variant: stat('expected_goals_on_target_variant'),
    goals: row.goals, review: [], shots: map.map(shotFields) };
  const keepers = {};
  const events = map.map(s => {
    assert.equal(Number(s.teamId), Number(p.teamId));
    if (s.keeperId) {
      const keeper = content.playerStats[positive(s.keeperId)];
      assert.equal(Number(keeper?.teamId), opponentId, 'Unknown goalkeeper');
      keepers[s.keeperId] = label(keeper.name);
    }
    return { id: s.id, isSavedOffLine: s.isSavedOffLine, blockedX: s.blockedX ?? null, blockedY: s.blockedY ?? null,
      keeperId: s.keeperId ?? null, isFromInsideBox: s.isFromInsideBox };
  });
  const scoring = content.matchFacts.events.events.filter(e => e.type === 'Goal' && !e.isPenaltyShootoutEvent && !e.ownGoal);
  const goals = scoring.filter(e => e.playerId === 1467236).map((e, i) => {
    const shot = map.find(s => s.id === e.shotmapEvent?.id && s.eventType === 'Goal');
    assert.ok(shot && e.isHome === home && e.time === shot.min, 'Scoring shot missing');
    assert.deepEqual({ minute: e.time, added: e.overloadTime ?? 0, score: e.newScore }, teamGoals[i], 'Goal order conflict');
    const assistPlayerId = e.assistPlayerId == null ? null : positive(e.assistPlayerId);
    return { eventId: positive(e.eventId), time: e.time, added: e.overloadTime ?? null, score: e.newScore, shotId: shot.id,
      assistPlayerId, assistName: assistPlayerId ? label(e.assistInput) : null };
  });
  assert.equal(goals.length, row.goals, 'Missing goal detail');
  assert.equal(map.filter(s => s.eventType === 'Goal').length, row.goals);
  const created = scoring.filter(e => e.assistPlayerId === 1467236);
  assert.deepEqual(created.map(e => [e.time, e.overloadTime ?? 0]),
    sequence.goals.filter(g => g.role === 'assist').map(g => [g.minute, g.added]), 'Assist event mismatch');
  const detail = { id, date, url: fm.url, home, opponentId, ShotsOffTarget: stat('ShotsOffTarget'),
    blocked_shots: stat('blocked_shots'), line_breaking_passes: stat('line_breaking_passes'), goals, keepers, events };
  for (const key of ['ShotsOffTarget', 'blocked_shots', 'line_breaking_passes']) {
    if (detail[key] == null) delete detail[key];
  }
  return { sheet, sequence, substitution, recipients, shots, detail };
}
