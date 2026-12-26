import LocalizedHome, { homeMetadata } from '../localizedHome/LocalizedHome';

export const revalidate = 300;
export const metadata = homeMetadata('pt');

export default function Page() {
  return <LocalizedHome lang="pt" />;
}
