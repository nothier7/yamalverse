import Link from 'next/link';
import type { ExtraLanguage } from '../lib/extraRoutes';
import { languageTag, localizedPath } from '../lib/siteLanguages';
import { SITE_ORIGIN } from '../lib/siteOrigin';
import { gameLabels } from './labels';

type Props = { lang: ExtraLanguage; current?: { name: string; href: string } };

export default function Breadcrumbs({ lang, current }: Props) {
  const t = gameLabels[lang];
  const items = [
    { name: t.home, href: localizedPath('/', lang) ?? '/' },
    { name: t.archive, href: localizedPath('/matches', lang) ?? '/matches' },
    ...(current ? [current] : []),
  ];
  const schema = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList', inLanguage: languageTag[lang],
    itemListElement: items.map(({ name, href }, index) => ({
      '@type': 'ListItem', position: index + 1, name, item: SITE_ORIGIN + href,
    })),
  };
  return (
    <nav aria-label={t.trail} className="mb-3 flex flex-wrap items-center gap-x-2 text-sm text-slate-300">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      {items.map(({ href, name }, index) => index === items.length - 1
        ? <span key={href} aria-current="page">{name}</span>
        : <span key={href}><Link className="inline-block py-2 text-indigo-200 hover:underline" href={href}>{name}</Link>
          <span className="ml-2 text-slate-500" aria-hidden="true">/</span></span>)}
    </nav>
  );
}
