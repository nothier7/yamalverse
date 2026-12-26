import LocalizedHome, { homeMetadata } from '../localizedHome/LocalizedHome';

export const revalidate = 300;
export const metadata = homeMetadata('ca');

export default function Page() {
  return <LocalizedHome lang="ca" />;
}
