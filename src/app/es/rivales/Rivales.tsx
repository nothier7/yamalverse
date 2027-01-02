'use client';

import Link from 'next/link';
import { useState } from 'react';
import ShareBigGames from '../../big-games/ShareBigGames';
import TeamCrest from '../../components/TeamCrest';
import type { opponentSnapshot } from '../../lib/bigGameCard';
import { spanishPath, teamEs } from '../../lib/locale';
import { normalizeOpponentName, profileForOpponent, type OpponentRecord } from '../../lib/opponents';

type Rival = Pick<OpponentRecord, 'key' | 'name' | 'names' | 'type'> & {
  snapshot: NonNullable<ReturnType<typeof opponentSnapshot>>;
};

const field = 'min-h-11 min-w-0 rounded-lg border border-white/15 bg-slate-950/60 px-2 text-sm text-white scheme-dark focus-visible:outline-2 focus-visible:outline-indigo-300';

export default function Rivales({ rows }: { rows: Rival[] }) {
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  const [sort, setSort] = useState('contributions');
  const search = normalizeOpponentName(query);
  const results = rows.filter(row => (!type || row.type === type) && (!search ||
    normalizeOpponentName(teamEs(row.name)).includes(search) || row.names.some(name => name.includes(search))));
  if (sort === 'games' || sort === 'goals' || sort === 'assists') {
    const key = sort === 'games' ? 'appearances' : sort;
    results.sort((a, b) => (b.snapshot.card[key] ?? -1) - (a.snapshot.card[key] ?? -1));
  }

  return (
    <>
      <div className="mb-3 mt-6 grid grid-cols-2 gap-2 sm:grid-cols-[2fr_1fr_1fr]">
        <input type="search" aria-label="Buscar rival" placeholder="Buscar rival" className={field + ' col-span-2 text-base placeholder:text-slate-400 sm:col-span-1'}
          value={query} maxLength={80} onChange={e => setQuery(e.target.value)} />
        <select className={field} aria-label="Equipo de Yamal" value={type} onChange={e => setType(e.target.value)}>
          <option value="">Ambos equipos</option>
          <option value="Club">Barcelona</option>
          <option value="International">España</option>
        </select>
        <select className={field} aria-label="Ordenar por" value={sort} onChange={e => setSort(e.target.value)}>
          <option value="contributions">Más G+A</option>
          <option value="games">Más partidos</option>
          <option value="goals">Más goles</option>
          <option value="assists">Más asistencias</option>
        </select>
      </div>
      <p role="status" className="mb-3 text-xs text-slate-300">{results.length === 1 ? '1 rival' : results.length + ' rivales'} · PJ: partidos · G: goles · A: asistencias</p>
      {!results.length ? <p>Prueba con otro nombre o cambia de equipo.</p> : (
        <div className="overflow-hidden rounded-xl border border-white/10 bg-slate-950/50">
          <table className="w-full table-fixed text-center text-sm tabular-nums">
            <caption className="sr-only">Estadísticas por rival</caption>
            <thead className="text-xs text-slate-300">
              <tr>
                <th className="w-[43%] py-3 pl-3 text-left" scope="col">Rival</th>
                {['PJ', 'G', 'A', 'G+A'].map(label => <th key={label} scope="col">{label}</th>)}
                <th className="w-12" scope="col"><span className="sr-only">Compartir historial</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 border-t border-white/10">
              {results.map(row => {
                const name = teamEs(row.name);
                const { appearances, goals, assists, contributions } = row.snapshot.card;
                const profile = profileForOpponent(row.name, row.type);
                const detail = profile && spanishPath('/opponents/' + profile.slug);
                const params = new URLSearchParams({ q: name });
                if (row.type) params.set('team', row.type.toLowerCase());
                return (
                  <tr key={row.key} className="transition-colors hover:bg-white/5">
                    <th className="pl-3 text-left font-medium" scope="row">
                      <Link href={detail ?? '/es/partidos?' + params} prefetch={false}
                        className="flex min-h-12 items-center gap-2 py-2 text-indigo-200 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-300">
                        <TeamCrest team={row.name} size={20} className="shrink-0" />
                        <span className="[overflow-wrap:anywhere]">{name}</span>
                      </Link>
                    </th>
                    <td>{appearances}</td>
                    <td>{goals ?? '–'}</td>
                    <td>{assists ?? '–'}</td>
                    <td className="font-semibold">{contributions ?? '–'}</td>
                    <td><ShareBigGames {...row.snapshot} locale="es" compact /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
