import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { expectedHref } from '../lib/expectedReport';
import { coverageDashboard, coverageHref, groups, type Group } from '../lib/coverageDashboard';
import { languageTag, localizedPath, ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import { teamName } from '../lib/footballNames';
import { getCoverageLog, type DashboardRow } from '../lib/queries/getMatchLog';
import ReportSelection from '../components/ReportSelection';
import { labels } from './labels';

export type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export function coverageMetadata(lang: SiteLanguage): Metadata {
  const t = labels(lang);
  const title = 'Lamine Yamal · ' + t.title;
  const alternates = siteAlternates('/coverage', lang);
  const images = ['/og-image.jpeg'];
  return {
    title, description: t.intro, alternates,
    openGraph: { title, description: t.intro, url: alternates.canonical, type: 'website',
      siteName: 'Yamalverse', locale: ogLocale[lang], alternateLocale: ogAlternates(lang), images },
    twitter: { title, description: t.intro, card: 'summary_large_image', images },
  };
}

const columnOne: Group[] = ['basics', 'creation'];
const columnTwo: Group[] = ['expected', 'defense', 'movement'];

export default async function Dashboard({ lang, searchParams }: Props & { lang: SiteLanguage }) {
  const [rows, query] = await Promise.all([getCoverageLog(), searchParams]);
  const t = labels(lang);
  if (!rows?.length) return <main className="mx-auto max-w-5xl p-5"><h1>{t.title}</h1><p role="alert">{t.empty}</p></main>;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (typeof value === 'string') params.set(key, value);
  const report = coverageDashboard(rows, params);
  const { total, measures, latest } = report;
  const date = new Intl.DateTimeFormat(languageTag[lang], { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const percent = new Intl.NumberFormat(languageTag[lang], { style: 'percent', maximumFractionDigits: 1 });

  function match(row: DashboardRow) {
    const href = localizedPath('/matches/' + row.id, lang);
    return href && <Link href={href} key={row.id} prefetch={false} className="block py-1.5 font-medium text-indigo-200 hover:underline">
      {teamName(row.team, lang)} – {teamName(row.opponent, lang)} · {date.format(new Date(row.date))} →
    </Link>;
  }

  function section(group: Group) {
    return <section key={group} className="min-w-0 rounded-xl border border-white/10 bg-slate-950/55 px-4 pt-4 sm:px-5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2">
        <h2 className="font-semibold text-white">{t[group]}</h2>
        {group === 'expected' && <Link className="text-sm text-indigo-200 hover:underline" href={expectedHref(lang, { ...report.filters, stat: 'xg' })}>xG · xA →</Link>}
      </div>
      {groups[group].map(key => {
        const stat = measures.get(key);
        if (!stat || !total) return null;
        const ratio = stat.count / total;
        return <details key={key} data-coverage={key} data-count={stat.count} className="group border-t border-white/10 text-sm">
          <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto_4rem_1rem] items-center gap-x-1 gap-y-2 py-3 text-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-200 [&::-webkit-details-marker]:hidden">
            <span>{t[key]}</span>
            <span className="text-xs tabular-nums text-slate-300">{stat.count}/{total}</span>
            <strong className="text-right font-medium tabular-nums">{percent.format(ratio)}</strong>
            <ChevronDown aria-hidden="true" className="size-4 text-slate-300 group-open:rotate-180"/>
            <span aria-hidden="true" className="col-span-4 h-1 rounded-full bg-white/10">
              <span className={'block h-full rounded-full ' + (ratio === 1 ? 'bg-teal-300' : 'bg-indigo-300')}
                style={{ width: ratio * 100 + '%' }} />
            </span>
          </summary>
          <div className="pb-3 text-xs leading-5 text-slate-300">
            {stat.latest && <>{t.available}{match(stat.latest)}</>}
            {t.missing}: {total - stat.count}
            {stat.gaps.map(match)}
          </div>
        </details>;
      })}
    </section>;
  }

  return <main className="mx-auto max-w-5xl px-4 pt-6 pb-16 sm:px-6">
    <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">{t.title}</h1>
    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-200">{t.intro}</p>
    <ReportSelection locale={lang} report={report} href={filters => coverageHref(lang, filters)} />
    <section className="mt-5 grid grid-cols-2 gap-4 border-y border-white/15 py-4 sm:grid-cols-[1fr_1fr_2fr] sm:items-center">
      <div><p className="text-xs text-slate-300">{t.total}</p><p data-fixtures={total} className="mt-1 text-2xl font-semibold">{total}</p></div>
      <div><p className="text-xs text-slate-300">{t.full}</p><p className="mt-1 text-2xl font-semibold">{report.complete}<span className="text-base text-slate-300"> / {measures.size}</span></p></div>
      {latest && <div className="col-span-2 text-sm sm:col-span-1"><span className="text-xs text-slate-300">{t.latest}</span>{match(latest)}</div>}
    </section>
    <p className="my-4 text-sm text-slate-300">{t.note}</p>
    <div className="grid gap-4 md:grid-cols-2">
      <div className="min-w-0 space-y-4">{columnOne.map(section)}</div>
      <div className="min-w-0 space-y-4">{columnTwo.map(section)}</div>
    </div>
    <div className="mt-5 space-y-2 text-sm leading-6 text-slate-300">
      <p>{t.sourceNote}</p>
      <p>{t.modelNote}</p>
    </div>
  </main>;
}
