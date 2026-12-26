import Pressure from '../../fouls-drawn/Pressure';
import { pressureMetadata, type PressureProps } from '../../fouls-drawn/data';

export function generateMetadata(props: PressureProps) {
  return pressureMetadata(props, 'ca');
}

export default function Page(props: PressureProps) {
  return <Pressure {...props} locale="ca" />;
}
