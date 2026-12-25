import CompetitionIndex from '../../competitions/CompetitionIndex';
import { spanishMetadata } from '../metadata';

export const revalidate = 300;
export const metadata = spanishMetadata('/competitions', 'Estadísticas de Lamine Yamal por competición',
  'Compara los partidos, goles y asistencias de Lamine Yamal con el Barcelona y España en La Liga, la Champions League, el Mundial y otros torneos.');

export default function Competitions() {
  return <CompetitionIndex locale="es" />;
}
