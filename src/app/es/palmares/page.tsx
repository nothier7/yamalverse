import Link from 'next/link';
import TeamCrest from '../../components/TeamCrest';
import { getHonourFinals } from '../../honours/getHonourFinals';
import { getTeamTitleCount } from '../../honours/honoursData';
import HonoursTimelineView from '../../honours/HonoursTimelineView';
import { teamEs } from '../../lib/locale';
import { spanishMetadata } from '../metadata';

export const revalidate = 300;
const club = getTeamTitleCount('Barcelona');
const spain = getTeamTitleCount('Spain');
const summary = `Lamine Yamal ha ganado ${club + spain} títulos: ${club} con el Barcelona y ${spain} con España.`;
export const metadata = spanishMetadata('/honours', `Palmarés de Lamine Yamal: ${club + spain} títulos con el Barcelona y España`,
  summary + ' Consulta las finales que disputó y sus premios individuales por año.');

export default async function HonoursEs() {
  const finals = await getHonourFinals();
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-7 sm:px-6 sm:pt-11">
      <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Palmarés de Lamine Yamal</h1>
      <p className="mt-2 text-sm text-slate-300 sm:text-base">{summary} Los premios individuales se cuentan aparte.</p>
      <Link href="/es/finales" className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-indigo-200 hover:underline">Ver su rendimiento en finales →</Link>
      <dl className="mt-3 mb-7 grid grid-cols-2 divide-x divide-white/10 rounded-xl border border-white/10 bg-slate-950/50">
        {['Barcelona', 'Spain'].map(team => (
          <div key={team} className="p-4 sm:p-5">
            <dt className="flex items-center gap-2 text-sm text-slate-200">
              <TeamCrest team={team} size={24} /> {teamEs(team)}
            </dt>
            <dd className="mt-1 text-sm text-slate-300"><strong className="text-3xl font-semibold text-amber-100">{getTeamTitleCount(team)}</strong> títulos</dd>
          </div>
        ))}
      </dl>
      <HonoursTimelineView finals={finals} locale="es" />
    </main>
  );
}
