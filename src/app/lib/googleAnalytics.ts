import { allowsEngagement, engagementSurface, onEngagement, type actions } from './engagement.ts';
import { SITE_ORIGIN } from './siteOrigin.ts';

export const consentKey = 'yv:ga4:v1';
const conversions = ['share', 'download', 'copy_link', 'support_click', 'prompt_click',
  'export_png', 'export_video', 'waitlist_accepted'] as const satisfies readonly typeof actions[number][];

export function validMeasurementId(id: string | undefined): id is string {
  return !!id && /^G-[A-Z0-9]{10}$/.test(id);
}

export function analyticsChoice() {
  if (!allowsEngagement(window.location.origin, navigator)) return null;
  try {
    return window.localStorage.getItem(consentKey) === 'granted';
  } catch {
    return null;
  }
}

// Keep the tag in a blank document, not the document with routes, forms and
// links. Removing it on withdrawal also removes its listeners and timers.
function loadTag(id: string) {
  const frame = document.createElement('iframe');
  frame.hidden = true;
  frame.referrerPolicy = 'no-referrer';
  frame.title = 'Google Analytics';
  document.body.append(frame);
  const target = frame.contentWindow;
  if (!target) {
    frame.remove();
    return null;
  }
  const layer: IArguments[] = [];
  Reflect.set(target, 'dataLayer', layer);
  const send: (...args: unknown[]) => void = function () {
    // eslint-disable-next-line prefer-rest-params -- gtag consumes arguments objects, not arrays.
    layer.push(arguments);
  };
  Reflect.set(target, 'gtag', send);
  const script = target.document.createElement('script');
  script.async = true;
  script.referrerPolicy = 'no-referrer';
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  target.document.head.append(script);
  return {
    send,
    stop() {
      Reflect.set(target, 'ga-disable-' + id, true);
      frame.remove();
      if (analyticsChoice() === true) return;
      try {
        for (const name of ['_ga', '_ga_' + id.slice(2)]) {
          document.cookie = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax';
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
    cookie_domain: 'none', cookie_path: '/',
  });
  let active = true;
  function event(name: string, section: ReturnType<typeof engagementSurface>) {
    if (!active || choice() !== true) return;
    send('event', name, {
      send_to: id, section, page_title: 'Yamalverse · ' + section,
      page_location: SITE_ORIGIN + '/' + (section === 'home' ? '' : section),
    });
  }
  const unsubscribe = onEngagement((action, section) => {
    if (conversions.some(allowed => allowed === action)) event('yv_' + action, section);
  });
  return {
    view(pathname: string) { event('page_view', engagementSurface(pathname)); },
    stop() {
      active = false;
      unsubscribe();
      tag.stop();
    },
  };
}
