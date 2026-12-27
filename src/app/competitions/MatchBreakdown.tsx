import Link from 'next/link';
import { localeAlternates, type Locale } from '../lib/locale';
import type { UefaGame, UefaRun } from '../lib/uefaRuns';
import { metricName, metricText } from '../lib/uefaTimeline';

type Report = NonNullable<UefaGame['report']>;

function TouchMap({ thirds, locale }: { thirds: NonNullable<Report['thirds']>; locale: Locale }) {
  const es = locale === 'es';
  const values = [thirds.defensive, thirds.middle, thirds.attacking];
  const total = values.reduce((n, v) => n + v, 0);
  const labels = es ? ['Defensa', 'Medio', 'Ataque'] : ['Defence', 'Middle', 'Attack'];
  return (
    <div>
      <h3 className="mb-2 flex items-baseline justify-between gap-1 text-sm font-semibold">
        {total} {es ? 'toques' : 'touches'}
        <span className="text-xs font-normal text-slate-300">{thirds.box} {es ? 'en el área' : 'in the box'}</span>
      </h3>
      <div className="relative overflow-hidden rounded-md bg-[#0b223b]">
        <svg aria-hidden="true" className="absolute inset-0 h-full w-full" viewBox="0 0 300 110" preserveAspectRatio="none">
          {values.map((value, i) => <rect key={i} x={i * 100} y={0} width={100} height={110} fill="#0d87af" fillOpacity={value / Math.max(1, total)} />)}
          <g fill="none" stroke="#b7eaff" strokeOpacity=".38" strokeWidth="1">
            <rect x="1" y="1" width="298" height="108" rx="5" />
            <path d="M150 1V109 M1 19H36V91H1 M1 38H13V72H1 M299 19H264V91H299 M299 38H287V72H299" />
            <path d="M36 41Q51 55 36 69M264 41Q249 55 264 69" />
            <circle cx="150" cy="55" r="18" />
            <path d="M100 1V109M200 1V109" strokeDasharray="3 5" />
          </g>
        </svg>
        <dl className="relative grid min-h-28 grid-cols-3 items-center text-center">
          {values.map((value, i) => <div key={labels[i]} className="flex flex-col-reverse gap-1 drop-shadow-md">
            <dt className="text-xs font-medium">{labels[i]}</dt>
            <dd className="text-xl font-bold">{value}</dd>
          </div>)}
        </dl>
      </div>
    </div>
  );
}

function Passing({ report, locale }: { report: Report; locale: Locale }) {
  const es = locale === 'es';
  const { passing, lengths } = report;
  const labels = es ? ['Cortos', 'Medios', 'Largos'] : ['Short', 'Medium', 'Long'];
  return (
    <div>
      <h3 className="mb-2 flex items-baseline justify-between gap-2 text-sm font-semibold">
        {es ? 'Pases' : 'Passing'} · {passing.completed}/{passing.attempted}
        <span className="text-xs font-normal text-slate-300">{passing.received} {es ? 'recibidos' : 'received'}</span>
      </h3>
      {lengths ? <dl className="grid min-h-28 items-center gap-2 py-1">
        {[lengths.short, lengths.medium, lengths.long].map(({ completed, attempted }, i) =>
          <div key={labels[i]} className="flex items-center gap-3 text-sm">
            <dt className="w-14 text-slate-200">{labels[i]}</dt>
            <dd className="flex flex-1 items-center gap-2">
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                <span className="block h-full rounded-full bg-sky-300 motion-safe:transition-[width]"
                  style={{ width: (attempted ? completed * 100 / attempted : 0) + '%' }} />
              </span>
              <span className="w-11 text-right font-semibold">{completed}/{attempted}</span>
            </dd>
          </div>)}
      </dl> : <p className="text-sm leading-relaxed text-slate-300">
        {es ? 'No hay un desglose por distancia que coincida con el total de la UEFA.' : 'No distance breakdown reconciles with UEFA’s passing total.'}
      </p>}
    </div>
  );
}

export default function MatchBreakdown({ run, index, locale }: { run: UefaRun; index: number; locale: Locale }) {
  const { report } = run.games[index];
  const es = locale === 'es';
  if (!report) return <p className="mt-3 text-sm text-slate-300">
    {es ? 'Sin informe de la UEFA para este partido.' : 'No verified UEFA report for this match.'}
  </p>;
  const params = new URLSearchParams({ competition: run.tournament === 'euros' ? 'euro' : 'ucl', period: run.label.replace('/', '-') });
  const { attack } = report;
  return (
    <div className="mt-4 border-t border-white/10 pt-4 tabular-nums">
      <div className="grid items-start gap-5 sm:grid-cols-2 sm:gap-10">
        {report.thirds && <TouchMap thirds={report.thirds} locale={locale} />}
        <Passing report={report} locale={locale} />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs leading-6 text-slate-300 sm:text-sm">
        {attack && <span>{es ? 'Tiros a puerta' : 'Shots on target'} <b className="text-white">{attack.onTarget}/{attack.shots}</b></span>}
        {attack?.dribbles && <span>{es ? 'Regates' : 'Dribbles'} <b className="text-white">{attack.dribbles.successful}/{attack.dribbles.attempted}</b></span>}
        {(['speed', 'distance', 'sprints'] as const).map(key => <span key={key}>
          {metricName(key, locale)} <b className="text-white">{metricText(report[key], key, locale, true)}</b>
        </span>)}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs leading-6 sm:text-sm">
        <a className="text-indigo-200 hover:underline" href={report.source}>{es ? 'Datos UEFA' : 'UEFA data'} ↗</a>
        {report.thirds && <Link href={localeAlternates('/pitch-maps', locale).canonical + '?fixture=' + run.games[index].match.id}
          prefetch={false} className="text-indigo-200 hover:underline">
          {es ? 'Mapa de recuperaciones y pérdidas' : 'Recovery & loss map'} →
        </Link>}
        <Link href={localeAlternates('/speed', locale).canonical + '?' + params} className="text-indigo-200 hover:underline">
          {es ? 'Rendimiento físico' : 'Physical stats'} →
        </Link>
      </div>
    </div>
  );
}
