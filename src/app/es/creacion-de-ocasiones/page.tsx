import Report, { metadataFor, type ChancePageProps } from '../../chance-creation/Report';

export const revalidate = 300;

export function generateMetadata({ searchParams }: ChancePageProps) {
  return metadataFor('es', searchParams);
}

export default function Page({ searchParams }: ChancePageProps) {
  return <Report locale="es" searchParams={searchParams} />;
}
