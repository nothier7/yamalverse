import MatchdayHub, { matchdayMetadata } from '../../matchday/MatchdayHub';

export const metadata = matchdayMetadata('pt');

export default function Page() {
  return <MatchdayHub lang="pt" />;
}
