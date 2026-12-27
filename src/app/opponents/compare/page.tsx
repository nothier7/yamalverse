import { comparisonMetadata, type Props } from './data';
import Comparison from './Comparison';

export function generateMetadata(props: Props) {
  return comparisonMetadata(props, 'en');
}

export default function Page(props: Props) {
  return <Comparison {...props} locale="en" />;
}
