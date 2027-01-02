import assert from 'node:assert/strict';
import test from 'node:test';
import type { RecordMatch } from '../lib/competitionRecords';
import { honours } from './honoursData.ts';
import { buildHonoursTimeline } from './honoursTimeline.ts';
import { awardTotals, groupHonours } from './honourGroups.ts';

test('the page title, year chart and filtered list count the same editions', () => {
  const counts = awardTotals(honours);
  assert.deepEqual(counts, { player: 30, goal: 6, selection: 11, wins: 36 });
  const timeline = buildHonoursTimeline(honours, []);
  assert.deepEqual(awardTotals(timeline.flatMap(row => row.entries)), counts);
  const awards = buildHonoursTimeline(honours, [], 'individual');
  assert.deepEqual(awards.map(row => row.entries.length), timeline.map(row => awardTotals(row.entries).wins));
  const selections = buildHonoursTimeline(honours, [], 'selection').flatMap(row => row.entries);
  assert.equal(selections.length, counts.selection);
  assert.ok(selections.every(({ honour }) => honour.category === 'individual' && honour.kind === 'selection'));
});

const final: RecordMatch = {
  id: 20, team: 'Barcelona', competition: 'Supercopa de Espana', season: '2025/26',
  year: 2026, result_outcome: 'W', round: 'Final',
  type: 'Club', date: '2026-01-11', opponent: 'Real Madrid', result_score: '3–2',
  minutes: 90, goals: 0, assists: 0, rating: null,
};

test('season-specific individual awards exclude team titles and annual awards from the same year', () => {
  const year = buildHonoursTimeline(honours, []).find(group => group.year === 2025);
  assert.ok(year);
  const [team, season, annual, selections] = groupHonours(year.entries);
  assert.ok(team.entries.every(({ honour }) => honour.category === 'team'));
  assert.equal(season.period, '2024/25');
  assert.deepEqual(season.entries.map(({ honour }) => honour.title), [
    'La Liga U23 Player of the Season', 'Aldo Rovira Memorial Award', 'AFE Player of the Season',
    'Alfredo Di Stéfano Trophy', 'Catalan Footballer of the Year', 'UEFA Champions League Goal of the Season',
    'UEFA Nations League Fans’ Goal of the Tournament', 'Barcelona Goal of the Season',
  ]);
  assert.equal(annual.period, '2025');
  assert.ok(annual.entries.some(({ honour }) => honour.title === 'Kopa Trophy'));
  assert.ok(selections.entries.some(({ honour }) => honour.title === 'La Liga Team of the Season'));
  assert.equal(team.entries.length + season.entries.length + annual.entries.length + selections.entries.length, year.entries.length);
  assert.deepEqual(groupHonours(team.entries), [team]);
  assert.deepEqual(groupHonours([]), []);
});

test('groups titles by ending year and gives repeat wins separate entries', () => {
  const timeline = buildHonoursTimeline(honours, [], 'team');
  assert.deepEqual(timeline.map(({ year, entries }) => [year, entries.length]), [
    [2026, 3], [2025, 3], [2024, 1], [2023, 1],
  ]);
  assert.deepEqual(timeline.flatMap(({ entries }) => entries.filter(({ honour }) => honour.title === 'La Liga')
    .map(({ period }) => period)), ['2025/26', '2024/25', '2022/23']);
});

test('keeps the two Kopa Trophy awards in their respective years with the official source', () => {
  const timeline = buildHonoursTimeline(honours, [final], 'individual');
  const kopa = timeline.flatMap(({ year, entries }) => entries.filter(({ honour }) => honour.title === 'Kopa Trophy')
    .map(({ honour, campaign }) => [year, campaign, new URL(honour.sourceUrl).hostname]));
  assert.deepEqual(kopa, [[2025, null, 'www.fcbarcelona.com'], [2024, null, 'www.fcbarcelona.com']]);
  assert.equal(timeline.flatMap(({ entries }) => entries).some(({ honour }) => honour.title === 'FIFA World Cup'), false);
});

test('links only unique winning finals in the right period and competition', () => {
  const finals: RecordMatch[] = [
    final,
    { ...final, id: 21, season: '2024/25', result_outcome: 'L' },
    { ...final, id: 22, season: '2024/25', round: 'Semi-finals' },
    { ...final, id: 30, team: 'Spain', type: 'International', competition: 'FIFA World Cup', year: 2026, season: '2026/27' },
    { ...final, id: 40, competition: 'La Liga' },
  ];
  const linked = (rows: RecordMatch[]) => buildHonoursTimeline(honours, rows, 'team')
    .flatMap(({ entries }) => entries.flatMap(({ honour, period, campaign }) =>
      campaign?.kind === 'cup' && campaign.final ? [[honour.title, period, campaign.final.id]] : []));
  assert.deepEqual(linked(finals), [['FIFA World Cup', '2026', 30], ['Spanish Super Cup', '2025/26', 20]]);
  assert.deepEqual(linked([...finals, { ...final, id: 24 }]), [['FIFA World Cup', '2026', 30]]);
});

