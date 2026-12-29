import MatchdayHub, { matchdayMetadata } from './MatchdayHub';

export const metadata = matchdayMetadata('en');

export default function Page() {
  return <MatchdayHub lang="en" />;
}
