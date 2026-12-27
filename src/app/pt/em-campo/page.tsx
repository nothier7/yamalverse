import Report from '../../on-off/Report';
import { metadataFor, type Props } from '../../on-off/data';

export function generateMetadata(props: Props) {
  return metadataFor(props, 'pt');
}

export default function Page(props: Props) {
  return <Report {...props} locale="pt" />;
}
