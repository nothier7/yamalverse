import Finishing from '../../finishing/Finishing';
import { finishingMetadata, type Props } from '../../finishing/data';

export function generateMetadata(props: Props) {
  return finishingMetadata(props, 'ca');
}

export default function Page(props: Props) {
  return <Finishing {...props} locale="ca" />;
}
