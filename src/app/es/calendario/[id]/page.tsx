import Matchday, { fixtureMetadata, type FixtureProps } from '../../../calendar/Matchday';

export function generateMetadata(props: FixtureProps) {
  return fixtureMetadata(props, 'es');
}

export default function Page(props: FixtureProps) {
  return <Matchday {...props} lang="es" />;
}
