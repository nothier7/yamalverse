import Dribbles from './Dribbles';
import { dribblesMetadata } from './copy';

export const metadata = dribblesMetadata('en');

export default function Page() {
  return <Dribbles locale="en" />;
}
