import { ArrowDownRight } from 'lucide-react';
import { awardTotals } from './honourGroups';
import type { buildHonoursTimeline } from './honoursTimeline';

type Timeline = ReturnType<typeof buildHonoursTimeline>;

function GoldenBall() {
  return (
    <svg viewBox="0 0 110 128" aria-hidden="true" className="w-20 shrink-0 drop-shadow-lg sm:w-24">
      <defs>
        <radialGradient id="ball-gold" cx=".32" cy=".22" r=".82">
          <stop stopColor="#fffce6" /><stop offset=".33" stopColor="#ffdd80" />
          <stop offset=".64" stopColor="#d38926" /><stop offset=".88" stopColor="#925113" />
          <stop offset="1" stopColor="#ffdc87" />
        </radialGradient>
        <linearGradient id="ball-base">
          <stop stopColor="#995715" /><stop offset=".2" stopColor="#fff0af" />
          <stop offset=".56" stopColor="#d78c2e" /><stop offset="1" stopColor="#ffe2a3" />
        </linearGradient>
      </defs>
      <path fill="url(#ball-base)" d="M23 76Q55 99 87 76L71 99H39Z M28 101H82L87 121H23Z" />
      <path fill="#182039" d="M33 104H77L80 117H30Z" />
      <path stroke="#ffe9b1" strokeWidth="2" d="M45 111H65M22 122H88" />
      <circle cx="55" cy="48" r="41" fill="url(#ball-gold)" stroke="#ffdc85" />
      <g stroke="#834913" strokeWidth="1" strokeLinejoin="round">
        <path fill="#814213" fillOpacity=".5" d="M34 40 51 29 66 42 59 61 39 60Z M15 42 26 55 26 71 20 69Q13 56 15 42 M47 8 60 16 76 16 72 11Q60 5 47 8 M88 26 78 32 80 50 95 55Q98 40 88 26 M54 88 50 77 68 71 80 80Q68 90 54 88" />
        <path fill="none" d="M34 40 22 32 15 42M22 32 29 17 47 8M51 29 60 16M76 16 78 32 66 42M80 50 68 71 59 61M39 60 26 55M26 71 50 77M80 80 91 68 95 55" />
      </g>
      <path fill="#fffad7" d="M30 12 33 23 43 26 33 29 30 40 27 29 16 26 27 23Z M92 5 93 11 99 12 93 13 92 19 91 13 85 12 91 11Z" />
    </svg>
  );
}

export default function AwardSummary({ timeline, es, year, selectYear }: {
  timeline: Timeline; es: boolean; year: number | null; selectYear: (year: number | null) => void;
}) {
  const years = timeline.map(({ year, entries }) => ({
    year, ...awardTotals(entries),
  })).filter(item => item.wins);
  const peak = Math.max(...years.map(item => item.wins));
  const totals = awardTotals(timeline.flatMap(group => group.entries));
  return (
    <section aria-labelledby="individual-awards" className="mb-7 grid gap-4 border-y border-amber-200/25 py-5 md:grid-cols-[1.15fr_1fr] md:gap-10">
      <div className="flex items-center gap-4">
        <GoldenBall />
        <div>
          <h2 id="individual-awards" className="scroll-mt-24 text-lg font-semibold leading-tight text-white sm:text-xl">
            <span className="block text-4xl font-bold tracking-tight text-amber-100">{totals.wins}</span>
            {es ? 'Premios individuales' : 'Individual awards'}
          </h2>
          <p className="mt-1 text-sm text-slate-200">
            {es ? `${totals.player} al jugador y ${totals.goal} al mejor gol.` : `${totals.player} player awards and ${totals.goal} goal awards.`}
          </p>
        </div>
      </div>
      <div role="group" aria-label={es ? 'Filtrar premios por año' : 'Filter individual awards by year'}>
        {years.map(item => (
          <button key={item.year} type="button" aria-pressed={year === item.year}
            aria-label={es
              ? `${item.year}: ${item.wins} ${item.wins === 1 ? 'premio individual' : 'premios individuales'}`
              : `${item.year}: ${item.wins} individual award${item.wins === 1 ? '' : 's'}`}
            onClick={() => selectYear(year === item.year ? null : item.year)}
            className="group flex min-h-10 w-full cursor-pointer items-center gap-3 rounded-md px-2 text-sm font-medium text-slate-200 tabular-nums transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-amber-200 aria-pressed:bg-amber-200/10 aria-pressed:text-amber-100">
            {item.year}
            <span className="flex h-2 flex-1 overflow-hidden rounded-sm bg-slate-800">
              <span style={{ width: item.wins / peak * 100 + '%' }} className="rounded-sm bg-amber-200/85 transition-colors group-hover:bg-amber-100 group-aria-pressed:bg-amber-300" />
            </span>
            <strong className="w-5 text-right text-white">{item.wins}</strong>
            <ArrowDownRight aria-hidden="true" className="size-4 text-amber-100 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
          </button>
        ))}
      </div>
      <p className="text-xs leading-relaxed text-slate-300 md:col-span-2">
        {es
          ? `Cada premio cuenta una vez. Los de temporada se agrupan por el año en que terminó. Las ${totals.selection} inclusiones en equipos ideales van aparte. Se excluyen listas de prensa, nominaciones y premios mensuales o por partido.`
          : `Each win counts once. Season awards go under the year the season ended. We list ${totals.selection} team selections separately and exclude editorial rankings, nominations, monthly and match awards.`}
      </p>
    </section>
  );
}
