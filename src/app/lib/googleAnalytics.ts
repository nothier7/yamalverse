import { allowsEngagement, engagementSurface, onEngagement, type actions } from './engagement.ts';
import { SITE_ORIGIN } from './siteOrigin.ts';
import type { Game } from '../games/daily.ts';

export const consentKey = 'yv:ga4:v1';
const conversions = ['share', 'download', 'copy_link', 'support_click', 'prompt_click',
  'export_png', 'export_video', 'waitlist_accepted'] as const satisfies readonly typeof actions[number][];

export function validMeasurementId(id: string | undefined): id is string {
  return !!id && /^G-[A-Z0-9]{10}$/.test(id);
}

type Decision = 'granted' | 'denied';
let storageBlocked = false;

export function analyticsPreference(): Decision | 'pending' | null {
  if (storageBlocked || !allowsEngagement(window.location.origin, navigator)) return null;
  try {
    const saved = window.localStorage.getItem(consentKey);
    return saved === 'granted' || saved === 'denied' ? saved : 'pending';
  } catch {
    return null;
  }
}

export function analyticsChoice() {
  return analyticsPreference() === 'granted';
}

export function saveAnalyticsPreference(value: Decision) {
  try {
    window.localStorage.setItem(consentKey, value);
  } catch {
    // If writes are blocked, never let an old grant keep this tab measuring.
    storageBlocked = true;
    try { window.localStorage.removeItem(consentKey); } catch { /* Storage is unavailable. */ }
  }
  window.dispatchEvent(new Event(consentKey));
}

// gtag loads but doesn't send hits on about:blank. Use a real, empty HTTPS
// document and queue consent, config and events until that document is ready.
function loadTag(id: string) {
  const frame = document.createElement('iframe');
  frame.hidden = true;
  frame.referrerPolicy = 'no-referrer';
  frame.title = 'Google Analytics';
  const path = '/measurement-frame.html';
  frame.src = path;
  const layer: IArguments[] = [];
  const send: (...args: unknown[]) => void = function () {
    // eslint-disable-next-line prefer-rest-params -- gtag consumes arguments objects, not arrays.
    layer.push(arguments);
  };
  let stopped = false;
  frame.onload = () => {
    frame.onload = null;
    const target = frame.contentWindow;
    const doc = frame.contentDocument;
    if (stopped || analyticsChoice() !== true || !target || doc?.URL !== SITE_ORIGIN + path) return;
    Reflect.set(target, 'dataLayer', layer);
    Reflect.set(target, 'gtag', send);
    const script = doc.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    doc.head.append(script);
  };
  document.body.append(frame);
  return {
    send,
    stop() {
      stopped = true;
      frame.onload = null;
      if (frame.contentDocument && frame.contentWindow) Reflect.set(frame.contentWindow, 'ga-disable-' + id, true);
      frame.remove();
      if (analyticsChoice() === true) return;
      try {
        for (const name of ['_ga', '_ga_' + id.slice(2)]) {
          for (const domain of ['', '; Domain=www.yamalverse.com', '; Domain=yamalverse.com']) {
            document.cookie = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax' + domain;
          }
        }
      } catch {
        // A browser that now blocks storage may also block cookie deletion.
      }
    },
  };
}

export function startAnalytics(id: string, choice = analyticsChoice, load = loadTag) {
  if (!validMeasurementId(id) || choice() !== true) return null;
  const tag = load(id);
  if (!tag) return null;
  const { send } = tag;
  send('consent', 'default', {
    analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  });
  send('set', {
    send_page_view: false, page_location: SITE_ORIGIN + '/', page_referrer: SITE_ORIGIN + '/',
    page_title: 'Yamalverse', ignore_referrer: true,
  });
  send('js', new Date());
  send('config', id, {
    send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
    cookie_domain: 'www.yamalverse.com', cookie_path: '/',
  });
  let active = true;
  function event(name: string, section: ReturnType<typeof engagementSurface> | 'games', game?: Game) {
    if (!active || choice() !== true) return;
    send('event', name, {
      send_to: id, section, page_title: 'Yamalverse · ' + section,
      ...(game ? { game } : {}),
      page_location: SITE_ORIGIN + '/' + (section === 'home' ? '' : section),
    });
  }
  const unsubscribe = onEngagement((action, section, game) => {
    if (game || conversions.some(allowed => allowed === action)) event('yv_' + action, section, game);
  });
  return {
    view(pathname: string) { event('page_view', pathname === '/games' ? 'games' : engagementSurface(pathname)); },
    stop() {
      active = false;
      unsubscribe();
      tag.stop();
    },
  };
}
