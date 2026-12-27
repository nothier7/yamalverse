import Chemistry, { metadataFor, type Props } from '../../chemistry/Chemistry';

export function generateMetadata(props: Props) {
  return metadataFor(props, 'pt');
}

export default function Page(props: Props) {
  return <Chemistry {...props} locale="pt" />;
}
