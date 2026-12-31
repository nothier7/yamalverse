import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allowsEngagement, track, trackGame } from './engagement.ts';
import { analyticsChoice, analyticsPreference, consentKey, saveAnalyticsPreference, startAnalytics, validMeasurementId } from './googleAnalytics.ts';
import { SITE_ORIGIN } from './siteOrigin.ts';

const id = 'G-012345ABCD';

test('daily games send only opted-in milestones and never post guesses to the database', t => {
  const location = { origin: SITE_ORIGIN, pathname: '/games', hash: '#missing-five' };
  Object.defineProperty(globalThis, 'window', { value: { location }, configurable: true });
  t.after(() => { Reflect.deleteProperty(globalThis, 'window'); });
  const firstParty = t.mock.method(globalThis, 'fetch', async () => new Response());
  let granted = false;
  const events: unknown[][] = [];
  const tag = { send: (...args: unknown[]) => { if (args[0] === 'event') events.push(args); }, stop() {} };
  const open = () => startAnalytics(id, () => granted, () => tag);
  assert.equal(open(), null);
  trackGame('game_start', 'missing-five');
  granted = true;
  const session = open();
  assert.ok(session);
  session.view('/games');
  trackGame('game_start', 'missing-five');
  trackGame('game_return', 'missing-five');
  trackGame('game_complete', 'missing-five');
  granted = false;
  trackGame('game_start', 'blind-rank');
  session.stop();
  assert.deepEqual(events.map(e => e[1]), ['page_view', 'yv_game_start', 'yv_game_return', 'yv_game_complete']);
  assert.deepEqual(events[1][2], {
    send_to: id, section: 'games', game: 'missing-five', page_title: 'Yamalverse · games', page_location: SITE_ORIGIN + '/games',
  });
  assert.equal(firstParty.mock.callCount(), 0);
});

test('only a canonical production visit with a valid public ID can opt in', () => {
  assert.equal(validMeasurementId(id), true);
  for (const input of [undefined, '', 'G-123', 'GT-012345ABCD', 'G-012345abcd', id + '&foo', ' ' + id]) {
    assert.equal(validMeasurementId(input), false);
    assert.equal(startAnalytics(input ?? '', () => true, () => assert.fail('loaded')), null);
  }
  assert.equal(allowsEngagement(SITE_ORIGIN, {}), true);
  assert.equal(allowsEngagement(SITE_ORIGIN, { doNotTrack: '1' }), false);
  assert.equal(allowsEngagement(SITE_ORIGIN, { globalPrivacyControl: true }), false);
  assert.equal(allowsEngagement('https://yamalverse.workers.dev', {}), false);
});

test('first visits, explicit declines and existing grants stay distinct across reloads', t => {
  const storage = new Map<string, string>();
  const events: string[] = [];
  const browser = {
    location: { origin: SITE_ORIGIN },
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    },
    dispatchEvent: (event: Event) => events.push(event.type),
  };
  Object.defineProperty(globalThis, 'window', { value: browser, configurable: true });
  t.after(() => { Reflect.deleteProperty(globalThis, 'window'); });
  assert.equal(analyticsPreference(), 'pending');
  storage.set(consentKey, 'bogus');
  assert.equal(analyticsPreference(), 'pending');
  assert.equal(analyticsChoice(), false);
  storage.set(consentKey, 'granted');
  assert.equal(analyticsPreference(), 'granted');
  saveAnalyticsPreference('denied');
  assert.equal(analyticsPreference(), 'denied');
  assert.equal(analyticsChoice(), false);
  assert.equal(storage.get(consentKey), 'denied');
  saveAnalyticsPreference('granted');
  assert.equal(analyticsChoice(), true);
  assert.deepEqual(events, [consentKey, consentKey]);
  browser.location.origin = 'https://preview.example';
  assert.equal(analyticsPreference(), null);
});

