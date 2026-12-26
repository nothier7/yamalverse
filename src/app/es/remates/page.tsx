import Shooting from '../../shooting/Shooting';
import { shootingMetadata, type ShootingProps } from '../../shooting/data';

export function generateMetadata(props: ShootingProps) {
  return shootingMetadata(props, 'es');
}

export default function Page(props: ShootingProps) {
  return <Shooting {...props} locale="es" />;
}
