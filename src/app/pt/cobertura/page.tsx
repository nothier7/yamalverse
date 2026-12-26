import Dashboard, { coverageMetadata, type Props } from '../../coverage/Dashboard';

export const metadata = coverageMetadata('pt');

export default function Page(props: Props) {
  return <Dashboard {...props} lang="pt" />;
}
