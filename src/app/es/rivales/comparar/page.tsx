import { comparisonMetadata, type Props } from '../../../opponents/compare/data';
import Comparison from '../../../opponents/compare/Comparison';

export function generateMetadata(props: Props) {
  return comparisonMetadata(props, 'es');
}

export default function Page(props: Props) {
  return <Comparison {...props} locale="es" />;
}
