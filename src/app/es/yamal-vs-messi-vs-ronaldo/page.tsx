import RacePage, { type RacePageProps } from '../../comparison/RacePage';
import { raceMetadata } from '../../comparison/raceMetadata';

const title = 'Yamal vs Messi vs Ronaldo: misma edad y mismos partidos';
const description = 'Compara los goles, asistencias y minutos de Lamine Yamal, Lionel Messi y Cristiano Ronaldo a la misma edad o tras el mismo número de partidos.';

export function generateMetadata({ searchParams }: RacePageProps) {
  return raceMetadata({ locale: 'es', rival: 'both', title, description }, searchParams);
}

export default function Page({ searchParams }: RacePageProps) {
  return <RacePage rival="both" searchParams={searchParams} locale="es" />;
}
