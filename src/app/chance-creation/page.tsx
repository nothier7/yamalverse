import Report, { metadataFor, type ChancePageProps } from './Report';

export const revalidate = 300;

export function generateMetadata({ searchParams }: ChancePageProps) {
  return metadataFor('en', searchParams);
}

export default function Page({ searchParams }: ChancePageProps) {
  return <Report locale="en" searchParams={searchParams} />;
}
