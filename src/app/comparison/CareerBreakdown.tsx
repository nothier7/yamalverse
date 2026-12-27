import { raceBreakdown } from '../lib/raceBreakdown';
import { cutoff, gameCount, labels, names, teams } from '../lib/careerRaceLabels';
import { playerStyle } from '../lib/raceGraphic';
import type { ChartProps } from './Timeline';
import { copy } from './copy';

export const raceCopy = {
  en: {
    play: 'Play', pause: 'Pause', jump: 'Show on chart',
    seasons: 'Season by season', years: 'Year by year',
    seasonNote: 'From each player’s debut season (August–July).',
    yearNote: 'From each player’s first international year (January–December).',
    partial: '* Through the cutoff only. A dash means no appearances or missing data.',
  },
  es: {
    play: 'Reproducir', pause: 'Pausar', jump: 'Ver en el gráfico',
    seasons: 'Temporada a temporada', years: 'Año a año',
    seasonNote: 'Desde la temporada del debut de cada jugador (agosto–julio).',
    yearNote: 'Desde el año del debut de cada jugador con su selección (enero–diciembre).',
    partial: '* Solo hasta el corte. Un guion indica que no hay partidos o faltan datos.',
  },
  fr: {
    play: 'Lire', pause: 'Pause', jump: 'Voir sur le graphique',
    seasons: 'Saison par saison', years: 'Année par année',
    seasonNote: 'Depuis la première saison de chaque joueur (août–juillet).',
    yearNote: 'Depuis la première sélection de chaque joueur (janvier–décembre).',
    partial: '* Jusqu’au point choisi. Un tiret indique une absence de matchs ou de données.',
  },
  pt: {
    play: 'Reproduzir', pause: 'Pausar', jump: 'Ver no gráfico',
    seasons: 'Temporada a temporada', years: 'Ano a ano',
    seasonNote: 'Desde a temporada de estreia de cada jogador (agosto–julho).',
    yearNote: 'Desde o ano de estreia de cada jogador pela seleção (janeiro–dezembro).',
    partial: '* Até o ponto escolhido. Um traço indica ausência de jogos ou dados.',
  },
  ca: {
    play: 'Reprodueix', pause: 'Pausa', jump: 'Mostra al gràfic',
    seasons: 'Temporada a temporada', years: 'Any a any',
    seasonNote: 'Des de la temporada de debut de cada jugador (agost–juliol).',
    yearNote: 'Des de l’any de debut de cada jugador amb la selecció (gener–desembre).',
    partial: '* Fins al punt escollit. Un guió indica que no hi ha partits o falten dades.',
  },
};

export default function CareerBreakdown({ race, score, stat, locale }: ChartProps) {
  const { rows, peak } = raceBreakdown(score, race.team, stat);
  const t = raceCopy[locale];
  const calendar = race.team === 'international';
  const title = calendar ? t.years : t.seasons;
  const scope = teams(locale, race.rival)[race.team];
  return <section className="mt-8">
    <h2 className="text-xl font-semibold">{title} · {names[locale][stat]}</h2>
    <p className="my-2 text-sm text-slate-300">{scope} · {cutoff(race.mode, score.at, locale)}</p>
    {rows.length ? <table className="w-full table-fixed text-left text-xs tabular-nums sm:text-sm">
      <caption className="sr-only">{title} · {names[locale][stat]}</caption>
      <thead><tr>
        <th scope="col" className="w-6 font-normal text-slate-400 sm:w-12">#</th>
        {score.entries.map(({ player }) => <th key={player} scope="col" className="py-3" style={{ color: playerStyle[player].color }}>
          {labels[player].name}
        </th>)}
      </tr></thead>
      <tbody>{rows.map(({ number, cells }) => <tr key={number} className="border-t border-white/10">
        <th scope="row" className="font-medium text-slate-300">{number}</th>
        {cells.map(({ player, period }) => <td key={player} className="py-3 pr-2 sm:pr-8">
          {period ? <>
            <div className="flex flex-wrap items-baseline justify-between gap-x-1">
              <span className="text-slate-300">{period.label}{period.partial && '*'}</span>
              <strong className="text-base sm:text-lg">{period.value ?? '—'}</strong>
            </div>
            <div className="my-1.5 h-1 overflow-hidden rounded-full bg-white/10" aria-hidden>
              {period.value !== null && <div className="h-full rounded-full"
                style={{ backgroundColor: playerStyle[player].color, width: 100 * period.value / peak + '%' }} />}
            </div>
            <span className="text-slate-300">{gameCount(period.games, locale)}</span>
          </> : '—'}
        </td>)}
      </tr>)}</tbody>
    </table> : <p className="py-3 text-sm">{copy[locale].none}</p>}
    <p className="mt-2 text-xs leading-5 text-slate-300">{calendar ? t.yearNote : t.seasonNote} {t.partial}</p>
  </section>;
}
