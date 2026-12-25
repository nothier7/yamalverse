import RacePage, { type RacePageProps } from '../../comparison/RacePage';
import { raceMetadata } from '../../comparison/raceMetadata';

const title = 'Lamine Yamal vs Cristiano Ronaldo: misma edad y partidos';
const description = 'Compara los goles, asistencias y minutos de Yamal y Cristiano Ronaldo a la misma edad o tras el mismo número de partidos con sus clubes y selecciones.';

export function generateMetadata({ searchParams }: RacePageProps) {
  return raceMetadata({ locale: 'es', rival: 'ronaldo', title, description }, searchParams);
}

export default function Page({ searchParams }: RacePageProps) {
  return <RacePage rival="ronaldo" searchParams={searchParams} locale="es" />;
}
