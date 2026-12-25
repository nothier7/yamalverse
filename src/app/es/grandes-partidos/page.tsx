import BigGamesPage, { type BigGamesPageProps } from '../../big-games/BigGamesPage';
import { bigGameMetadata } from '../../big-games/report';

export async function generateMetadata({ searchParams }: BigGamesPageProps) {
  return bigGameMetadata(await searchParams, 'es',
    'Lamine Yamal en grandes partidos: goles, asistencias y notas',
    'Consulta los goles, asistencias y notas de Lamine Yamal con el Barcelona y España en eliminatorias y ante los mejores rivales según la UEFA y la FIFA.',
  );
}

export default function Page(props: BigGamesPageProps) {
  return <BigGamesPage {...props} locale="es" />;
}
