import Expected from '../../../shooting/xg-xa/Expected';
import { expectedMetadata, type Props } from '../../../shooting/xg-xa/data';

export function generateMetadata(props: Props) {
  return expectedMetadata(props, 'es');
}

export default function Page(props: Props) {
  return <Expected {...props} locale="es" />;
}
