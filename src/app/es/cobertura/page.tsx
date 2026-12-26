import Dashboard, { coverageMetadata, type Props } from '../../coverage/Dashboard';

export const metadata = coverageMetadata('es');

export default function Page(props: Props) {
  return <Dashboard {...props} lang="es" />;
}
