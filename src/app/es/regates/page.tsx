import Dribbles from '../../dribbles/Dribbles';
import { dribblesMetadata } from '../../dribbles/copy';

export const metadata = dribblesMetadata('es');

export default function Page() {
  return <Dribbles locale="es" />;
}
