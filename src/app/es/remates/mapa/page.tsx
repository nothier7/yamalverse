import Explorer from '../../../shot-map/Explorer';
import { metadataFor, type Props } from '../../../shot-map/data';

export function generateMetadata(props: Props) {
  return metadataFor(props, 'es');
}

export default function Page(props: Props) {
  return <Explorer {...props} locale="es" />;
}
