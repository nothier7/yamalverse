import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { formatBoards, leagueRaces, monthlyLeaders } from './league-races.mjs';
import { leagues } from '../src/app/lib/pitchClient.ts';
import { verifiedSnapshot } from '../src/app/lib/pitchAggregate.ts';
import { yamalId } from '../src/app/lib/topRight.ts';
import { competitionLabels, competitivePeriod, competitiveRace, leagueMetrics, leaguePeriods, leagueRace } from '../src/app/lib/leagueRace.ts';
import { periodFilm } from '../src/app/lib/periodRace.ts';
import { sampleMotion } from '../src/app/lib/raceMotion.ts';
import { topRightCopy } from '../src/app/lib/topRightCopy.ts';
import boards from '../src/app/lib/leagueRaceData.json' with { type: 'json' };

const player = (id, dribbles, team = 'Club') => ({
  id: 'p_' + id, name: 'Player ' + id, team, dribbles, created: 2, goals: 1, assists: 1, hidden: 'private',
});
const fixture = (date, lines) => ({ id: 'm_' + date, date, league: 'La Liga', lines });

test('rank all outfield players before trimming to five, retaining ties and inactive totals', () => {
  const january = fixture('2026-01-15', [10, 9, 8, 7, 6, 5].map((n, i) => player(i, n)));
  const february = fixture('2026-02-01', [player(1, 1), player(5, 6, 'New club')]);
  const months = monthlyLeaders([february, january]);
  assert.deepEqual(months[0].dribbles.map(p => p.id), ['p_0', 'p_1', 'p_2', 'p_3', 'p_4']);
  assert.deepEqual(months[1].dribbles.map(p => p.id), ['p_5', 'p_0', 'p_1', 'p_2', 'p_3']);
  assert.deepEqual(months[1].dribbles[0],
    { id: 'p_5', name: 'Player 5', team: 'New club', previous: 5, value: 11 });
  assert.equal(months[1].dribbles[1].previous, 10);
  assert.equal(months[1].dribbles[1].value, 10);
  assert.equal(months[1].created[0].value, 4); // Chances already include assists.
  assert.doesNotMatch(JSON.stringify(months), /private|hidden|assists/);
});

test('duplicate fixtures, duplicate players and missing or invalid counts fail closed', () => {
  const line = player(0, 5);
  const game = fixture('2026-01-01', [line]);
  assert.throws(() => monthlyLeaders([game, game]), /fixture/);
  assert.throws(() => monthlyLeaders([{ ...game, lines: [line, line] }]), /player/);
  for (const change of [{ goals: null }, { created: undefined }, { dribbles: -1 }, { name: '<script>' }]) {
    assert.throws(() => monthlyLeaders([{ ...game, lines: [{ ...line, ...change }] }]), /player/);
  }
});

test('both seasons must match the published aggregates before projecting monthly totals', async () => {
  const readArchive = async season => ({
    matches: Object.values(leagues).map((league, i) => ({
      id: 'm_' + season + '_' + i, league, date: season === '2025' ? '2026-03-02' : '2026-10-15',
      lines: Array.from({ length: 100 }, (_, j) => ({
        ...player(100 * i + j, 2), minutes: 270, shots: 2, carries: 0, passes: 0, role: 'other',
        ...(i + j === 0 ? { id: yamalId } : {}),
      })),
    })),
  });
  const readSnapshot = async season => verifiedSnapshot((await readArchive(season)).matches, season);
  const data = await leagueRaces({ readArchive, readSnapshot });
  assert.deepEqual(data.map(b => b.matches), [10, 5, 5]);
  assert.deepEqual(JSON.parse(formatBoards(data)), data);
  await assert.rejects(leagueRaces({ readSnapshot, readArchive: async season => {
    const archive = await readArchive(season);
    if (season === '2026') archive.matches[0].lines[0].dribbles++;
    return archive;
  } }), /archive and publication differ/);
});

test('calendar year and seasons are independent: known Yamal totals, club transfers and re-entries', () => {
  const year = leagueRace({ period: 'year-2026', stat: 'dribbles', locale: 'en' });
  const row = (i, name) => year.stops[i].rows.find(r => r.name === name);
  assert.equal(row(0, 'Lamine Yamal').value, 20);
  assert.equal(row(4, 'Yan Diomande').context, 'RB Leipzig');
  assert.equal(row(5, 'Yan Diomande').context, 'Real Madrid');
  assert.equal(row(5, 'Yan Diomande').id, row(4, 'Yan Diomande').id);
  assert.equal(row(5, 'Yan Diomande').previous, row(4, 'Yan Diomande').value);
  assert.equal(row(6, 'Jérémy Doku'), undefined);
  assert.equal(row(7, 'Jérémy Doku').previous, 39);
  assert.equal(row(7, 'Jérémy Doku').value, 60);
  assert.equal(leagueRace({ period: 'season-2025', stat: 'dribbles', locale: 'en' }).stops.at(-1).rows[0].value, 133);
  assert.throws(() => leagueRace({ period: 'missing', stat: 'goals', locale: 'en' }), /Unknown/);
});

