import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { actions, arrivalAction, engagementSurface, engagementSurfaces, isReportFilter, legacyEngagement, readEngagement, shareUrl } from './engagement.ts';

test('localized report and comparison events have distinct aggregate categories supported in SQL', () => {
  const sql = readFileSync(new URL('../../../supabase/migrations/202612270003_comparison_findings.sql', import.meta.url), 'utf8');
  const reports = readFileSync(new URL('../../../supabase/migrations/202612270004_analysis_reports.sql', import.meta.url), 'utf8');
  const allowed = reports.match(/check \(surface in \(([\s\S]+?)\)\)/)?.[1] ?? '';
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

test('new share actions are restricted to comparisons; only rejected counters can use the legacy mapping', () => {
  for (const action of ['finding_view', 'finding_open', 'story_open', 'finding_arrival']) {
    assert.equal(readEngagement(new URLSearchParams({ surface: 'defense', action })), null);
    assert.ok(readEngagement(new URLSearchParams({ surface: 'milestones', action })));
  }
  for (const surface of ['pitch-maps', 'movement', 'availability', 'chemistry', 'attacking-threat', 'finishing'] as const) {
    assert.equal(engagementSurface('/' + surface), surface);
    assert.deepEqual(legacyEngagement({ surface, action: 'download' }), { surface: 'other', action: 'download' });
  }
  assert.equal(legacyEngagement({ surface: 'milestones', action: 'finding_view' }), null);
  const old = legacyEngagement({ surface: 'milestones', action: 'finding_arrival' });
  assert.deepEqual(old, { action: 'arrival', surface: 'milestones' });
  const oldest = legacyEngagement(old);
  assert.deepEqual(oldest, { action: 'arrival', surface: 'yamal-vs-messi-vs-ronaldo' });
  assert.equal(legacyEngagement(oldest), null);
});

test('the finding tag does not claim other surfaces or ambiguous arrivals', () => {
  const page = new URL('https://www.yamalverse.com/speed?utm_content=finding&utm_source=statcard&utm_medium=share');
  assert.equal(arrivalAction(page), 'arrival');
  page.pathname = '/yamal-vs-messi';
  assert.equal(arrivalAction(page), 'finding_arrival');
  page.searchParams.append('utm_content', 'other');
  assert.equal(arrivalAction(page), 'arrival');
});

test('report filters exclude downloads, section links and language switches', () => {
  const page = new URL('https://www.yamalverse.com/es/remates?stat=accuracy');
  assert.ok(isReportFilter(page, new URL('/es/remates', page)));
  assert.ok(isReportFilter(page, new URL('?team=club', page)));
  const clutch = new URL('/es/grandes-partidos/decisivo', page);
  assert.equal(engagementSurface(clutch.pathname), 'big-games');
  assert.ok(isReportFilter(clutch, new URL('?late=1', clutch)));
  for (const dest of ['#stats', '/shooting', '/shooting/chart?locale=es', 'https://example.org/es/remates']) {
    assert.equal(isReportFilter(page, new URL(dest, page)), false);
  }
});

test('Spanish engagement counts use the existing feature categories without retaining a route or ID', () => {
  assert.equal(engagementSurface('/es/grandes-partidos'), 'big-games');
  assert.equal(engagementSurface('/es/eurocopa'), 'euros');
  assert.equal(engagementSurface('/ca/yamal-vs-messi-vs-ronaldo/age-19'), 'milestones');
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

test('calendar reminders, trophy and club exports stay separate from ordinary comparisons', () => {
  const visit = (path: string) => arrivalAction(new URL(path, 'https://www.yamalverse.com'));
  const reminder = '?utm_source=calendar&utm_medium=reminder';
  assert.equal(visit('/calendar/12345' + reminder), 'reminder_open');
  assert.equal(visit('/es/partidos/206' + reminder), 'reminder_open');
  assert.equal(visit('/matches' + reminder), null);
  assert.equal(visit('/calendar/12345' + reminder + '&utm_medium=share'), null);
  assert.equal(visit('/young-stars/club?games=100&utm_source=statcard&utm_medium=share'), 'arrival');
  assert.equal(visit('/young-stars/club?utm_source=statcard'), null);
  assert.equal(engagementSurface('/young-stars/club'), 'young-stars-club');
  assert.equal(engagementSurface('/es/palmares'), 'honours');
});
