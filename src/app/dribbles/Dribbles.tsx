import Link from 'next/link';
import { connection } from 'next/server';
import { getMatchLog } from '../lib/queries/getMatchLog';
import { localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { copy } from './copy';
import DribbleExplorer from './DribbleExplorer';

export default async function Dribbles({ locale }: { locale: SiteLanguage }) {
  await connection();
  const matches = await getMatchLog();
  const t = copy[locale];
  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-7 sm:px-6 sm:pt-11">
      <header className="mb-5 sm:mb-7">
        <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">{t.heading}</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
          {t.intro}{' '}
          <Link href={localizedPath('/fouls-drawn', locale) ?? '/fouls-drawn'} className="font-medium text-indigo-200 hover:underline">
            {t.compare} →
          </Link>
        </p>
      </header>
      {matches === null ? (
        <p role="alert" className="rounded-xl border border-white/10 bg-slate-950/55 p-5 text-sm text-slate-300">
          {t.error}
        </p>
      ) : (
        <DribbleExplorer locale={locale} text={t.explorer} matches={matches.map(({
          id, date, team, type, opponent, competition, season, year, result_score, minutes,
          take_ons_successful, take_ons_attempted,
        }) => ({
          id, date, team, type, opponent, competition, season, year, result_score, minutes,
          take_ons_successful, take_ons_attempted,
        }))} />
      )}
      <Link href={localizedPath('/coverage', locale) ?? '/coverage'}
        className="mt-5 inline-block py-2 text-sm font-medium text-indigo-200 hover:underline">
        {t.coverage} →
      </Link>
    </main>
  );
}
