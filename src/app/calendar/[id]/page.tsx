import Matchday, { fixtureMetadata, type FixtureProps } from '../Matchday';

export function generateMetadata(props: FixtureProps) {
  return fixtureMetadata(props, 'en');
}

export default function Page(props: FixtureProps) {
  return <Matchday {...props} lang="en" />;
}
