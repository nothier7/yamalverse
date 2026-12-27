import MovementPage from './MovementPage';
import { movementMetadata, type MovementProps } from './data';

export function generateMetadata(props: MovementProps) {
  return movementMetadata(props, 'en');
}

export default function Page(props: MovementProps) {
  return <MovementPage {...props} locale="en" />;
}
