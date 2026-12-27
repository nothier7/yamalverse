import Speed from './Speed';
import { speedMetadata, type SpeedProps } from './data';

export function generateMetadata(props: SpeedProps) {
  return speedMetadata(props, 'en');
}

export default function Page(props: SpeedProps) {
  return <Speed {...props} locale="en" />;
}
