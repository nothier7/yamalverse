import Report from '../../../big-games/clutch/Report';
import { metadataFor, type Props } from '../../../big-games/clutch/data';

export function generateMetadata(props: Props) {
  return metadataFor(props, 'ca');
}

export default function Page(props: Props) {
  return <Report {...props} locale="ca" />;
}
