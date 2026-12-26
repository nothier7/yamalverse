import Link from 'next/link';
import TeamCrest from '../components/TeamCrest';
import { shareUrl } from '../lib/engagement';
import { dateEs, type Locale } from '../lib/locale';
import { formatMatchDate } from '../lib/matchSummary';
import { passingHref, passingImage, passingParams, type PassingReport } from '../lib/passing';
import PlayActions from '../playmaking/PlayActions';
import { chart, labels, rate } from './labels';

export default function Balance({ report, locale }: { report: PassingReport; locale: Locale }) {
  const es = locale === 'es';
  const t = labels[locale];
  const { filters, samples, games, covered, total } = report;
  const { title, bars, scale, byMatch } = chart(report, locale);
  const url = shareUrl(es ? '/es/pases' : '/passing', passingParams(filters));
  const fmt = (value: number) => byMatch ? value : rate(value, locale);
  return (
    <section className="my-5 rounded-xl border border-white/10 bg-slate-950/50 p-3 sm:p-5" aria-labelledby="balance">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold" id="balance">{title}</h2>
        <PlayActions key={url} url={url} image={passingImage(locale, filters)} filename="lamine-yamal-passing.png" locale={locale} />
      </div>
      <nav className="mt-3 grid grid-cols-2 gap-1.5 sm:flex" aria-label={es ? 'Fuente de progresión' : 'Progression source'}>
        {(['pitchapi', 'archive'] as const).map(source => (
          <Link key={source} prefetch={false} scroll={false} aria-current={report.source === source ? 'true' : undefined}
            href={passingHref(locale, { ...filters, source })}
            className="rounded-md border border-white/10 px-1 py-2.5 text-center text-xs sm:px-3 sm:text-sm font-medium text-slate-200 hover:bg-white/10 aria-current:border-indigo-300 aria-current:bg-indigo-400/15 aria-current:text-white">
            {t[source]} <span className="block text-xs text-slate-300 sm:ml-1 sm:inline">{samples[source]}/{games}</span>
          </Link>
        ))}
      </nav>
      {bars.length ? <>
        <div className="mt-5 grid grid-cols-2 gap-3 text-sm font-semibold">
          <span className="text-teal-200">{t.passes}</span>
          <span className="text-right text-indigo-200">{t.carries}</span>
        </div>
        <div className="mt-1 divide-y divide-white/5">
          {bars.map(({ label, game, period, passes, carries, detail }) => {
            const team = game ? game.opponent : period.scope === 'Club' ? 'Barcelona' : 'Spain';
            const href = game ? (es ? '/es/partidos/' : '/matches/') + game.id
              : passingHref(locale, { ...filters, scope: period.scope, period: period.id });
            return (
              <Link key={href} href={href} prefetch={false} scroll={game ? undefined : false}
                className="grid min-h-14 grid-cols-[1fr_6.75rem_1fr] items-center gap-2 rounded-md text-xs font-semibold hover:bg-white/5 sm:grid-cols-[1fr_12rem_1fr] sm:gap-4 sm:text-sm">
                <span className="flex items-center gap-1 text-teal-200 sm:gap-3">
                  <span className="min-w-7">{fmt(passes)}</span>
                  <span className="flex flex-1 justify-end"><span className="h-2.5 rounded-l bg-teal-300" style={{ width: 100 * passes / scale + '%' }} /></span>
                </span>
                <span className="flex min-w-0 flex-col items-center py-2">
                  <span className="flex max-w-full items-center gap-1.5">
                    {team && <TeamCrest team={team} size={17} />}
                    <span className="truncate">{label}</span>
                  </span>
                  <span className="text-xs font-normal text-slate-300">{game
                    ? es ? dateEs(detail, 'short') + ' ' + detail.slice(0, 4) : formatMatchDate(detail, 'full')
                    : detail + ' ' + t.games}</span>
                </span>
                <span className="flex items-center gap-1 text-indigo-200 sm:gap-3">
                  <span className="flex flex-1"><span className="h-2.5 rounded-r bg-indigo-300" style={{ width: 100 * carries / scale + '%' }} /></span>
                  <span className="min-w-7 text-right">{fmt(carries)}</span>
                </span>
              </Link>
            );
          })}
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-300">
          {covered}/{games} {t.games} · {total.minutes.toLocaleString(locale)} min. {byMatch
            ? es ? 'Totales por partido. Elige un rival para ver la ficha.' : 'Match totals. Select an opponent to open the match.'
            : es ? 'Solo partidos con ambos datos. Elige un período para ver los partidos.' : 'Only games with both counts. Select a period to see individual games.'}
        </p>
      </> : <p className="mt-5 text-sm text-slate-300">{es ? 'No hay partidos con ambos datos para esta fuente y selección.' : 'No games have both counts for this source and selection.'}</p>}
    </section>
  );
}
