import assert from 'node:assert/strict';
import test from 'node:test';
import ledger from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import changes from '../../../scripts/backfills/espn-team-changes.json' with { type: 'json' };
import stints from '../../../scripts/backfills/espn-substitutions.json' with { type: 'json' };
import { teammatesArchive } from './teammatesArchive.ts';
import { partnershipParams, partnershipReport } from './partnership.ts';
import { teammateCompetitions, teammateReport } from './teammates.ts';
import { teammateSnapshots } from './teammateSnapshots.ts';
import { teammateSearch, teammateSelection, teammateSocial } from './teammateSelection.ts';
import { readTeammatePreview } from './teammatePreview.ts';
import { teammateCard } from './teammateCard.ts';
import { siteLanguages } from './siteLanguages.ts';
import { languageHref } from './locale.ts';
import { competitionName } from './footballNames.ts';

const rows = ledger.reports.map(r => {
  const year = Number(r.date.slice(0, 4)) - Number(r.date.slice(5, 7) < '08');
  return {
    id: r.id, date: r.date, team: r.team, opponent: r.opponent, result_score: r.score.replace('-', '–'),
    competition: r.competition, season: year + '/' + String(year + 1).slice(2),
    goals: r.goals.filter(g => g.role === 'goal').length, assists: r.goals.filter(g => g.role === 'assist').length,
    minutes: null, rating: null,
  };
});
const archive = teammatesArchive(rows);
function report(q = '') {
  const view = partnershipReport(archive, new URLSearchParams(q));
  assert.ok(view);
  return view;
}

test('every Yamal stint reconciles to the opening XI, substitutions and active red cards', () => {
  const games = archive.pitch.toReversed();
  assert.deepEqual(games.map(g => g.id), rows.map(g => g.id));
  assert.deepEqual(games.filter(g => g.end === 120).map(g => g.id), [161,190,235,245,248,254,314]);
  for (const [i, game] of games.entries()) {
    const { change } = stints.reports[i];
    const start = change?.action === 'on' ? change.minute : 0;
    const end = change?.action === 'off' ? change.minute : game.end;
    assert.equal(game.minutes, end - start);
    const { red } = changes.reports[i];
    const short = red?.onPitch ? Math.max(0, end - Math.max(start, red.minute)) : 0;
    let sum = 0;
    const players = new Set<number>();
    for (const [id, from, to, goals, assists] of game.overlaps) {
      assert.ok(!players.has(id) && id !== 362150 && archive.players[id]);
      assert.ok(from >= start && to <= end && to >= from);
      assert.ok(goals <= game.goals && assists <= game.assists);
      players.add(id);
      sum += to - from;
    }
    assert.equal(sum, game.minutes * 10 - short, 'match #' + game.id);
  }
  assert.equal(teammatesArchive([rows[0], rows[0]]).pitch.length, 0);
  assert.equal(teammatesArchive([{ ...rows[0], assists: 1 }]).pitch.length, 0);
});

test('substitute intervals and goal ordinals do not count replacements or a bench dismissal', () => {
  const span = (id: number, player: number) => archive.pitch.find(g => g.id === id)?.overlaps.find(([p]) => p === player);
  assert.equal(span(128, 323702), undefined);
  assert.equal(span(128, 250465), undefined);
  assert.deepEqual(span(128, 140740), [140740, 83, 90, 0, 0]);
  assert.deepEqual(span(233, 250465), [250465, 0, 90, 1, 0]);
  assert.equal(span(233, 323702), undefined);
  assert.deepEqual(span(288, 128714), [128714, 0, 85, 0, 0]);
  assert.deepEqual(span(338, 354334), [354334, 0, 68, 0, 1]);
});

