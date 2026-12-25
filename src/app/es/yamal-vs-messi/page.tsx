import RacePage, { type RacePageProps } from '../../comparison/RacePage';
import { raceMetadata } from '../../comparison/raceMetadata';

const title = 'Lamine Yamal vs Messi: misma edad e igual número de partidos';
const description = 'Compara los goles, asistencias y minutos de Yamal y Messi a la misma edad o tras el mismo número de partidos con el Barça y sus selecciones.';

export function generateMetadata({ searchParams }: RacePageProps) {
  return raceMetadata({ locale: 'es', rival: 'messi', title, description }, searchParams);
}

export default function Page({ searchParams }: RacePageProps) {
  return <RacePage rival="messi" searchParams={searchParams} locale="es" />;
}
