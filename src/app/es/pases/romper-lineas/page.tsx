import Report from '../../../passing/line-breaking/Report';
import { metadataFor, type Props } from '../../../passing/line-breaking/data';

export function generateMetadata(props: Props) {
  return metadataFor(props, 'es');
}

export default function Page(props: Props) {
  return <Report {...props} locale="es" />;
}
