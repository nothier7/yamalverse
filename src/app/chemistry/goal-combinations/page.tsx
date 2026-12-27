import Report from './Report';
import { metadataFor, type Props } from './data';

export function generateMetadata(props: Props) {
  return metadataFor(props, 'en');
}

export default function Page(props: Props) {
  return <Report {...props} locale="en" />;
}
