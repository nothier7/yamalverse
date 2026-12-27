import { Explorer, explorerMetadata } from '../../stats/Explorer';

export const metadata = explorerMetadata('fr');

export default function Page() {
  return <Explorer locale="fr" />;
}