test('the five 2026 finishers retain their own monthly gains through ties and transfers', () => {
  const { stops } = competitiveRace('en');
  assert.equal(stops.length, 12);
  const series = name => stops.map(stop => stop.rows.find(p => p.name === name));
  const yamal = series('Lamine Yamal');
  assert.deepEqual(yamal.map(p => p.value), [39,65,85,118,118,127,145,157,184,204,222,229]);
  for (const { name } of stops[0].rows) {
    const rows = series(name);
    rows.forEach((p, i) => {
      assert.equal(p.id, rows[0].id);
      assert.equal(p.previous, i ? rows[i-1].value : 0);
      assert.ok(p.value >= p.previous);
      assert.ok(p.crest && existsSync('public' + p.crest));
    });
  }
  const yan = series('Yan Diomande');
  assert.equal(yan[6].context, 'RB Leipzig');
  assert.equal(yan[7].context, 'Real Madrid');
  assert.notEqual(yan[6].crest, yan[7].crest);
  assert.deepEqual(stops[7].rows.slice(1,3).map(p => [p.name, p.value, p.previous]),
    [['Jérémy Doku',106,104], ['Yan Diomande',106,103]]);
  assert.equal(stops[8].rows[1].id, yan[8].id);
});

test('club and country exports keep a distinct scope and finish for every locale and pacing', () => {
  for (const locale of Object.keys(topRightCopy)) {
    const domestic = leagueRace({period: competitivePeriod, stat: 'dribbles', locale});
    const board = competitiveRace(locale);
    assert.ok(domestic.subtitle.includes(competitionLabels[locale].domestic));
    assert.equal(domestic.stops.at(-1).rows.find(p => p.id === yamalId).value, 115);
    assert.ok(board.subtitle.includes(competitionLabels[locale].competitive));
    assert.doesNotMatch(board.title + board.subtitle, /pitchapi|sofascore/i);
    for (const stride of ['auto', 2, 3]) {
      const film = periodFilm(board, { stride, seconds: stride === 'auto' ? 'auto' : 15 });
      assert.equal(film.duration, stride === 'auto' ? 50 : 15);
      const last = sampleMotion(film, film.duration);
      assert.deepEqual(last.rows.map(p => [p.name,p.value]), [
        ['Lamine Yamal',229], ['Yan Diomande',191], ['Jérémy Doku',188],
        ['Michael Olise',150], ['Antonio Nusa',144],
      ]);
    }
  }
});

test('league intro sweeps from zero without inserting a fictitious month',()=>{
  const board=leagueRace({period:'year-2026',stat:'dribbles',locale:'en'});
  const race=periodFilm(board);
  assert.equal(race.stops.length,board.stops.length);
  assert.equal(race.duration,2+board.stops.length*4);
  const open=sampleMotion(race,0);
  assert.equal(open.index,0);
  assert.equal(open.label,'January');
  assert.equal(open.glow,0);
  assert.ok(open.rows.every(row=>row.value===0 && row.width===0 && row.opacity===1));
  const scored=sampleMotion(race,1+race.interval*0.8);
  assert.equal(scored.index,0);
  assert.ok(scored.rows.every(row=>row.gain===row.value));
  assert.equal(scored.rows[0].value,20);
  const end=sampleMotion(race,race.duration);
  assert.equal(end.index,board.stops.length-1);
  assert.deepEqual(sampleMotion(race,race.duration-0.95),end);
});

test('longer creator intervals omit unknown gains and retain the final partial interval',()=>{
  const board = leagueRace({period:'year-2026',stat:'dribbles',locale:'en'});
  const film = periodFilm(board,{seconds:45,stride:2});
  assert.equal(film.custom,true);
  assert.equal(film.duration,45);
  assert.deepEqual(film.stops.map(s=>s.at),[0,2,4,6,8,9]);
  const second = sampleMotion(film,1+film.interval*1.9);
  assert.equal(second.rows.find(row=>row.name==='Luis Díaz').gain,0);
  assert.equal(second.rows.find(row=>row.name==='Lamine Yamal').gain,20);
  const last = sampleMotion(film,45);
  assert.equal(last.rows.find(row=>row.name==='Lamine Yamal').value,115);
});

test('monthly projections and final animation agree for all public metrics, periods and languages', () => {
  assert.deepEqual(leagueMetrics, ['dribbles', 'created', 'goals']);
  assert.deepEqual(leaguePeriods.map(p => p.label), ['2026', '2026/27', '2025/26']);
  for (const board of boards) {
    assert.ok(board.frames.length >= 5);
    assert.equal(board.frames.at(-1).month, board.cutoff.slice(0, 7));
    for (const stat of leagueMetrics) {
      const previous = new Map();
      for (const frame of board.frames) {
        assert.equal(new Set(frame[stat].map(row => row.id)).size, 5);
        for (const { id, value, previous: prior } of frame[stat]) {
          assert.ok(value >= prior && prior >= (previous.get(id) ?? 0));
          previous.set(id, value);
        }
      }
      for (const locale of Object.keys(topRightCopy)) {
        const data = leagueRace({ period: board.id, stat, locale });
        assert.equal(data.title, topRightCopy[locale].metrics[stat]);
        assert.equal(data.unit, 'PitchAPI');
        const film = periodFilm(data);
        for (const { rows } of film.stops) {
          for (const entry of rows) {
            if (entry.crest) assert.ok(existsSync('public' + entry.crest));
            assert.match(entry.color, /^#[0-9a-f]{6}$/);
          }
        }
        const last = sampleMotion(film, film.duration);
        assert.deepEqual(last.rows.map(r => [r.player, r.value]), board.frames.at(-1)[stat].map(r => [r.id, r.value]));
      }
    }
  }
});
