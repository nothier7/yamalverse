import Report, { metadataFor, type TeammatePageProps } from './Report';

export const revalidate = 300;
export function generateMetadata({ searchParams }: TeammatePageProps) {
  return metadataFor('en', searchParams);
}

export default function Page({ searchParams }: TeammatePageProps) {
  return <Report locale="en" searchParams={searchParams} />;
}
