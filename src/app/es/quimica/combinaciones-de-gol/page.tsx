import Report from '../../../chemistry/goal-combinations/Report';
import { metadataFor, type Props } from '../../../chemistry/goal-combinations/data';

export function generateMetadata(props: Props) {
  return metadataFor(props, 'es');
}

export default function Page(props: Props) {
  return <Report {...props} locale="es" />;
}
