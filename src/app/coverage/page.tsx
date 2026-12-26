import Dashboard, { coverageMetadata, type Props } from './Dashboard';

export const metadata = coverageMetadata('en');

export default function Page(props: Props) {
  return <Dashboard {...props} lang="en" />;
}
