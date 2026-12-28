'use client';

import { canonicalPath } from '../lib/siteLanguages';
import dynamic from 'next/dynamic';
import Script from 'next/script';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { BEACON_SRC, cloudflareBeacon } from '../lib/cloudflareAnalytics';
import { arrivalAction, isReportFilter, track } from '../lib/engagement';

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
  if (process.env.NEXT_PUBLIC_HOSTING_PLATFORM === 'cloudflare') {
    return <CloudflareAnalytics />;
  }
  return <><Analytics /><SpeedInsights /></>;
}
