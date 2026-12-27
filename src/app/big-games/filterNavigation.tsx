import Link from 'next/link';
import type { ReactNode, FormEvent } from 'react';
import { bigGameFormHref } from '../lib/bigGameExplorer';
import type { SiteLanguage } from '../lib/siteLanguages';
import { track } from '../lib/engagement';

function navigate(href: string) {
  const { pathname, search, hash } = window.location;
  if (href !== pathname + search + hash) window.history.pushState(null, '', href);
}

export function applyFilters(event: FormEvent<HTMLFormElement>, locale: SiteLanguage, action: 'filter' | 'compare') {
  event.preventDefault();
  track(action);
  navigate(bigGameFormHref(new FormData(event.currentTarget), locale));
}

export function FilterLink({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  return <Link href={href} prefetch={false} className={className} onNavigate={event => {
    event.preventDefault();
    navigate(href);
    if (href.endsWith('#big-game-results')) document.getElementById('big-game-results')?.scrollIntoView();
  }}>{children}</Link>;
}
