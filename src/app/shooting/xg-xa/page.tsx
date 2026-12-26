import Expected from './Expected';
import { expectedMetadata, type Props } from './data';

export function generateMetadata(props: Props) {
  return expectedMetadata(props, 'en');
}

export default function Page(props: Props) {
  return <Expected {...props} locale="en" />;
}
