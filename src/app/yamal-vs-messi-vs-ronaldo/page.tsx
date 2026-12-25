import RacePage, { type RacePageProps } from '../comparison/RacePage';
import { raceMetadata } from '../comparison/raceMetadata';

const title = 'Yamal vs Messi vs Ronaldo: Same Age & Same Games';
const description = 'Compare Lamine Yamal, Lionel Messi and Cristiano Ronaldo at the same age or after the same number of games. See goals, assists, minutes and per-90 rates.';

export function generateMetadata({ searchParams }: RacePageProps) {
  return raceMetadata({ locale: 'en', rival: 'both', title, description }, searchParams);
}

export default function Page({ searchParams }: RacePageProps) {
  return <RacePage rival="both" searchParams={searchParams} locale="en" />;
}
