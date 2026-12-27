import { versionedChart } from '../../lib/chartCache';
import Link from 'next/link';
import type { HeadToHead } from '../../lib/headToHead';
import { dateEs, type Locale } from '../../lib/locale';
import { formatMatchDate } from '../../lib/matchSummary';
import { opponentPreview, opponentTimeline } from '../../lib/opponentTimeline';

const captions = {
  en: { title: 'Goals and assists by match', goal: 'Goal', assist: 'Assist', lead: 'Took the lead', level: 'Drew level', png: 'Save PNG' },
  es: { title: 'Goles y asistencias por partido', goal: 'Gol', assist: 'Asistencia', lead: 'Se adelantó', level: 'Empató', png: 'Guardar PNG' },
};

export default function RivalryTimeline({ report, slug, locale }: {
  report: HeadToHead; slug: string; locale: Locale;
}) {
  const t = captions[locale];
  const meetings = opponentTimeline(report.matches);
  const peak = Math.max(1, ...meetings.map(m => m.total ?? 0));
  const href = (id: number) => (locale === 'es' ? '/es/partidos/' : '/matches/') + id;
  const date = (value: string) => locale === 'es' ? dateEs(value, 'full') : formatMatchDate(value, 'full');
  const moments = meetings.flatMap(m => m.events ?? []).filter(e => e.impact === 'level' || e.impact === 'equalizer');

  return <section className="mb-6 min-w-0 border-y border-white/15 py-4 tabular-nums" aria-labelledby="meeting-chart">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id="meeting-chart" className="text-lg font-semibold">{t.title}</h2>
      <a className="inline-flex min-h-10 items-center text-sm font-medium text-sky-200 hover:underline"
        href={versionedChart(opponentPreview(slug, locale, true), meetings)} rel="nofollow" download={'lamine-yamal-vs-' + slug + '.png'}>{t.png} ↓</a>
    </div>
    <div className="mb-2 flex gap-4 text-xs sm:text-sm">
      <span className="text-[#ffce7a]">● {t.goal}</span>
      <span className="text-sky-300">● {t.assist}</span>
    </div>
    <ol className="flex gap-1 overflow-x-auto pb-1">
      {meetings.map(m => <li key={m.id} className="min-w-14 flex-1">
        <Link href={href(m.id)} prefetch={false}
          aria-label={[date(m.date), m.score, t.goal + ': ' + (m.goals ?? '–'), t.assist + ': ' + (m.assists ?? '–')].join(' · ')}
          className="block rounded-md text-center transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-200 motion-reduce:transition-none">
          <div className="flex h-28 flex-col items-center justify-end border-b border-slate-500">
            <span className="pb-1 font-semibold">{m.total ?? '–'}</span>
            {m.total !== null && <>
              <span className="w-3/5 max-w-12 bg-sky-300" style={{ height: (m.assists ?? 0) * 80 / peak }} />
              <span className="w-3/5 max-w-12 bg-[#ffce7a]" style={{ height: (m.goals ?? 0) * 80 / peak }} />
            </>}
          </div>
          <span className="mt-2 block text-sm font-medium">{m.score ?? '–'}</span>
          <time dateTime={m.date} className="block py-1 text-xs text-slate-300">{m.date.slice(5, 7)}/{m.date.slice(2, 4)}</time>
        </Link>
      </li>)}
    </ol>
    {!!moments.length && <ul className="mt-3 divide-y divide-white/10 text-sm">
      {moments.map(e => <li key={e.id}>
        <Link href={href(e.match)} prefetch={false}
          className="grid min-h-11 grid-cols-[1fr_auto] items-baseline gap-x-3 py-2 hover:text-sky-200 sm:grid-cols-[1fr_1fr_1fr_auto]">
          <time dateTime={e.date} className="text-slate-300">{date(e.date)}</time>
          <span className={e.kind === 'goal' ? 'text-[#ffce7a]' : 'text-sky-300'}>{e.clock} · {t[e.kind]}</span>
          <span>{e.impact === 'level' ? t.lead : t.level}</span>
          <span className="text-right font-semibold">{e.before} → {e.after}</span>
        </Link>
      </li>)}
    </ul>}
  </section>;
}
