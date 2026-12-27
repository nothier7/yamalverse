import Report, { metadataFor } from '../../teammates/Report';

export const revalidate = 300;
export const metadata = metadataFor('es');

export default function Page() {
  return <Report locale="es" />;
}
