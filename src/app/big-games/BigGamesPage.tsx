import Link from 'next/link';
import type { BigGameQuery } from '../lib/bigGameSocial';
import { localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { topRightCopy } from '../lib/topRightCopy';
import { analysis } from '../lib/reportLinks';
import { pageText } from './pageText';
import { getBigGameEntries } from './report';
import BigGamesView from './BigGamesView';

export type BigGamesPageProps = {
  searchParams: Promise<BigGameQuery>;
};

export default async function BigGamesPage({ searchParams, locale }: BigGamesPageProps & { locale: SiteLanguage }) {
  const text = pageText[locale];
  const links = [
    [analysis.clutch.path, analysis.clutch[locale]], ['/finals', text.finals], ['/knockouts', text.knockouts], ['/competitions', text.competitions],
    locale === 'es' ? ['/opponents', 'Rivales'] : ['/top-right-lamine', topRightCopy[locale].heading],
  ];
  // Render deep links with the request's search params before hydrating the local explorer.
  const [entries, query] = await Promise.all([getBigGameEntries(), searchParams]);
  const shared = process.env.YV_PRERENDER_SHELL === 'true' && query.__yv_shell === '1';

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-5 sm:px-6 sm:pt-8">
      <h1 className="mb-2 text-2xl font-semibold tracking-tight text-white sm:text-4xl">
        {text.title}
      </h1>
      {entries === null ? (
        <p role="alert" className="rounded-xl border border-white/10 bg-slate-950/55 p-5 text-sm text-slate-300">
          {text.error}
        </p>
      ) : <BigGamesView entries={entries} locale={locale} shared={shared} />}
      <nav className="mt-5 flex flex-wrap gap-x-5 text-sm font-medium text-indigo-200" aria-label={text.related}>
        {links.map(([path, label]) => {
          const href = localizedPath(path, locale);
          return <Link key={path} href={href ?? path} className="py-2 hover:underline">
            {label}{!href && ` (${text.english})`} →
          </Link>;
        })}
      </nav>
    </main>
  );
}
