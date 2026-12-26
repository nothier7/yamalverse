import assert from 'node:assert/strict';
import test from 'node:test';
import { birthday, buildMatchup, compareAt, type Game, type Opponents } from './careerRace.ts';
import { parsePreviewParams, plot, previewPlot } from './comparisonPreview.ts';

const game = (date: string, goals: number | null): Game => ({
  date, type: 'Club', minutes: 90, goals, assists: 1, opponent: 'Opponent',
});
const rivals: Opponents = {
  rival: 'both',
  archive: { messi: [game('2004-10-16', 0), game('2004-10-24', 1)],
    ronaldo: [game('2002-08-14', 0), game('2002-09-01', 2)] },
};

test('preview parameters accept canonical selections and refuse extraneous or ambiguous data', () => {
  const parse = (s: string) => parsePreviewParams(new URLSearchParams(s));
  const link = 'locale=es&rival=both&mode=games&team=club&stat=goals&at=100';
  assert.deepEqual(parse(link), { locale: 'es', rival: 'both',
    selection: { mode: 'games', team: 'club', stat: 'goals', at: 100 } });
  assert.equal(parse('locale=en&rival=messi')?.selection.at, null);
  for (const invalid of ['locale=de&rival=both', 'locale=pt-BR&rival=both', 'locale=en&rival=none', link + '&at=99',
    link + '&title=Fake', link.replace('at=100', 'at=-1'), link.replace('club', 'fakes')]) {
    assert.equal(parse(invalid), null);
  }
});

test('a shared cutoff excludes later totals from both the path and the vertical scale', () => {
  const initial = [game('2023-04-29', 1)];
  const chart = (games: Game[]) => {
    const race = buildMatchup(games, rivals, 'games', 'all');
    return previewPlot(race, compareAt(race, 1), 'ga');
  };
  assert.deepEqual(chart(initial), chart([...initial, game('2023-09-08', 25)]));
  const { paths, ticks } = chart(initial);
  assert.equal(ticks.length, 1);
  assert.equal(paths[1].end?.y, paths[2].end?.y);
  assert.ok(paths[1].end && paths[2].end && paths[1].end.radius > paths[2].end.radius);
});

test('a missing total discontinues the series, while a pre-debut zero gets a marker', () => {
  const race = buildMatchup([game('2023-04-29', null), game('2024-09-01', 4)], rivals, 'age', 'all');
  const score = compareAt(race, birthday(16));
  const { paths, ticks } = previewPlot(race, score, 'goals');
  assert.equal(paths[0].end, null);
  assert.equal(paths[1].end?.y, plot.bottom);
  assert.deepEqual(ticks.map(t => t.value), [15, 16]);
});
