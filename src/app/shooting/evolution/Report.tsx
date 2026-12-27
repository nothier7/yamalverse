import { versionedChart } from '../../lib/chartCache';
import Link from 'next/link';
import { localizedPath, languageTag, type SiteLanguage } from '../../lib/siteLanguages';
import { evolutionHref, evolutionImage, evolutionParams, evolutionPath, selection, type Evolution, type Period } from '../../lib/shotEvolution';
import { teamName } from '../../lib/footballNames';
import { gameDate, gameHref } from '../../localizedGames/matchText';
import { shareUrl } from '../../lib/engagement';
import { analysis } from '../../lib/reportLinks';
import PlayActions from '../../playmaking/PlayActions';
import { names } from '../../shot-map/labels';
import { labels } from '../labels';
import Filter from '../Filter';
import { readReport, type Props } from './data';
import { copy, distance, metrics, scope } from './labels';
import { pitch } from './Pitch';

const link = 'text-sm font-medium text-sky-200 hover:underline';

function Matches({ p, locale }: { p: Period; locale: SiteLanguage }) {
  const t = copy(locale);
  return <details className="min-w-0 border-t border-white/15">
    <summary className="cursor-pointer py-4 font-medium">{p.key} · {p.games.length} {labels[locale].games}</summary>
    {p.games.toReversed().map(({ game, shots }) =>
      <Link key={game.id} className="flex min-h-12 items-center justify-between gap-2 border-t border-white/10 py-2 text-sm hover:bg-white/5"
        prefetch={false} href={gameHref(game.id, locale)}>
        <span className="text-sky-200">{teamName(game.opponent ?? '', locale)}
          <span className="block text-xs text-slate-300">{gameDate(game.date, locale, true)}</span>
        </span>
        <span className="text-right">{shots === null ? names[locale].missing : shots ? labels[locale].shots + ': ' + shots : t.zero}</span>
      </Link>)}
  </details>;
}

function Compare({ report, locale }: { report: Evolution; locale: SiteLanguage }) {
  const { from, to, options } = report;
  const t = copy(locale), l = labels[locale], n = names[locale];
  const selected = selection(report);
  const path = localizedPath(evolutionPath, locale) ?? evolutionPath;
  const url = shareUrl(path, evolutionParams(selected));
  const sides = ['from', 'to'] as const;
  const columns = 'grid grid-cols-[1.6fr_1fr_1fr_1fr] items-center gap-1 text-right text-xs sm:text-base';
  return <>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <nav className="flex flex-wrap gap-1" aria-label={l.all}>
        {(['all', 'Club', 'International'] as const).map(team =>
          <Link key={team} href={path + (team === 'all' ? '' : '?team=' + team.toLowerCase())}
            prefetch={false} scroll={false} aria-current={report.scope === team ? 'true' : undefined}
            className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium hover:bg-white/10 aria-current:bg-sky-200 aria-current:text-[#0b1330]">{l[team]}</Link>)}
      </nav>
      {!!from.covered && !!to.covered && <PlayActions key={url} url={url} locale={locale}
        image={versionedChart(evolutionImage(locale, report, true), report)} filename={'lamine-yamal-' + from.key + '-' + to.key + '.png'} />}
    </div>
    <section className="mt-3 rounded-2xl border border-white/10 bg-[#0b1330] p-3 sm:p-6">
      <h2 className="mb-4 text-sm font-medium text-slate-200 sm:text-base">{scope(report, locale)}</h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-6">
        {sides.map(side => {
          const p = report[side];
          const other = side === 'from' ? 'to' : 'from';
          return <div key={side} className="min-w-0">
            <Filter label={t[side]} value={evolutionHref(locale, selected)}
              choices={options.map(key => ({
                name: key, href: evolutionHref(locale, { ...selected, [side]: key,
                  [other]: key === selected[other] ? selected[side] : selected[other] }),
              }))} />
            <div className="mt-3 text-center">
              <p className="text-xs text-slate-300 sm:text-sm">{t.distance}</p>
              <strong className="text-2xl tracking-tight sm:text-4xl">{distance(p, locale)}</strong>
            </div>
            {p.attempts ? pitch(p) : <p role="status" className="grid aspect-[720/570] place-items-center text-center text-sm">{p.covered ? t.zero : n.missing}</p>}
            <p className="text-center text-xs text-slate-300 sm:text-sm">{n.coverage}: {p.covered}/{p.games.length}</p>
          </div>;
        })}
      </div>
      <div className="my-4 flex flex-wrap items-center justify-center gap-4 text-sm">
        <span className="text-[#ffce7a]">● {l.goals}</span><span className="text-[#81dafa]">● {t.other}</span>
      </div>
      <div className={columns + ' pb-2 text-slate-300'}><span/><span>{from.key}</span><span>{to.key}</span><span>{t.change}</span></div>
      {metrics(report, locale).map(m => <div key={m.label} className={columns + ' min-h-11 border-t border-white/10 py-2'}>
        <span className="text-left [overflow-wrap:anywhere]">{m.label}</span>
        <span>{m.left}</span><span>{m.right}</span><strong className="text-sky-200" title={m.rate ? t.pp : undefined}>{m.delta}</strong>
      </div>)}
      <p className="mt-4 text-sm leading-relaxed text-slate-300">FotMob · {t.note} <span>pp = {t.pp}.</span></p>
    </section>
    <div className="mt-5 grid items-start gap-3 sm:grid-cols-2 sm:gap-6">
      <Matches p={from} locale={locale} /><Matches p={to} locale={locale} />
    </div>
  </>;
}

export default async function Report({ locale, searchParams }: Props & { locale: SiteLanguage }) {
  const report = await readReport(searchParams);
  return <main lang={languageTag[locale]} className="mx-auto w-full max-w-5xl px-4 pt-6 pb-16 text-white tabular-nums sm:px-6 sm:pt-8">
    <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">Lamine Yamal · {copy(locale).title}</h1>
    {report ? <Compare report={report} locale={locale} /> : <p role="alert">{names[locale].missing}</p>}
    <nav className="mt-7 flex flex-wrap gap-5">
      <Link className={link} href={localizedPath('/shooting/shot-map', locale) ?? '/shooting/shot-map'}>{names[locale].pitch} →</Link>
      <Link className={link} href={localizedPath('/finishing', locale) ?? '/finishing'}>{analysis.finishing[locale]} →</Link>
    </nav>
  </main>;
}
