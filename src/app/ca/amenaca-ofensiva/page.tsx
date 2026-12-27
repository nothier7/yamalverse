import ThreatPage from '../../attacking-threat/ThreatPage';
import { metadataFor, type Props } from '../../attacking-threat/data';

export function generateMetadata(props: Props) {
  return metadataFor(props, 'ca');
}

export default function Page(props: Props) {
  return <ThreatPage {...props} lang="ca" />;
}
