import RacePage, { type RacePageProps } from '../comparison/RacePage';
import { raceMetadata } from '../comparison/raceMetadata';

const title = 'Lamine Yamal vs Cristiano Ronaldo: Same Age & Same Games';
const description = 'Compare Lamine Yamal and Cristiano Ronaldo at the same age or after the same number of games. See goals, assists, minutes and milestones for club and country.';

export function generateMetadata({ searchParams }: RacePageProps) {
  return raceMetadata({ locale: 'en', rival: 'ronaldo', title, description }, searchParams);
}

export default function Page({ searchParams }: RacePageProps) {
  return <RacePage rival="ronaldo" searchParams={searchParams} locale="en" />;
}
