import Chemistry, { metadataFor, type Props } from './Chemistry';

export function generateMetadata(props: Props) {
  return metadataFor(props, 'en');
}

export default function Page(props: Props) {
  return <Chemistry {...props} locale="en" />;
}
