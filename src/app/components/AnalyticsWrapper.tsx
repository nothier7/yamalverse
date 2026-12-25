'use client';

import dynamic from 'next/dynamic';
import { useEffect } from 'react';
import { track } from '../lib/engagement';

// Defer analytics loading - loads after hydration (bundle-defer-third-party)
const Analytics = dynamic(
  () => import('@vercel/analytics/next').then((m) => m.Analytics),
  { ssr: false }
);

const SpeedInsights = dynamic(
  () => import('@vercel/speed-insights/next').then((m) => m.SpeedInsights),
  { ssr: false }
);

export default function AnalyticsWrapper() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('utm_source') === 'statcard' && params.get('utm_medium') === 'share') track('arrival');
    function follow(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest('a');
      if (!link) return;
      if (link.origin === window.location.origin && /^\/(matches|es\/partidos)\/\d+$/.test(link.pathname)) track('match_open');
      if (link.href === 'https://buymeacoffee.com/yamalverse') track('support_click');
    }
    document.addEventListener('click', follow, true);
    return () => document.removeEventListener('click', follow, true);
  }, []);
  return <><Analytics /><SpeedInsights /></>;
}
