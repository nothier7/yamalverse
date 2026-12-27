import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { rankingSnapshots } from '../big-games/rankingSnapshots';
import { classifyBigGames, getBigGameSelection } from '../lib/bigGames';
import { buildChart, chartArchive, readChart, type ChartData } from '../lib/chartBuilder';
import { chartColors } from '../lib/chartColors';
import { teamName } from '../lib/footballNames';
import type { MatchLogRow } from '../lib/queries/getMatchLog';
import { localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { compareStars } from '../lib/youngStars';
import { gameDate } from '../localizedGames/matchText';
import RatingBadge from './RatingBadge';
import TeamCrest from './TeamCrest';

const copy = {
  en: { big: 'Big games', form: 'Latest ratings', stars: 'Young stars', caps: 'Goals in the first 20 caps', build: 'Chart builder', recent: 'Last 20 appearances', goals: 'Goals', assists: 'Assists', all: 'All reports', empty: 'No data' },
  es: { big: 'Grandes partidos', form: 'Últimas valoraciones', stars: 'Jóvenes estrellas', caps: 'Goles en los 20 primeros partidos de selección', build: 'Crear un gráfico', recent: 'Últimos 20 partidos', goals: 'Goles', assists: 'Asistencias', all: 'Todas las estadísticas', empty: 'Sin datos' },
  fr: { big: 'Grands matchs', form: 'Dernières notes', stars: 'Jeunes talents', caps: 'Buts sur les 20 premières sélections', build: 'Créer un graphique', recent: '20 derniers matchs', goals: 'Buts', assists: 'Passes décisives', all: 'Toutes les analyses', empty: 'Données indisponibles' },
  pt: { big: 'Grandes jogos', form: 'Últimas notas', stars: 'Jovens estrelas', caps: 'Gols nos primeiros 20 jogos pela seleção', build: 'Criar um gráfico', recent: 'Últimos 20 jogos', goals: 'Gols', assists: 'Assistências', all: 'Todas as análises', empty: 'Sem dados' },
  ca: { big: 'Grans partits', form: 'Últimes notes', stars: 'Joves estrelles', caps: 'Gols en els primers 20 partits de selecció', build: 'Crea un gràfic', recent: 'Últims 20 partits', goals: 'Gols', assists: 'Assistències', all: 'Totes les anàlisis', empty: 'Sense dades' },
};

function Preview({ title, subtitle, href, english, children }: {
  title: string; subtitle: string; href: string; english?: boolean; children: React.ReactNode;
}) {
  return (
    <Link href={href} hrefLang={english ? 'en' : undefined} prefetch={false}
      className="group flex min-w-0 flex-col gap-4 bg-[#0c152d] p-5 transition-colors hover:bg-[#121e3e] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-300">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          {title}
          {english && <span className="text-[10px] text-slate-300">EN</span>}
          <ArrowUpRight className="ml-auto size-5 text-indigo-200 motion-safe:transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
        </h2>
        <p className="mt-0.5 text-xs text-slate-300">{subtitle}</p>
      </div>
      {children}
    </Link>
  );
}

function OutputPlot({ data, lang }: { data: ChartData; lang: SiteLanguage }) {
  if (data.partial || data.matches.length < 2) return <span className="text-sm">{copy[lang].empty}</span>;
  const colors = [chartColors.focus, chartColors.peer];
  const top = Math.max(1, ...data.series.map(s => s.total ?? 0));
  return (
    <div className="mt-auto">
      <svg viewBox="0 0 268 78" className="h-20 w-full" preserveAspectRatio="none" aria-hidden>
        {[7, 40, 73].map(y => <path key={y} d={`M4 ${y}H263`} stroke={chartColors.grid} />)}
        {data.series.map(({ key, values, total }, idx) => (
          <g key={key} stroke={colors[idx]}>
            <polyline strokeWidth="2.5" strokeLinejoin="round" fill="none" vectorEffect="non-scaling-stroke"
              points={values.map((n, i) => `${4 + i * 259 / (values.length - 1)},${73 - 66 * Number(n) / top}`).join(' ')} />
            <circle cx={263} cy={73 - 66 * Number(total) / top} r={3} fill={colors[idx]} />
          </g>
        ))}
      </svg>
      <div className="mt-2 flex flex-wrap gap-x-4 text-xs font-medium">
        {data.series.map(({ key, total }, i) => (
          <span key={key} style={{ color: colors[i] }}>{key === 'goals' ? copy[lang].goals : copy[lang].assists} <strong>{total}</strong></span>
        ))}
      </div>
    </div>
  );
}

const stars = compareStars({ player: 'all', caps: 20 }).rows;
const maxGoals = Math.max(...stars.map(s => s.total));

export default function HomeFeatures({ matches, lang, children }: {
  matches: MatchLogRow[]; lang: SiteLanguage; children: React.ReactNode;
}) {
  const text = copy[lang];
  const { qualifying } = getBigGameSelection(classifyBigGames(matches, rankingSnapshots), new URLSearchParams());
  const rows = chartArchive(matches);
  const data = buildChart(rows, readChart({}, rows));
  return (
    <div className="my-2">
      <div className="grid gap-px overflow-hidden rounded-xl border border-slate-700 bg-slate-700 md:grid-cols-3">
        <Preview title={text.big} subtitle={text.form} href={localizedPath('/big-games', lang) ?? '/big-games'}>
          <div className="mt-auto grid gap-2 text-sm">
            {!qualifying.length && text.empty}
            {qualifying.slice(0, 3).map(({ match }) => (
              <div key={match.id} className="flex items-center gap-2">
                <TeamCrest team={match.opponent} size={20} />
                <span className="mr-auto min-w-0 break-words font-medium">{teamName(match.opponent, lang)}</span>
                <time dateTime={match.date} className="whitespace-nowrap text-xs text-slate-300">{gameDate(match.date, lang)}</time>
                <RatingBadge rating={match.rating} locale={lang} />
              </div>
            ))}
          </div>
        </Preview>
        <Preview title={text.stars} subtitle={text.caps} href="/young-stars" english={lang !== 'en'}>
          <div className="mt-auto grid gap-2 text-xs font-medium">
            {stars.map(({ name, color, total }) => (
              <div key={name} className="grid grid-cols-[5.75em_1fr_2ch] items-center gap-2 tabular-nums">
                <span className="whitespace-nowrap">{name.replace(/^(Lamine|Kylian) /, '')}</span>
                <div className="h-2 rounded-sm bg-[#263658]">
                  <div className="h-full rounded-sm" style={{ width: total * 100 / maxGoals + '%', backgroundColor: color }} />
                </div>
                <span className="text-right text-sm font-semibold">{total}</span>
              </div>
            ))}
          </div>
        </Preview>
        <Preview title={text.build} subtitle={text.recent} href="/chart-builder" english={lang !== 'en'}>
          <OutputPlot data={data} lang={lang} />
        </Preview>
      </div>
      <details className="mt-1 border-b border-white/10">
        <summary className="cursor-pointer py-3 text-sm font-semibold text-indigo-200 hover:text-white">{text.all}</summary>
        <nav aria-label={text.all} className="grid grid-cols-2 gap-x-4 pb-4 text-sm text-slate-200 sm:grid-cols-3 lg:grid-cols-4 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center [&_a:hover]:underline">
          <Link href="/young-stars/club" hrefLang="en" prefetch={false}>{text.stars} · Club{lang !== 'en' ? ' (EN)' : ''}</Link>
          {children}
        </nav>
      </details>
    </div>
  );
}
