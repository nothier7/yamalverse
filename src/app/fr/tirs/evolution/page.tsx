import Report from '../../../shooting/evolution/Report';
import { metadataFor, type Props } from '../../../shooting/evolution/data';

export function generateMetadata(props: Props) {
  return metadataFor(props, 'fr');
}

export default function Page(props: Props) {
  return <Report {...props} locale="fr" />;
}
