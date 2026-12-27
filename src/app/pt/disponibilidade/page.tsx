import Availability, { metadataFor, type Props } from '../../availability/Availability';

export const metadata = metadataFor('pt');

export default function Page(props: Props) {
  return <Availability {...props} lang="pt" />;
}
