import Studio, { studioMetadata, type Props } from './Studio';

export function generateMetadata(props: Props) {
  return studioMetadata(props, 'en');
}

export default function Page(props: Props) {
  return <Studio {...props} locale="en" />;
}
