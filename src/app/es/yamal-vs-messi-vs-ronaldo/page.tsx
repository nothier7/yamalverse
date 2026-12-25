import RacePage, { type RacePageProps } from '../../comparison/RacePage';
import { spanishMetadata } from '../metadata';

export const metadata = spanishMetadata(
  '/yamal-vs-messi-vs-ronaldo',
  'Yamal vs Messi vs Ronaldo: misma edad y mismos partidos',
  'Compara los goles, asistencias y minutos de Lamine Yamal, Lionel Messi y Cristiano Ronaldo a la misma edad o tras el mismo número de partidos.',
);

export default function Page({ searchParams }: RacePageProps) {
  return <RacePage rival="both" searchParams={searchParams} locale="es" />;
}
