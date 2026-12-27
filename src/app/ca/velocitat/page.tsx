import Speed from '../../speed/Speed';
import { speedMetadata, type SpeedProps } from '../../speed/data';

export function generateMetadata(props: SpeedProps) {
  return speedMetadata(props, 'ca');
}

export default function Page(props: SpeedProps) {
  return <Speed {...props} locale="ca" />;
}
