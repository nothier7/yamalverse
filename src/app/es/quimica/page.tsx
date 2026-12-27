import Chemistry, { metadataFor, type Props } from '../../chemistry/Chemistry';

export function generateMetadata(props: Props) {
  return metadataFor(props, 'es');
}

export default function Page(props: Props) {
  return <Chemistry {...props} locale="es" />;
}
