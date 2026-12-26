import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { actions, engagementSurface, engagementSurfaces, isReportFilter, readEngagement, shareUrl } from './engagement.ts';

test('localized report and comparison events have distinct aggregate categories supported in SQL', () => {
  const sql = readFileSync(new URL('../../../supabase/migrations/202612260003_expected_and_prompts.sql', import.meta.url), 'utf8');
  const surfaces = readFileSync(new URL('../../../supabase/migrations/202612260004_engagement_tools.sql', import.meta.url), 'utf8');
  const allowed = surfaces.match(/check \(surface in \(([\s\S]+?)\)\)/)?.[1] ?? '';
  assert.deepEqual([...allowed.matchAll(/'([^']+)'/g)].map(m => m[1]).sort(), [...engagementSurfaces].sort());
  const allowedActions = sql.match(/check \(action in \(([\s\S]+?)\)\)/)?.[1] ?? '';
  assert.deepEqual([...allowedActions.matchAll(/'([^']+)'/g)].map(m => m[1]).sort(), [...actions].sort());
  for (const path of ['/', '/es', '/ca', '/pt', '/fr']) assert.equal(engagementSurface(path), 'home');
  for (const name of ['young-stars', 'chart-builder', 'stat-cards', 'calendar', 'progression', 'international', 'club']) {
    assert.equal(engagementSurface('/' + name), name);
  }
  for (const action of ['prompt_view', 'prompt_click', 'prompt_dismiss']) {
    assert.deepEqual(readEngagement(new URLSearchParams({ surface: 'dribbles', action })), { surface: 'dribbles', action });
    assert.equal(readEngagement(new URLSearchParams({ surface: 'dribbles', action, user: 'x' })), null);
  }
  for (const [name, es] of [
    ['playmaking', 'creacion-de-juego'], ['shooting', 'remates'], ['passing', 'pases'], ['defense', 'defensa'], ['fouls-drawn', 'faltas-recibidas'],
    ['yamal-vs-ronaldo', 'yamal-vs-ronaldo'], ['yamal-vs-messi-vs-ronaldo', 'yamal-vs-messi-vs-ronaldo'],
  ]) {
    for (const path of ['/' + name, '/es/' + es]) {
      const surface = engagementSurface(path);
      assert.equal(surface, name);
      assert.deepEqual(readEngagement(new URLSearchParams({ surface, action: 'download' })), { surface: name, action: 'download' });
    }
  }
});

test('report filters exclude downloads, section links and language switches', () => {
  const page = new URL('https://www.yamalverse.com/es/remates?stat=accuracy');
  assert.ok(isReportFilter(page, new URL('/es/remates', page)));
  assert.ok(isReportFilter(page, new URL('?team=club', page)));
  for (const dest of ['#stats', '/shooting', '/shooting/chart?locale=es', 'https://example.org/es/remates']) {
    assert.equal(isReportFilter(page, new URL(dest, page)), false);
  }
});

test('Spanish engagement counts use the existing feature categories without retaining a route or ID', () => {
  assert.equal(engagementSurface('/es/grandes-partidos'), 'big-games');
  assert.equal(engagementSurface('/es/yamal-vs-messi'), 'yamal-vs-messi');
  assert.equal(engagementSurface('/es/partidos/194'), 'matches');
  assert.equal(engagementSurface('/es/rivales'), 'opponents');
  assert.equal(engagementSurface('/es/rivales/francia'), 'opponents');
  assert.equal(engagementSurface('/es/unlisted'), 'other');
});

test('only accepts aggregate event dimensions and rejects extra fields', () => {
  const read = (query: string) => readEngagement(new URLSearchParams(query));
  assert.deepEqual(read('surface=big-games&action=arrival'), { surface: 'big-games', action: 'arrival' });
  assert.equal(read('surface=big-games&action=arrival&q=personal'), null);
  assert.equal(read('surface=big-games&action=arrival&action=share'), null);
  assert.equal(read('surface=unknown&action=share'), null);
  assert.equal(read('surface=other&action=arbitrary'), null);
});

test('share URLs preserve the comparison and label arrivals', () => {
  const link = new URL(shareUrl('/yamal-vs-messi', new URLSearchParams('at=20&stat=goals')));
  assert.equal(link.searchParams.get('at'), '20');
  assert.equal(link.searchParams.get('utm_source'), 'statcard');
});
