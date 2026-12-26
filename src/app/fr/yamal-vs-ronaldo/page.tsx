import RacePage, { type RacePageProps } from '../../comparison/RacePage';
import { raceMetadata } from '../../comparison/raceMetadata';

const title = 'Lamine Yamal vs Cristiano Ronaldo : à âge égal ou à nombre de matchs égal';
const description = 'Comparez les buts, les passes décisives et les minutes de jeu de Lamine Yamal et Cristiano Ronaldo à âge égal ou après le même nombre de matchs en club et en sélection.';

export function generateMetadata({ searchParams }: RacePageProps) {
  return raceMetadata({ locale: 'fr', rival: 'ronaldo', title, description }, searchParams);
}

export default function Page({ searchParams }: RacePageProps) {
  return <RacePage rival="ronaldo" searchParams={searchParams} locale="fr" />;
}
