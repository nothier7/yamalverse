import RacePage, { type RacePageProps } from '../comparison/RacePage';
import { raceMetadata } from '../comparison/raceMetadata';

const title = 'Lamine Yamal vs Lionel Messi: Same Age & Same Games';
const description = 'Compare Yamal and Messi at the exact same age or after the same number of matches. Explore goals, assists, playing time and milestones for Barça and country.';

export function generateMetadata({ searchParams }: RacePageProps) {
  return raceMetadata({ locale: 'en', rival: 'messi', title, description }, searchParams);
}

export default function Page({ searchParams }: RacePageProps) {
  return <RacePage rival="messi" searchParams={searchParams} locale="en" />;
}
