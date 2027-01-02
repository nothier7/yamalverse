import { getMatchLog } from '../../lib/queries/getMatchLog';
import { buildHonoursTimeline } from '../../honours/honoursTimeline';
import TrophyCabinet from '../../honours/TrophyCabinet';
import { getTeamTitleCount, honours } from '../../honours/honoursData';
import HonoursTimelineView from '../../honours/HonoursTimelineView';
import { spanishMetadata } from '../metadata';
import { awardTotals } from '../../honours/honourGroups';

export const revalidate = 300;
const club = getTeamTitleCount('Barcelona');
const spain = getTeamTitleCount('Spain');
const summary = `Lamine Yamal ha ganado ${club + spain} títulos: ${club} con el Barcelona y ${spain} con España.`;
const { wins } = awardTotals(honours);
export const metadata = spanishMetadata('/honours', `Palmarés de Lamine Yamal: ${club + spain} títulos y ${wins} premios individuales`,
  summary + ` También suma ${wins} premios individuales. Consulta cada galardón por temporada y año.`);

export default async function HonoursEs() {
  const timeline = buildHonoursTimeline(honours, await getMatchLog() ?? []);
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-7 sm:px-6 sm:pt-11">
      <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Palmarés de Lamine Yamal</h1>
      <p className="mt-2 text-sm text-slate-300 sm:text-base">{summary} También suma <strong className="text-amber-100">{wins} premios individuales</strong>.</p>
      <a href="#individual-awards" className="inline-flex min-h-10 items-center text-sm font-medium text-indigo-200 hover:underline">Premios por temporada y año ↓</a>
      <TrophyCabinet locale="es" summary={summary} />
      <HonoursTimelineView timeline={timeline} locale="es" />
    </main>
  );
}
