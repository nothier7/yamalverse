'use client';

import { canonicalPath, siteLanguage } from '../lib/siteLanguages';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import Script from 'next/script';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { BEACON_SRC, cloudflareBeacon } from '../lib/cloudflareAnalytics';
import { arrivalAction, isReportFilter, track } from '../lib/engagement';
import { analyticsChoice, consentKey, startAnalytics, validMeasurementId } from '../lib/googleAnalytics';

// Defer analytics loading - loads after hydration (bundle-defer-third-party)
const Analytics = dynamic(
  () => import('@vercel/analytics/next').then((m) => m.Analytics),
  { ssr: false }
);

const SpeedInsights = dynamic(
  () => import('@vercel/speed-insights/next').then((m) => m.SpeedInsights),
  { ssr: false }
);

// Inspect the complete document first: the edge can append a beacon after the app.
function onDocumentReady(notify: () => void) {
  document.addEventListener('DOMContentLoaded', notify);
  return () => document.removeEventListener('DOMContentLoaded', notify);
}

function CloudflareAnalytics() {
  const beacon = useSyncExternalStore(onDocumentReady, () =>
    document.readyState === 'loading' ? null : cloudflareBeacon({
      origin: window.location.origin,
      token: process.env.NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN,
      scripts: document.scripts,
    }), () => null);
  return beacon ? <Script src={BEACON_SRC} strategy="afterInteractive" data-cf-beacon={beacon} /> : null;
}

function subscribeChoice(notify: () => void) {
  window.addEventListener('storage', notify);
  window.addEventListener(consentKey, notify);
  return () => {
    window.removeEventListener('storage', notify);
    window.removeEventListener(consentKey, notify);
  };
}

const preferenceCopy = {
  en: ['Optional Google Analytics cookies measure visits, shares, downloads, sign-ups and support clicks.', 'Allow cookies', 'Turn off and clear cookies'],
  es: ['Las cookies opcionales de Google Analytics miden visitas, contenido compartido, descargas, registros y clics de apoyo.', 'Permitir cookies', 'Desactivar y borrar cookies'],
  ca: ['Les galetes opcionals de Google Analytics mesuren visites, contingut compartit, baixades, registres i clics de suport.', 'Permet les galetes', 'Desactiva i esborra les galetes'],
  fr: ['Les cookies facultatifs de Google Analytics mesurent les visites, partages, téléchargements, inscriptions et clics de soutien.', 'Accepter les cookies', 'Désactiver et effacer les cookies'],
  pt: ['Os cookies opcionais do Google Analytics medem visitas, compartilhamentos, downloads, inscrições e cliques de apoio.', 'Permitir cookies', 'Desativar e apagar cookies'],
};

function AnalyticsPreferences({ id }: { id: string }) {
  const pathname = usePathname();
  const enabled = useSyncExternalStore(subscribeChoice, analyticsChoice, () => null);
  const analytics = useRef<ReturnType<typeof startAnalytics>>(null);
  useEffect(() => {
    if (!enabled) return;
    analytics.current = startAnalytics(id);
    return () => {
      analytics.current?.stop();
      analytics.current = null;
    };
  }, [enabled, id]);
  useEffect(() => {
    analytics.current?.view(pathname);
  }, [enabled, pathname]);

  if (enabled === null) return null;
  const [description, allow, withdraw] = preferenceCopy[siteLanguage(pathname)];
  function toggle() {
    try {
      if (enabled) window.localStorage.removeItem(consentKey);
      else window.localStorage.setItem(consentKey, 'granted');
    } catch {
      // Storage may have been disabled since the last read. Fail closed.
      analytics.current?.stop();
      analytics.current = null;
    }
    window.dispatchEvent(new Event(consentKey));
  }
  return (
    <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 px-4 py-2 text-sm text-slate-300 sm:px-6">
      <span>{description}</span>
      <button type="button" onClick={toggle}
        className="min-h-11 cursor-pointer rounded-sm font-medium text-amber-200 underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4">
        {enabled ? withdraw : allow}
      </button>
    </div>
  );
}

export default function AnalyticsWrapper() {
  const arrived = useRef(false);
  useEffect(() => {
    const arrival = arrivalAction(new URL(window.location.href));
    if (arrival && !arrived.current) {
      arrived.current = true;
      track(arrival);
    }
    function follow(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest('a');
      if (!link?.href) return;
      if (link.hasAttribute('data-featured-comparison')) track('featured_open');
      if (link.hasAttribute('data-milestone-story')) track('story_open');
      if (link.closest('main') && isReportFilter(new URL(window.location.href), new URL(link.href))) track('filter');
      if (link.origin === window.location.origin && /^\/matches\/\d+$/.test(canonicalPath(link.pathname))) track('match_open');
      if (link.href === 'https://buymeacoffee.com/yamalverse' && !link.hasAttribute('data-donation-prompt')) track('support_click');
    }
    document.addEventListener('click', follow, true);
    return () => document.removeEventListener('click', follow, true);
  }, []);
  const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  return <>
    {process.env.NEXT_PUBLIC_HOSTING_PLATFORM === 'cloudflare'
      ? <CloudflareAnalytics /> : <><Analytics /><SpeedInsights /></>}
    {validMeasurementId(id) && <AnalyticsPreferences id={id} />}
  </>;
}
