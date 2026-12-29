import MatchdayHub, { matchdayMetadata } from '../../matchday/MatchdayHub';

export const metadata = matchdayMetadata('es');

export default function Page() {
  return <MatchdayHub lang="es" />;
}