test('no tag, queued page views or conversion events before consent, after withdrawal or without storage', t => {
  let saved: string | null = null;
  const browser = {
    location: { origin: SITE_ORIGIN, pathname: '/es/partidos/194' },
    localStorage: { getItem(key: string) { return key === consentKey ? saved : null; } },
  };
  Object.defineProperty(globalThis, 'window', { value: browser, configurable: true });
  t.after(() => { Reflect.deleteProperty(globalThis, 'window'); });
  const firstParty = t.mock.method(globalThis, 'fetch', async () => new Response());
  const calls: unknown[][] = [];
  const stop = t.mock.fn();
  const load = t.mock.fn(() => ({ send: (...args: unknown[]) => { calls.push(args); }, stop }));
  for (saved of [null, 'yes', 'denied']) {
    assert.equal(startAnalytics(id, analyticsChoice, load), null);
    track('share');
  }
  assert.equal(load.mock.callCount(), 0);
  assert.equal(firstParty.mock.callCount(), 3);
  saved = 'granted';
  const session = startAnalytics(id, analyticsChoice, load);
  assert.ok(session);
  assert.equal(load.mock.callCount(), 1);
  assert.deepEqual(calls[0], ['consent', 'default', {
    analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  }]);
  assert.equal(calls.filter(([command]) => command === 'event').length, 0);
  assert.equal((calls.find(([command]) => command === 'config')?.[2] as Record<string, unknown>).send_page_view, false);
  session.view('/es/partidos/194?email=private@example.org#private');
  track('share');
  track('filter');
  session.view('/private/person');
  track('support_click');
  const events = calls.filter(([command]) => command === 'event');
  assert.deepEqual(events.map(([, name]) => name), ['page_view', 'yv_share', 'page_view', 'yv_support_click']);
  assert.deepEqual(events[0][2], {
    send_to: id, section: 'matches', page_title: 'Yamalverse · matches', page_location: SITE_ORIGIN + '/matches',
  });
  assert.doesNotMatch(JSON.stringify(calls), /\/194|private|\/person|@|email/);
  const count = calls.length;
  saved = null;
  track('share');
  session.view('/');
  session.stop();
  saved = 'granted';
  track('share');
  session.view('/');
  assert.equal(stop.mock.callCount(), 1);
  browser.localStorage.getItem = () => { throw new Error('storage disabled'); };
  assert.equal(startAnalytics(id, analyticsChoice, load), null);
  assert.equal(calls.length, count);
  assert.equal(load.mock.callCount(), 1);
});

test('withdrawing disables the tag, removes its document and expires only its host cookies', t => {
  let granted = false;
  const cookies: string[] = [];
  const script: Partial<HTMLScriptElement> = {};
  const mount = t.mock.fn();
  const tagWindow = { document: { URL: SITE_ORIGIN + '/measurement-frame.html', createElement: () => script, head: { append: mount } } };
  const remove = t.mock.fn();
  const frame = { contentWindow: tagWindow, contentDocument: tagWindow.document, remove,
    src: '', referrerPolicy: '', onload: null as null | (() => void) };
  const browser = {
    location: { origin: SITE_ORIGIN },
    localStorage: { getItem: () => granted ? 'granted' : null },
  };
  const page = {
    createElement: () => frame,
    body: { append: t.mock.fn() },
    set cookie(value: string) { cookies.push(value); },
  };
  Object.defineProperty(globalThis, 'window', { value: browser, configurable: true });
  Object.defineProperty(globalThis, 'document', { value: page, configurable: true });
  t.after(() => {
    Reflect.deleteProperty(globalThis, 'window');
    Reflect.deleteProperty(globalThis, 'document');
  });
  assert.equal(startAnalytics(id), null);
  assert.equal(page.body.append.mock.callCount(), 0);
  granted = true;
  const session = startAnalytics(id);
  assert.ok(session);
  session.view('/matches/194');
  assert.equal(frame.src, '/measurement-frame.html');
  assert.equal(frame.referrerPolicy, 'no-referrer');
  assert.equal(mount.mock.callCount(), 0);
  frame.onload?.();
  assert.equal(mount.mock.callCount(), 1);
  const queue = Reflect.get(tagWindow, 'dataLayer') as IArguments[];
  assert.deepEqual(queue.map(args => args[0]), ['consent', 'set', 'js', 'config', 'event']);
  assert.equal(queue.at(-1)?.[2].page_location, SITE_ORIGIN + '/matches');
  assert.equal(script.src, 'https://www.googletagmanager.com/gtag/js?id=' + id);
  assert.equal(script.referrerPolicy, 'no-referrer');
  assert.equal(cookies.length, 0);
  granted = false;
  session.stop();
  assert.equal(Reflect.get(tagWindow, 'ga-disable-' + id), true);
  assert.equal(remove.mock.callCount(), 1);
  assert.deepEqual(cookies, ['_ga', '_ga_012345ABCD'].flatMap(name =>
    ['', '; Domain=www.yamalverse.com', '; Domain=yamalverse.com'].map(domain =>
      name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax' + domain)));

  granted = true;
  const pending = startAnalytics(id);
  const lateLoad = frame.onload;
  granted = false;
  pending?.stop();
  lateLoad?.();
  assert.equal(mount.mock.callCount(), 1);
  granted = true;
  const failed = startAnalytics(id);
  tagWindow.document.URL = 'about:blank';
  frame.onload?.();
  assert.equal(mount.mock.callCount(), 1);
  failed?.stop();
});