test('shared and separate minutes and contributions partition all 208 appearances for every partner', () => {
  const view = report();
  assert.equal(view.games, 208);
  assert.equal(view.count, 15561);
  assert.deepEqual(view.ranked.slice(0,2), [
    { id: 368992, name: 'Pau Cubarsí', count: 10261, club: 9211, international: 1050 },
    { id: 250465, name: 'Pedri', count: 9922, club: 8536, international: 1386 },
  ]);
  for (const { id, count } of view.ranked) {
    const { withPlayer: a, withoutPlayer: b } = report('partner=' + id);
    assert.equal(a.minutes, count);
    assert.deepEqual([a.minutes + b.minutes, a.goals + b.goals, a.assists + b.assists], [15561,75,73]);
    if (count < 90) assert.equal(a.per90, null);
  }
  const pedri = report('partner=250465');
  assert.deepEqual(pedri.withPlayer, { minutes: 9922, count: 159, goals: 47, assists: 54, per90: 90 * 101 / 9922 });
  assert.equal(pedri.withoutPlayer.per90, 90 * 47 / 5639);
});

test('partner, team and period share links round-trip and only accept eligible selections', () => {
  for (const scope of ['team=club&period=2025%2F26', 'team=international&period=2024']) {
    const q = 'view=pitch&' + scope + '&partner=250465';
    const view = report(q);
    assert.equal(partnershipParams(view.filters, 'pitch').toString(), q);
    assert.ok(view.together.every(g => g.team === view.filters.team && g.period === view.filters.period));
    assert.equal(partnershipParams(view.filters, 'starts').toString(), q.slice(11));
  }
  assert.equal(report('team=international&partner=231692').filters.partner, '');
});

test('the ten competitions partition starts, minutes and Opta contributions without double-counting friendlies', () => {
  const all = report();
  assert.equal(all.competitions.length, 10);
  let games = 0, minutes = 0, starts = 0, goals = 0, assists = 0;
  for (const code of all.competitions) {
    const filter = 'competition=' + code;
    const view = report(filter);
    const start = teammateReport(archive, new URLSearchParams(filter));
    assert.ok(start);
    assert.equal(view.filters.competition, code);
    assert.equal(start.filters.competition, code);
    assert.ok([...start.together, ...start.other, ...view.together].every(g => g.competition === teammateCompetitions[code]));
    assert.ok(view.periods.every(period => archive.pitch.some(g =>
      g.period === period && g.competition === teammateCompetitions[code])));
    games += view.games;
    minutes += view.count;
    starts += start.count;
    goals += view.withPlayer.goals + view.withoutPlayer.goals;
    assists += view.withPlayer.assists + view.withoutPlayer.assists;
  }
  assert.deepEqual([games, minutes, starts, goals, assists], [208, 15561, 175, 75, 73]);
  assert.deepEqual(report('competition=worldcup').periods, ['2026']);
  assert.deepEqual(report('team=club&period=2022%2F23').competitions, ['laliga']);
});

test('prepared competition leaders restore the same sample across all five report and image locales', () => {
  const selections = teammateSnapshots(archive);
  assert.equal(selections.length, 34);
  assert.equal(new Set(selections.map(s => s.query)).size, selections.length);
  const liga = selections.filter(s => s.period === '2024/25' && s.competition === 'laliga');
  assert.deepEqual(liga.map(s => [s.mode, s.name, s.withPlayer.count, s.withPlayer.assists]),
    [['starts', 'Pedri', 28, 10], ['pitch', 'Raphinha', 33, 12]]);
  for (const selection of selections) for (const language of siteLanguages) {
    const card = teammateCard(language, selection);
    const post = new URL(card.post.url);
    const social = teammateSocial(language, selection);
    assert.equal(languageHref(post.pathname, post.searchParams), social.url);
    assert.equal(teammateSearch(Object.fromEntries(post.searchParams)), selection.query);
    assert.deepEqual(teammateSelection(archive, post.searchParams), selection);
    assert.ok(card.context.includes(selection.period));
    if (selection.competition) {
      const tournament = competitionName(teammateCompetitions[selection.competition], language);
      assert.ok(card.context.includes(tournament));
      assert.ok(social.description.includes(tournament));
      assert.ok(card.filename.includes('-' + selection.competition + '-'));
    }
    const image = readTeammatePreview(new URL(social.image.url, post.origin).searchParams);
    assert.equal(image?.locale, language);
    assert.ok(image);
    assert.deepEqual(teammateSelection(archive, image.filters), selection);
  }
});
