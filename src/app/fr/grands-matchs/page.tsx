import BigGamesPage, { type BigGamesPageProps } from '../../big-games/BigGamesPage';
import { bigGameMetadata } from '../../big-games/report';

export async function generateMetadata({ searchParams }: BigGamesPageProps) {
  return bigGameMetadata(await searchParams, 'fr',
    'Lamine Yamal dans les grands matchs : buts, passes et notes',
    'Comparez les buts, les passes décisives et les notes de Lamine Yamal avec le Barça et l’Espagne face aux meilleures équipes et en phase à élimination directe.',
  );
}

export default function Page(props: BigGamesPageProps) {
  return <BigGamesPage {...props} locale="fr" />;
}
