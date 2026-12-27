import Availability, { metadataFor, type Props } from './Availability';

export const metadata = metadataFor('en');

export default function Page(props: Props) {
  return <Availability {...props} lang="en" />;
}
