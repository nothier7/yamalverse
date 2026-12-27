import { Explorer, explorerMetadata } from '../../stats/Explorer';

export const metadata = explorerMetadata('pt');

export default function Page() {
  return <Explorer locale="pt" />;
}
