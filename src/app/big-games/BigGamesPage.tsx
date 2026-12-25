import Link from 'next/link';
import { bigGameQuery, type BigGameQuery } from '../lib/bigGameSocial';
import type { Locale } from '../lib/locale';
import { getBigGameReport } from './report';
import BigGamesView from './BigGamesView';

const links = {
  en: [
    ['/finals', 'Finals'], ['/knockouts', 'Knockout record'],
    ['/competitions', 'All competitions'], ['/top-right-lamine', 'Top Right Lamine'],
  ],
  es: [
    ['/es/finales', 'Finales'], ['/es/eliminatorias', 'Eliminatorias'],
    ['/es/competiciones', 'Competiciones'], ['/es/rivales', 'Rivales'],
  ],
};

export type BigGamesPageProps = {
  searchParams: Promise<BigGameQuery>;
};

export default async function BigGamesPage({ searchParams, locale }: BigGamesPageProps & { locale: Locale }) {
  const es = locale === 'es';
  const query = await searchParams;
  const report = await getBigGameReport(bigGameQuery(query), locale);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-5 sm:px-6 sm:pt-8">
      <h1 className="mb-2 text-2xl font-semibold tracking-tight text-white sm:text-4xl">
        {es ? 'Lamine Yamal en grandes partidos' : 'Lamine Yamal vs big teams'}
      </h1>
      {report === null ? (
        <p role="alert" className="rounded-xl border border-white/10 bg-slate-950/55 p-5 text-sm text-slate-300">
          {es ? 'No se pudieron cargar los partidos. Vuelve a cargar la página.' : 'The match log couldn’t be loaded. Try refreshing the page.'}
        </p>
      ) : <BigGamesView report={report} requestedPage={typeof query.page === 'string' ? query.page : null} locale={locale} />}
      <nav className="mt-5 flex flex-wrap gap-x-5 text-sm font-medium text-indigo-200" aria-label={es ? 'Estadísticas relacionadas' : 'Related records'}>
        {links[locale].map(([href, label]) => <Link key={href} href={href} className="py-2 hover:underline">{label} →</Link>)}
      </nav>
    </main>
  );
}