function campaignFor(title: string, season: string, rows: RecordMatch[]) {
  return buildHonoursTimeline(honours, rows, 'team').flatMap(({ entries }) => entries)
    .find(({ honour, period }) => honour.title === title && period === season)?.campaign;
}

test('uses the tournament year across club seasons and only counts knockout games from the proper tournament', () => {
  const worldCup: RecordMatch = {
    ...final, id: 314, team: 'Spain', type: 'International', competition: 'FIFA World Cup',
    date: '2026-07-19', season: '2026/27', opponent: 'Argentina', result_score: '1-0', minutes: 120,
  };
  const campaign = campaignFor('FIFA World Cup', '2026', [
    worldCup,
    { ...worldCup, id: 313, date: '2026-07-14', opponent: 'France', round: 'Semifinals', minutes: 90 },
    { ...worldCup, id: 308, date: '2026-06-21', season: '2025/26', round: 'Group Stage\n', goals: 1, minutes: 45 },
    { ...worldCup, id: 11, competition: 'WCQ' }, { ...worldCup, id: 12, year: 2022 },
    { ...worldCup, id: 13, team: 'Barcelona' }, { ...worldCup, id: 14, type: 'Club' },
  ]);
  assert.ok(campaign?.kind === 'cup');
  assert.deepEqual(campaign.totals, { appearances: 3, goals: 1, assists: 0, minutes: 255 });
  assert.deepEqual(campaign.knockout, { appearances: 2, goals: 0, assists: 0, minutes: 210 });
  assert.deepEqual(campaign.rounds.map(row => [row.id, row.stage]), [[313, 'Semi-final']]);
  assert.equal(campaign.final?.id, 314);
  assert.equal(campaign.archive, '/matches?team=international&year=2026&competition=FIFA+World+Cup');
});

test('keeps each knockout leg, including draws, and does not replace missing contributions with zero', () => {
  const match = { ...final, competition: 'Copa del Rey', season: '2024/25', year: 2025 };
  const campaign = campaignFor('Copa del Rey', '2024/25', [
    { ...match, id: 238, date: '2025-04-02', round: 'Semi-finals', assists: null },
    { ...match, id: 245, date: '2025-04-26', assists: 2 },
    { ...match, id: 229, date: '2025-02-25', result_outcome: 'D', round: 'Semi-finals', assists: 1 },
  ]);
  assert.ok(campaign?.kind === 'cup');
  assert.deepEqual(campaign.rounds.map(row => row.id), [229, 238]);
  assert.equal(campaign.final?.assists, 2);
  assert.equal(campaign.totals.assists, null);
  assert.equal(campaign.knockout?.assists, null);
  assert.equal(campaign.knockout?.appearances, 3);
});

test('keeps La Liga seasons distinct, lists recent appearances and never invents a final', () => {
  const league = { ...final, competition: 'La Liga', round: 'Matchweek 1' };
  const campaign = campaignFor('La Liga', '2025/26', [
    { ...league, id: 1, season: '2024/25', goals: 10 },
    { ...league, id: 2, date: '2025-08-15', year: 2025, goals: 1 },
    { ...league, id: 3, date: '2025-10-20', year: 2025, assists: 1 },
    { ...league, id: 4, date: '2026-03-20', assists: 1 }, league, final,
  ]);
  assert.ok(campaign?.kind === 'league');
  assert.deepEqual(campaign.totals, { appearances: 4, goals: 1, assists: 2, minutes: 360 });
  assert.deepEqual(campaign.latest.map(row => row.id), [3, 20, 4]);
  assert.equal(campaign.archive, '/matches?team=club&season=2025%2F26&competition=La+Liga');
  assert.equal('final' in campaign, false);
});

test('keeps all trophies without implying zero appearances when the match archive is missing', () => {
  const trophies = buildHonoursTimeline(honours, [], 'team').flatMap(({ entries }) => entries);
  assert.equal(trophies.length, 8);
  assert.ok(trophies.every(({ campaign }) => campaign?.kind === 'unavailable'));
});
