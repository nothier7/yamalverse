import Report, { metadataFor } from './Report';

export const revalidate = 300;
export const metadata = metadataFor('en');

export default function Page() {
  return <Report locale="en" />;
}
