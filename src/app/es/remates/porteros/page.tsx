import Report from '../../../shooting/goalkeepers/Report';
import { metadataFor, type Props } from '../../../shooting/goalkeepers/data';

export function generateMetadata(props: Props) {
  return metadataFor(props, 'es');
}

export default function Page(props: Props) {
  return <Report {...props} locale="es" />;
}
