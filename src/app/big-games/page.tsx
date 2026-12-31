import { bigGameMetadata } from './report';
import BigGamesPage, { type BigGamesPageProps } from './BigGamesPage';

const title = 'Lamine Yamal vs Big Teams: Goals, Assists & Ratings';
const description = 'Compare Lamine Yamal’s big-game stats by season. See goals, assists and ratings by knockout round or against teams in the UEFA and FIFA top 10, 15 or 20.';

export async function generateMetadata({ searchParams }: BigGamesPageProps) {
  return bigGameMetadata(await searchParams, 'en', title, description);
}

export default function Page(props: BigGamesPageProps) {
  return <BigGamesPage {...props} locale="en" />;
}
