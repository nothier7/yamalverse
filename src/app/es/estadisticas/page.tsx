import { Explorer, explorerMetadata } from '../../stats/Explorer';

export const metadata = explorerMetadata('es');

export default function Page() {
  return <Explorer locale="es" />;
}
