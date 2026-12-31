import BigGamesPage, { type BigGamesPageProps } from '../../big-games/BigGamesPage';
import { bigGameMetadata } from '../../big-games/report';

export async function generateMetadata({ searchParams }: BigGamesPageProps) {
  return bigGameMetadata(await searchParams, 'fr',
    'Lamine Yamal dans les grands matchs : buts, passes et notes',
    'Comparez les buts, passes décisives et notes de Lamine Yamal par saison, en phase à élimination directe ou face au top 10, 15 ou 20 de l’UEFA et de la FIFA.',
  );
}

export default function Page(props: BigGamesPageProps) {
  return <BigGamesPage {...props} locale="fr" />;
}
