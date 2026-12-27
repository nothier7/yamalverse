import MovementPage from '../../movement/MovementPage';
import { movementMetadata, type MovementProps } from '../../movement/data';

export function generateMetadata(props: MovementProps) {
  return movementMetadata(props, 'pt');
}

export default function Page(props: MovementProps) {
  return <MovementPage {...props} locale="pt" />;
}
