import Studio, { studioMetadata, type Props } from '../../stat-cards/Studio';

export function generateMetadata(props: Props) {
  return studioMetadata(props, 'ca');
}

export default function Page(props: Props) {
  return <Studio {...props} locale="ca" />;
}
