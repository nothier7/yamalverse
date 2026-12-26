import Shooting from './Shooting';
import { shootingMetadata, type ShootingProps } from './data';

export function generateMetadata(props: ShootingProps) {
  return shootingMetadata(props, 'en');
}

export default function Page(props: ShootingProps) {
  return <Shooting {...props} locale="en" />;
}
