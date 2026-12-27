import Explorer from './Explorer';
import { chartVersion } from '../lib/chartCache';
import { readGames, type PitchProps } from './data';
import { labels } from './labels';
import type { SiteLanguage } from '../lib/siteLanguages';

export default async function PitchMaps({ locale, searchParams }: PitchProps & { locale: SiteLanguage }) {
  const [games] = await Promise.all([readGames(), searchParams]);
  const t = labels[locale];
  return <main className="mx-auto w-full max-w-5xl px-4 pt-6 pb-16 text-white tabular-nums sm:px-6 sm:pt-8">
    <h1 className="mb-4 text-2xl font-semibold tracking-tight sm:text-4xl">{t.page}</h1>
    {games?.length ? <Explorer games={games} locale={locale} version={chartVersion(games)} /> : <p>{t.noData}</p>}
    <section className="mt-7 border-t border-white/10 pt-5 text-sm leading-6 text-slate-300">
      <h2 className="mb-1 text-base font-semibold text-white">{t.about}</h2>
      <p>{t.note}</p>
    </section>
  </main>;
}
