import { Explorer, explorerMetadata } from '../../stats/Explorer';

export const metadata = explorerMetadata('ca');

export default function Page() {
  return <Explorer locale="ca" />;
}
