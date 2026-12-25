import { Gift, Timer } from 'lucide-react';
import Image from 'next/image';
import { getMatchMetrics } from '../lib/matchSummary';
import type { Locale } from '../lib/locale';

const ICONS = {
  goals: <Image src="/goal.svg" alt="" width={14} height={14} className="shrink-0 invert opacity-80" />,
  assists: <Gift aria-hidden="true" className="size-3.5 shrink-0" />,
  minutes: <Timer aria-hidden="true" className="size-3.5 shrink-0" />,
  yellow_cards: <span aria-hidden="true" className="h-2.5 w-1.5 shrink-0 rounded-[1px] bg-amber-300" />,
  red_cards: <span aria-hidden="true" className="h-2.5 w-1.5 shrink-0 rounded-[1px] bg-rose-400" />,
};

const metricEs = {
  goals: ['gol', 'goles'],
  assists: ['asistencia', 'asistencias'],
  minutes: ['minuto jugado', 'minutos jugados'],
  yellow_cards: ['tarjeta amarilla', 'tarjetas amarillas'],
  red_cards: ['tarjeta roja', 'tarjetas rojas'],
};

export default function MatchEvents({ match, showCards = true, className = '', locale = 'en' }: {
  match: Parameters<typeof getMatchMetrics>[0];
  showCards?: boolean;
  className?: string;
  locale?: Locale;
}) {
  const metrics = getMatchMetrics(match, showCards);
  if (!metrics.length) return null;
  return (
    <span className={`inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums text-slate-300 ${className}`}>
      {metrics.map(({ kind, count, label }) => {
        const description = locale === 'es' ? `${count} ${metricEs[kind][count === 1 ? 0 : 1]}` : label;
        return (
          <span key={kind} title={description} className="inline-flex items-center gap-1 whitespace-nowrap">
            {ICONS[kind]}
            <span aria-hidden="true">{count}{kind === 'minutes' ? '′' : ''}</span>
            <span className="sr-only">{description}</span>
          </span>
        );
      })}
    </span>
  );
}
