'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { Coverage } from '../lib/archiveCoverage';
import type { Locale } from '../lib/locale';

type Team = 'all' | 'club' | 'spain';
type Summary = { data: Coverage; match?: { href: string; label: string } };
type Field = readonly [Exclude<keyof Coverage, 'appearances'>, string, string];

const basics: Field[] = [
  ['scoring', 'Goals, assists & minutes', 'Goles, asistencias y minutos'],
  ['dribbling', 'Dribbles', 'Regates'],
  ['passing', 'Passes', 'Pases'],
  ['touches', 'Touches', 'Toques'],
  ['rated', 'Player rating', 'Valoración'],
  ['awards', 'Player of the match decision', 'Elección del mejor jugador'],
  ['xg', 'Expected goals (xG)', 'Goles esperados (xG)'],
  ['npxg', 'Non-penalty xG', 'xG sin penaltis'],
  ['xa', 'Expected assists (xA)', 'Asistencias esperadas (xA)'],
  ['ballRecoveries', 'Ball recoveries', 'Recuperaciones de balón'],
  ['blocks', 'Total blocks', 'Bloqueos totales'],
  ['advanced', 'At least one advanced stat', 'Algún dato avanzado'],
];
const advanced: Field[] = [
  ['keyPasses', 'Key passes', 'Pases clave'],
  ['bigChances', 'Big chances created', 'Grandes ocasiones creadas'],
  ['duels', 'Duels won', 'Duelos ganados'],
  ['foulsDrawn', 'Fouls drawn', 'Faltas recibidas'],
  ['penaltiesWon', 'Penalties won', 'Penaltis provocados'],
  ['crosses', 'Completed crosses', 'Centros acertados'],
];

export default function CoverageTable({ counts, locale }: { counts: Record<Team, Summary>; locale: Locale }) {
  const [team, setTeam] = useState<Team>('all');
  const es = locale === 'es';
  const { data, match } = counts[team];
  const total = data.appearances;
  const tabs = [['all', es ? 'Todos' : 'All matches'], ['club', 'Barcelona'], ['spain', es ? 'España' : 'Spain']] as const;
  const number = new Intl.NumberFormat(es ? 'es-ES' : 'en', { maximumFractionDigits: 1 });

  function rows(fields: Field[]) {
    return <dl className="divide-y divide-white/[.08]">
      {fields.map(([key, english, spanish]) => {
        const pct = data[key] / total * 100;
        return <div key={key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 py-2.5 text-sm">
          <dt className="text-slate-200">{es ? spanish : english}</dt>
          <dd className="flex items-center tabular-nums">
            <span className="text-slate-300">{data[key]} / {total}</span>
            <span aria-hidden="true" className="mx-4 hidden h-1.5 w-32 overflow-hidden rounded-full bg-white/10 sm:block">
              <span className="block h-full rounded-full bg-sky-300 transition-[width] motion-reduce:transition-none" style={{ width: pct + '%' }}/>
            </span>
            <strong className="w-16 text-right font-semibold text-white">{number.format(pct)}%</strong>
          </dd>
        </div>;
      })}
    </dl>;
  }

  return <>
    {match && <Link className="mt-1 inline-block text-sm leading-relaxed text-indigo-200 hover:underline" href={match.href}>
      {es ? 'Último partido: ' : 'Latest match: '}{match.label} →
    </Link>}
    <div role="group" aria-label={es ? 'Equipo' : 'Team'} className="my-4 flex w-fit gap-1 rounded-lg bg-slate-950/70 p-1 text-sm">
      {tabs.map(([key, label]) => <button key={key} type="button" onClick={() => setTeam(key)} aria-pressed={key === team}
        className="min-h-10 rounded-md px-2 text-slate-300 transition-colors hover:bg-white/10 aria-pressed:bg-[#33416c] aria-pressed:text-white sm:px-4">
        {label}
      </button>)}
    </div>
    <p role="status" className="text-sm text-slate-300">
      {es ? 'Partidos con datos de un total de ' + total + '.' : 'Recorded values across ' + total + ' appearances.'}
    </p>
    {total > 0 && <>
      {rows(basics)}
      <details className="border-t border-white/15">
        <summary className="cursor-pointer py-3 text-sm font-medium text-indigo-200 hover:underline">
          {es ? 'Desglose de datos avanzados' : 'Advanced stats breakdown'}
        </summary>
        {rows(advanced)}
      </details>
    </>}
  </>;
}
