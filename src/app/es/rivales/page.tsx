import Link from 'next/link';
import { spanishPath, teamEs } from '../../lib/locale';
import { buildOpponentRecords, OPPONENT_PROFILES, rankOpponents } from '../../lib/opponents';
import { getMatchLog } from '../../lib/queries/getMatchLog';
import { spanishMetadata } from '../metadata';
import Rivales from './Rivales';

export const revalidate = 300;
export const metadata = spanishMetadata('/opponents', 'Lamine Yamal por rival: goles, asistencias y partidos',
  'Compara las cifras de Lamine Yamal ante el Real Madrid, el Atlético de Madrid, el PSG y cada rival del Barcelona y de España. Consulta todos los enfrentamientos.');

export default async function OpponentsEs() {
  const matches = await getMatchLog();
  if (!matches?.length) throw new Error('No se han podido cargar los rivales');
  const records = rankOpponents(buildOpponentRecords(matches, 'all', 'all'), '', 'contributions');
  const most = rankOpponents(records, '', 'appearances')[0]?.matches.length;
  const leaders = records.filter(record => record.matches.length === most);
  const names = new Intl.ListFormat('es-ES').format(leaders.map(record => teamEs(record.name)));
  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-16 pt-7 text-white sm:px-6 sm:pt-11">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Lamine Yamal por rival</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
        {most && `Más enfrentamientos: ${names} (${most} partidos${leaders.length > 1 ? ' por rival' : ''}). `}
        Consulta los goles y las asistencias de Yamal ante {records.length} clubes y selecciones.
      </p>
      <nav aria-label="Historiales por rival" className="mt-4 flex flex-wrap gap-x-5 border-y border-white/10 py-2 text-sm">
        <Link href="/es/rivales/comparar" className="inline-flex min-h-10 items-center font-semibold text-sky-200 hover:underline">
          Comparar rivales →
        </Link>
        {OPPONENT_PROFILES.map(({ slug, name }) => {
          const href = spanishPath('/opponents/' + slug);
          return href && <Link key={slug} href={href} className="inline-flex min-h-10 items-center text-indigo-200 hover:text-white hover:underline">
            {teamEs(name)} →
          </Link>;
        })}
      </nav>
      <Rivales rows={records.map(({ key, name, names, type, matches, complete, goals, assists, contributions }) => ({
        key, name, names, type, games: matches.length,
        goals: complete ? goals : null, assists: complete ? assists : null, contributions: complete ? contributions : null,
      }))} />
    </main>
  );
}
