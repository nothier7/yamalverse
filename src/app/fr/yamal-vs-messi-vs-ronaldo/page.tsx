import RacePage, { type RacePageProps } from '../../comparison/RacePage';
import { raceMetadata } from '../../comparison/raceMetadata';

const title = 'Yamal vs Messi vs Ronaldo : à âge égal ou à nombre de matchs égal';
const description = 'Comparez les buts, les passes décisives et les minutes de jeu de Lamine Yamal, Lionel Messi et Cristiano Ronaldo à âge égal ou après le même nombre de matchs en club et en sélection.';

export function generateMetadata({ searchParams }: RacePageProps) {
  return raceMetadata({ locale: 'fr', rival: 'both', title, description }, searchParams);
}

export default function Page({ searchParams }: RacePageProps) {
  return <RacePage rival="both" searchParams={searchParams} locale="fr" />;
}
