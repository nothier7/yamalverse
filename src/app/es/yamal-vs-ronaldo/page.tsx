import RacePage, { type RacePageProps } from '../../comparison/RacePage';
import { spanishMetadata } from '../metadata';

export const metadata = spanishMetadata(
  '/yamal-vs-ronaldo',
  'Lamine Yamal vs Cristiano Ronaldo: misma edad y partidos',
  'Compara los goles, asistencias y minutos de Yamal y Cristiano Ronaldo a la misma edad o tras el mismo número de partidos con sus clubes y selecciones.',
);

export default function Page({searchParams}: RacePageProps) {
  return <RacePage rival="ronaldo" searchParams={searchParams} locale="es" />;
}
