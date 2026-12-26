import Dribbles from '../../dribbles/Dribbles';
import { dribblesMetadata } from '../../dribbles/copy';

export const metadata = dribblesMetadata('ca');

export default function Page() {
  return <Dribbles locale="ca" />;
}
