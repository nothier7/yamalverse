import { getMatchLog } from '../../lib/queries/getMatchLog';
import { buildHonoursTimeline } from '../../honours/honoursTimeline';
import TrophyCabinet from '../../honours/TrophyCabinet';
import { getTeamTitleCount, honours } from '../../honours/honoursData';
import HonoursTimelineView from '../../honours/HonoursTimelineView';
import { spanishMetadata } from '../metadata';

export const revalidate = 300;
const club = getTeamTitleCount('Barcelona');
const spain = getTeamTitleCount('Spain');
const summary = `Lamine Yamal ha ganado ${club + spain} títulos: ${club} con el Barcelona y ${spain} con España.`;
export const metadata = spanishMetadata('/honours', `Palmarés de Lamine Yamal: ${club + spain} títulos y premios individuales`,
  summary + ' Consulta sus premios individuales por año, como el Golden Boy y el Trofeo Kopa.');

export default async function HonoursEs() {
  const timeline = buildHonoursTimeline(honours, await getMatchLog() ?? []);
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-7 sm:px-6 sm:pt-11">
      <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Palmarés de Lamine Yamal</h1>
      <p className="mt-2 text-sm text-slate-300 sm:text-base">{summary} Los premios individuales se cuentan aparte.</p>
      <TrophyCabinet locale="es" summary={summary} />
      <HonoursTimelineView timeline={timeline} locale="es" />
    </main>
  );
}
