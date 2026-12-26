import BigGamesPage, { type BigGamesPageProps } from '../../big-games/BigGamesPage';
import { bigGameMetadata } from '../../big-games/report';

export async function generateMetadata({ searchParams }: BigGamesPageProps) {
  return bigGameMetadata(await searchParams, 'ca',
    'Lamine Yamal en grans partits: gols, assistències i notes',
    'Compara els gols, les assistències i les notes de Lamine Yamal amb el Barça i Espanya en eliminatòries i contra els millors rivals segons la UEFA i la FIFA.',
  );
}

export default function Page(props: BigGamesPageProps) {
  return <BigGamesPage {...props} locale="ca" />;
}
