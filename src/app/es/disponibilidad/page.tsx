import Availability, { metadataFor, type Props } from '../../availability/Availability';

export const metadata = metadataFor('es');

export default function Page(props: Props) {
  return <Availability {...props} lang="es" />;
}
