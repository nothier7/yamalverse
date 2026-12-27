import ThreatPage from './ThreatPage';
import { metadataFor, type Props } from './data';

export function generateMetadata(props: Props) {
  return metadataFor(props, 'en');
}

export default function Page(props: Props) {
  return <ThreatPage {...props} lang="en" />;
}
