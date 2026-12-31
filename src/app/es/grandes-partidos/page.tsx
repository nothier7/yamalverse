import BigGamesPage, { type BigGamesPageProps } from '../../big-games/BigGamesPage';
import { bigGameMetadata } from '../../big-games/report';

export async function generateMetadata({ searchParams }: BigGamesPageProps) {
  return bigGameMetadata(await searchParams, 'es',
    'Lamine Yamal en grandes partidos: goles, asistencias y notas',
    'Compara los goles, asistencias y notas de Lamine Yamal por temporada. Filtra por eliminatoria o por rivales del top 10, 15 o 20 de la UEFA y la FIFA.',
  );
}

export default function Page(props: BigGamesPageProps) {
  return <BigGamesPage {...props} locale="es" />;
}
