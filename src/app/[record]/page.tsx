import RecordView, { recordMetadata } from '../competitions/RecordView';
import { RECORDS } from '../lib/competitionRecords';

export const revalidate = 300;
export const dynamicParams = false;
type Props = { params: Promise<{ record: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export function generateStaticParams() {
  return RECORDS.map(page => ({ record: page.slug }));
}

export async function generateMetadata({ params, searchParams }: Props) {
  return recordMetadata((await params).record, 'en', searchParams);
}

export default async function Page({ params }: Props) {
  return <RecordView slug={(await params).record} locale="en" />;
}
