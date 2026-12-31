import { useState } from 'react';
import PeriodRaceButton from '../components/PeriodRaceButton';
import { competitionLabels, competitivePeriod, competitiveRace, leagueMetrics, leaguePeriods, leagueRace, type LeagueMetric } from '../lib/leagueRace';
import { languageTag, type SiteLanguage } from '../lib/siteLanguages';
import type { TopRightCopy } from '../lib/topRightCopy';
import Choice from './Choice';

const labels = {
  en: { period: 'Period', play: 'Watch race', field: 'Domestic leagues only · All outfield players · No minimum minutes' },
  es: { period: 'Periodo', play: 'Ver carrera', field: 'Solo ligas nacionales · Jugadores de campo · Sin mínimo de minutos' },
  fr: { period: 'Période', play: 'Voir la course', field: 'Championnats nationaux uniquement · Joueurs de champ · Sans minimum de minutes' },
  pt: { period: 'Período', play: 'Ver corrida', field: 'Só ligas nacionais · Jogadores de linha · Sem mínimo de minutos' },
  ca: { period: 'Període', play: 'Veure la cursa', field: 'Només lligues nacionals · Jugadors de camp · Sense mínim de minuts' },
};

const featured = {
  en: 'The five year-end leaders, month by month. Club and national-team competitions, excluding friendlies.',
  es: 'Los cinco líderes al cierre del año, mes a mes. Competiciones de clubes y selecciones, sin amistosos.',
  fr: 'Les cinq premiers en fin d’année, mois par mois. Compétitions en club et en sélection, hors amicaux.',
  pt: 'Os cinco líderes no fim do ano, mês a mês. Competições de clubes e seleções, sem amistosos.',
  ca: 'Els cinc líders a final d’any, mes a mes. Competicions de clubs i seleccions, sense amistosos.',
};

export default function LeagueRaceControls({ lang, t }: { lang: SiteLanguage; t: TopRightCopy }) {
  const [period, setPeriod] = useState(leaguePeriods[0]);
  const [stat, setStat] = useState<LeagueMetric>(leagueMetrics[0]);
  const [scope,setScope] = useState<'competitive'|'domestic'>('competitive');
  const canCompare = period.id === competitivePeriod && stat === 'dribbles';
  const competitive = canCompare && scope === 'competitive';
  const copy = labels[lang];
  const race = competitive ? competitiveRace(lang) : leagueRace({ period: period.id, stat, locale: lang });
  const slug = ['top-5', period.id, stat, competitive ? 'club-country' : 'league', lang].join('-');
  const date = new Date(period.cutoff).toLocaleDateString(languageTag[lang],
    { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
  return <div className="pb-4">
    <div className="grid grid-cols-[minmax(6rem,1fr)_minmax(0,2fr)] items-end gap-2 sm:max-w-4xl sm:grid-cols-[1fr_2fr_auto] sm:gap-3 lg:flex">
      <Choice label={copy.period} value={period.id} items={leaguePeriods.map(p => [p.id, p.label])}
        onChange={id => setPeriod(leaguePeriods.find(p => p.id === id) ?? period)} />
      <Choice label={t.measures} value={stat} items={leagueMetrics.map(key => [key, t.metrics[key]])}
        onChange={key => setStat(leagueMetrics.find(metric => metric === key) ?? stat)} />
      {canCompare && <div role="group" aria-label={t.competition}
        className="col-span-2 grid grid-cols-2 rounded-lg bg-[#0a102b] p-1 text-sm font-semibold sm:row-start-2 lg:flex">
        {(['competitive','domestic'] as const).map(mode=>
          <button type="button" key={mode} onClick={()=>setScope(mode)} aria-pressed={scope===mode}
            className="min-h-8 rounded-md px-3 text-slate-300 hover:text-white focus-visible:outline-2 focus-visible:outline-teal-200 aria-pressed:bg-[#28365a] aria-pressed:text-white">
            {competitionLabels[lang][mode]}
          </button>)}
      </div>}
      <PeriodRaceButton race={race} locale={lang} slug={slug} label={copy.play}
        className="col-span-2 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-teal-200 px-4 text-sm font-semibold text-indigo-950 hover:bg-teal-100 sm:col-span-1" />
    </div>
    <p role="status" className="mt-2.5 text-xs leading-5 text-slate-300">
      {competitive ? 'Sofascore · '+featured[lang] : [t.totals,copy.field,t.through+' '+date,t.data].join(' · ')}
    </p>
  </div>;
}
