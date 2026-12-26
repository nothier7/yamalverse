import type { Metadata } from 'next';
import Link from 'next/link';
import type { ExtraLanguage } from '../lib/extraRoutes';
import { archiveHref } from '../lib/matchArchive';
import { localizedPath } from '../lib/siteLanguages';
import MatchArchive from '../matches/MatchArchive';
import { readView, type MatchIndexProps } from '../matches/readView';
import Breadcrumbs from './Breadcrumbs';
import { gameLabels } from './labels';
import { localizedMetadata } from './metadata';

export async function archiveMetadata(lang: ExtraLanguage, { searchParams }: MatchIndexProps): Promise<Metadata> {
  const t = gameLabels[lang];
  const view = await readView(searchParams, lang);
  const path = view?.canonical ?? '/matches';
  const title = view && path !== '/matches' ? `${t.title} · ${t.page} ${view.archive.page}` : t.title;
  const metadata = localizedMetadata(path, lang, title, t.description);
  if (view) {
    const { page, pageCount } = view.archive;
    metadata.pagination = {
      previous: page > 1 ? archiveHref({ ...view.filters, page: page - 1 }, lang) : undefined,
      next: page < pageCount ? archiveHref({ ...view.filters, page: page + 1 }, lang) : undefined,
    };
  }
  return metadata;
}

export default async function Archive({ lang, searchParams }: MatchIndexProps & { lang: ExtraLanguage }) {
  const view = await readView(searchParams, lang);
  const t = gameLabels[lang];
  const current = view && view.archive.page > 1
    ? { name: t.page + ' ' + view.archive.page, href: archiveHref(view.filters, lang) } : undefined;
  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-16 pt-5 sm:px-6 sm:pt-8">
      <Breadcrumbs lang={lang} current={current} />
      <header className="mb-5 sm:mb-7">
        <h1 className="text-balance text-3xl font-semibold tracking-tight text-white sm:text-4xl">{t.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">{t.description}</p>
        <nav aria-label={t.more} className="mt-2 flex flex-wrap gap-x-5 text-sm font-medium text-indigo-200">
          <Link href={localizedPath('/defense', lang) ?? '/defense'} className="py-2 hover:underline">{t.defense} →</Link>
          <Link href="/methodology#coverage" hrefLang="en" className="py-2 hover:underline">{t.coverage} (EN) →</Link>
        </nav>
      </header>
      {view ? <MatchArchive view={view} locale={lang} /> :
        <p role="alert" className="rounded-xl border border-white/10 bg-slate-950/55 p-5 text-sm text-slate-300">{t.error}</p>}
    </main>
  );
}
