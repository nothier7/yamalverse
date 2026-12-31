'use client';

import { canonicalPath, siteLanguage } from '../lib/siteLanguages';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import Script from 'next/script';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { BEACON_SRC, cloudflareBeacon } from '../lib/cloudflareAnalytics';
import { arrivalAction, isReportFilter, track } from '../lib/engagement';
import { analyticsPreference, consentKey, saveAnalyticsPreference, startAnalytics, validMeasurementId } from '../lib/googleAnalytics';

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
  en: ['Optional Google Analytics cookies help us improve Yamalverse.', 'Opt out', 'Got it', 'Cookie settings'],
  es: ['Las cookies opcionales de Google Analytics nos ayudan a mejorar Yamalverse.', 'Rechazar', 'De acuerdo', 'Configurar cookies'],
  ca: ['Les galetes opcionals de Google Analytics ens ajuden a millorar Yamalverse.', 'Rebutja', 'D’acord', 'Configura les galetes'],
  fr: ['Les cookies facultatifs de Google Analytics nous aident à améliorer Yamalverse.', 'Refuser', 'D’accord', 'Gérer les cookies'],
  pt: ['Cookies opcionais do Google Analytics nos ajudam a melhorar o Yamalverse.', 'Recusar', 'De acordo', 'Configurar cookies'],
};

const action = 'min-h-11 rounded-lg border px-4 font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-200';
const quiet = action + ' border-white/20 text-slate-100 hover:bg-white/10';
const highlighted = action + ' border-teal-200/40 bg-teal-200/15 text-teal-100 hover:bg-teal-200/25';

function AnalyticsPreferences({ id }: { id: string }) {
  const pathname = usePathname();
  const preference = useSyncExternalStore(subscribeChoice, analyticsPreference, () => null);
  const enabled = preference === 'granted';
  const [editing, setEditing] = useState(false);
  const settings = useRef<HTMLButtonElement>(null);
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

  if (preference === null) return null;
  const [description, decline, accept, label] = preferenceCopy[siteLanguage(pathname)];
  const pending = preference === 'pending';
  function choose(value: 'granted' | 'denied') {
    saveAnalyticsPreference(value);
    setEditing(false);
    if (editing) settings.current?.focus({preventScroll:true});
  }

  return <>
    {!pending && <button type="button" ref={settings} aria-expanded={editing}
      className="py-2 hover:text-white hover:underline focus-visible:outline-teal-200"
      onClick={() => setEditing(!editing)}>{label}</button>}
    {(pending || editing) && <section data-cookie-banner aria-label={label}
      onKeyDown={event => {
        if (event.key === 'Escape' && editing) {
          setEditing(false);
          settings.current?.focus({preventScroll:true});
        }
      }}
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto flex max-h-[75dvh] max-w-3xl flex-col gap-3 overflow-y-auto rounded-xl border border-white/15 bg-[#10162f] p-3 text-sm leading-5 text-slate-100 shadow-lg shadow-black/30 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-200 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:pl-5 print:hidden">
      <p>{description}</p>
      <div className="grid shrink-0 grid-cols-2 gap-2">
        <button type="button" className={preference === 'denied' ? highlighted : quiet} aria-pressed={pending ? undefined : !enabled}
          onClick={() => choose('denied')}>{decline}</button>
        <button type="button" className={preference === 'denied' ? quiet : highlighted} aria-pressed={pending ? undefined : enabled}
          onClick={() => choose('granted')}>{accept}</button>
      </div>
    </section>}
  </>;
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
