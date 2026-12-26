import Dashboard, { coverageMetadata, type Props } from '../../coverage/Dashboard';

export const metadata = coverageMetadata('ca');

export default function Page(props: Props) {
  return <Dashboard {...props} lang="ca" />;
}
