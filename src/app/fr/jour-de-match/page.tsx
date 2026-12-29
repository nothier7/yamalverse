import MatchdayHub, { matchdayMetadata } from '../../matchday/MatchdayHub';

export const metadata = matchdayMetadata('fr');

export default function Page() {
  return <MatchdayHub lang="fr" />;
}
