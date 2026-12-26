import { Gift, Timer } from 'lucide-react';
import Image from 'next/image';
import { getMatchMetrics } from '../lib/matchSummary';
import type { SiteLanguage } from '../lib/siteLanguages';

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

const translated = {
  es: metricEs,
  fr: {
    goals: ['but', 'buts'], assists: ['passe décisive', 'passes décisives'], minutes: ['minute jouée', 'minutes jouées'],
    yellow_cards: ['carton jaune', 'cartons jaunes'], red_cards: ['carton rouge', 'cartons rouges'],
  },
  pt: {
    goals: ['gol', 'gols'], assists: ['assistência', 'assistências'], minutes: ['minuto jogado', 'minutos jogados'],
    yellow_cards: ['cartão amarelo', 'cartões amarelos'], red_cards: ['cartão vermelho', 'cartões vermelhos'],
  },
  ca: {
    goals: ['gol', 'gols'], assists: ['assistència', 'assistències'], minutes: ['minut jugat', 'minuts jugats'],
    yellow_cards: ['targeta groga', 'targetes grogues'], red_cards: ['targeta vermella', 'targetes vermelles'],
  },
};

export default function MatchEvents({ match, showCards = true, className = '', locale = 'en' }: {
  match: Parameters<typeof getMatchMetrics>[0];
  showCards?: boolean;
  className?: string;
  locale?: SiteLanguage;
}) {
  const metrics = getMatchMetrics(match, showCards);
  if (!metrics.length) return null;
  return (
    <span className={`inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums text-slate-300 ${className}`}>
      {metrics.map(({ kind, count, label }) => {
        const description = locale === 'en' ? label : `${count} ${translated[locale][kind][count === 1 ? 0 : 1]}`;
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
