import { bigGameMetadata } from './report';
import BigGamesPage, { type BigGamesPageProps } from './BigGamesPage';

const title = 'Lamine Yamal vs Big Teams: Goals, Assists & Ratings';
const description = 'Compare Lamine Yamal’s goals, assists and ratings against top-ranked opponents and in knockout matches for Barcelona and Spain.';

export async function generateMetadata({ searchParams }: BigGamesPageProps) {
  return bigGameMetadata(await searchParams, 'en', title, description);
}

export default function Page(props: BigGamesPageProps) {
  return <BigGamesPage {...props} locale="en" />;
}
