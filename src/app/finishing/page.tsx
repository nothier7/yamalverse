import Finishing from './Finishing';
import { finishingMetadata, type Props } from './data';

export function generateMetadata(props: Props) {
  return finishingMetadata(props, 'en');
}

export default function Page(props: Props) {
  return <Finishing {...props} locale="en" />;
}
