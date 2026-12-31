import assert from 'node:assert/strict';
import test from 'node:test';
import { readProject, studioView, type StudioData } from './creatorStudio.ts';
import { readSelection } from './careerRace.ts';
import { raceFrame } from './barRace.ts';
import { messiArchive } from './messiArchive.ts';
import { ronaldoArchive } from './ronaldoArchive.ts';
import { siteLanguages } from './siteLanguages.ts';
import matches from '../../../scripts/backfills/score-sequences.json' with { type:'json' };

const data: StudioData = {
  yamal: matches.reports.map(g => ({
    date:g.date, type:g.team==='Spain'?'International':'Club', opponent:g.opponent, minutes:null,
    goals:g.goals.filter(e=>e.role==='goal').length, assists:g.goals.filter(e=>e.role==='assist').length,
  })),
  archive: { messi:messiArchive, ronaldo:ronaldoArchive },
};

test('the editor URL, comparison link, caption and exported finish agree in every language', () => {
  for (const locale of siteLanguages) for (const mode of ['age','games'] as const)
  for (const rival of ['messi','ronaldo','both'] as const) for (const team of ['all','club','international'] as const)
  for (const stat of ['goals','assists','ga'] as const) {
    const view = studioView(data,{locale,mode,team,rival,stat,at:null});
    assert.ok(view);
    const path = new URL(view.path, 'https://www.yamalverse.com');
    assert.equal(path.pathname, '/studio');
    assert.deepEqual(readProject(Object.fromEntries(path.searchParams)),view.selected);
    const url = new URL(view.post.url);
    assert.equal(url.origin,'https://www.yamalverse.com');
    assert.deepEqual(readSelection(url.searchParams), {mode,team,stat,at:view.selected.at});
    const end = raceFrame(view.film, view.film.duration);
    assert.equal(end.at,view.selected.at);
    assert.equal(view.post.caption.split('\n')[1],view.post.standings);
    const scores = view.post.standings.split(' / ');
    assert.deepEqual(scores.map(s=>s.split(' ').at(-1)),view.score.entries.map(({line})=>String(line[stat] ?? '—')));
    for (const {player,line} of view.score.entries)
      assert.equal(end.rows.find(r=>r.player===player)?.value,line[stat]);
  }
});

test('private input and malformed options never reach links, captions or filenames', () => {
  const project = readProject({ locale:'invalid', rival:['messi','ronaldo'], mode:'<>', stat:'oops',
    at:'-11', team:'no', handle:'privatehandle', email:'private@example.org' });
  assert.deepEqual(project,{locale:'en',rival:'both',mode:'games',stat:'ga',team:'all',at:null});
  const view = studioView(data,{...project,at:999999});
  assert.ok(view);
  assert.equal(view.selected.at,view.race.max);
  assert.doesNotMatch([view.path, view.post.url, view.post.caption, view.filename].join(' '), /private|999999/);
});

test('custom timing stays in the editor, never in stats URLs or public project parameters',()=>{
  const request=readProject({mode:'games',at:'103',games:'5',seconds:'60',months:'3',pro:'true'});
  const normal=studioView(data,request);
  const pro=studioView(data,request,{games:5,months:3,seconds:60});
  assert.ok(normal && pro);
  assert.equal(normal.film.custom,false);
  assert.equal(pro.film.custom,true);
  assert.equal(pro.film.duration,60);
  assert.equal(pro.film.stops.length,22);
  assert.equal(pro.film.stops.at(-1)?.at,103);
  assert.equal(pro.path,normal.path);
  assert.equal(pro.post.url,normal.post.url);
  assert.deepEqual(pro.score,normal.score);
});

test('an empty comparison or unknown total cannot be exported as zero', () => {
  const project = readProject({stat:'goals'});
  assert.equal(studioView({...data,yamal:[]},project),null);
  const missing = studioView({...data,yamal:[{...data.yamal[0],goals:null}]},project);
  assert.ok(missing);
  assert.equal(missing.complete,false);
  assert.match(missing.post.caption,/—/);
});
