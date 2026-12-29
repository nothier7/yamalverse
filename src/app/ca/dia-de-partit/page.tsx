import MatchdayHub, { matchdayMetadata } from '../../matchday/MatchdayHub';

export const metadata = matchdayMetadata('ca');

export default function Page() {
  return <MatchdayHub lang="ca" />;
}
