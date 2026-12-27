import { notFound } from 'next/navigation';
import RecordView, { recordMetadata } from '../../competitions/RecordView';
import { RECORDS } from '../../lib/competitionRecords';
import { localeAlternates } from '../../lib/locale';

export const revalidate = 300;
export const dynamicParams = false;
type Props = { params: Promise<{ record: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const routes = RECORDS.map(page => ({
  slug: page.slug,
  record: localeAlternates('/' + page.slug, 'es').canonical.slice('/es/'.length),
}));

export function generateStaticParams() {
  return routes.map(({ record }) => ({ record }));
}

function recordSlug(record: string) {
  return routes.find(route => route.record === record)?.slug ?? notFound();
}

export async function generateMetadata({ params, searchParams }: Props) {
  return recordMetadata(recordSlug((await params).record), 'es', searchParams);
}

export default async function Page({ params }: Props) {
  return <RecordView slug={recordSlug((await params).record)} locale="es" />;
}
