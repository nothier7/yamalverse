import Report, { metadataFor, type ChancePageProps } from '../../chance-creation/Report';

export const revalidate = 300;

export function generateMetadata({ searchParams }: ChancePageProps) {
  return metadataFor('pt', searchParams);
}

export default function Page({ searchParams }: ChancePageProps) {
  return <Report locale="pt" searchParams={searchParams} />;
}
