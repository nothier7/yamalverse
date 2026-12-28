import Report, { metadataFor, type TeammatePageProps } from '../../teammates/Report';

export const revalidate = 300;
export function generateMetadata({ searchParams }: TeammatePageProps) {
  return metadataFor('ca', searchParams);
}

export default function Page({ searchParams }: TeammatePageProps) {
  return <Report locale="ca" searchParams={searchParams} />;
}
