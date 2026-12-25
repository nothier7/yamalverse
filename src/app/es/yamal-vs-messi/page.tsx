import RacePage, { type RacePageProps } from '../../comparison/RacePage';
import { spanishMetadata } from '../metadata';

export const metadata = spanishMetadata(
  '/yamal-vs-messi',
  'Lamine Yamal vs Messi: misma edad e igual número de partidos',
  'Compara los goles, asistencias y minutos de Yamal y Messi a la misma edad o tras el mismo número de partidos con el Barça y sus selecciones.',
);

export default function Page({searchParams}: RacePageProps) {
  return <RacePage rival="messi" searchParams={searchParams} locale="es" />;
}
