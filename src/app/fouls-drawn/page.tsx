import Pressure from './Pressure';
import { pressureMetadata, type PressureProps } from './data';

export function generateMetadata(props: PressureProps) {
  return pressureMetadata(props, 'en');
}

export default function Page(props: PressureProps) {
  return <Pressure {...props} locale="en" />;
}
