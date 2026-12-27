import Chemistry, { metadataFor, type Props } from '../../chemistry/Chemistry';

export function generateMetadata(props: Props) {
  return metadataFor(props, 'ca');
}

export default function Page(props: Props) {
  return <Chemistry {...props} locale="ca" />;
}
