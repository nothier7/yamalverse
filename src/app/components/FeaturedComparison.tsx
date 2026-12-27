import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { raceData } from '../comparison/raceData';
import { buildMatchup, compareAt, selectionQuery } from '../lib/careerRace';
import { cutoff, labels, names, racePath, teams } from '../lib/careerRaceLabels';
import { playerStyle } from '../lib/raceGraphic';
import { featuredMoment, momentLabel } from '../lib/raceMoments';
import type { MatchLogRow } from '../lib/queries/getMatchLog';
import type { SiteLanguage } from '../lib/siteLanguages';

const compare = { en: 'Compare', es: 'Comparar', fr: 'Comparer', pt: 'Comparar', ca: 'Compara' };

export default function FeaturedComparison({ matches, lang }: { matches: MatchLogRow[]; lang: SiteLanguage }) {
  const data = raceData(matches, 'both');
  if (!data) return null;
  const race = buildMatchup(data.yamal, data.opponents, 'games', 'all');
  if (!race.max) return null;
  const event = featuredMoment(race);
  const at = event?.at ?? race.max;
  const { entries } = compareAt(race, at);
  if (entries.some(entry => entry.line.ga === null)) return null;
  const max = Math.max(1, ...entries.map(entry => entry.line.ga ?? 0));
  const query = selectionQuery({ mode: 'games', stat: 'ga', team: 'all', at });
  return (
    <Link data-featured-comparison href={racePath('both', lang) + '?' + query} prefetch={false}
      className="group grid items-center gap-x-8 gap-y-4 rounded-xl border border-slate-700 bg-[#0c152d] p-5 transition-colors hover:bg-[#121e3e] focus-visible:outline-2 focus-visible:outline-indigo-300 sm:grid-cols-[1fr_1fr] lg:grid-cols-[1fr_1.25fr_auto] lg:px-7">
      <div>
        <p className="text-xs font-semibold text-indigo-200">{cutoff('games', at, lang)} · {teams(lang, 'both').all}</p>
        <h2 className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl">
          {event ? momentLabel(event, lang) : 'Yamal vs Messi vs Ronaldo'}
        </h2>
        <p className="mt-1 text-sm text-slate-300">{names[lang].ga}</p>
      </div>
      <div className="grid grid-cols-[auto_1fr_3ch] items-center gap-x-3 gap-y-1 text-sm font-medium tabular-nums">
        {entries.map(({player,line}) => (
          <div key={player} className="col-span-full grid grid-cols-subgrid items-center">
            <span>{labels[player].name}</span>
            <span className="h-2 rounded-sm bg-[#263658]">
              <span className="block h-full rounded-sm" style={{ width: (line.ga ?? 0) / max * 100 + '%', backgroundColor: playerStyle[player].color }} />
            </span>
            <strong className="text-right text-base">{line.ga}</strong>
          </div>
        ))}
      </div>
      <span className="flex items-center gap-1 text-sm font-semibold text-indigo-200 group-hover:text-white sm:max-lg:col-span-2">
        {compare[lang]} <ArrowUpRight size={16} aria-hidden />
      </span>
    </Link>
  );
}
