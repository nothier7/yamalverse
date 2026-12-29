import { versionedChart } from '../../lib/chartCache';
import type { Metadata } from 'next';
import { describeMatchup } from '../../lib/headToHead';
import { localeAlternates } from '../../lib/locale';
import { OPPONENT_PROFILES } from '../../lib/opponents';
import { getMatchup } from '../../lib/queries/getRecords';
import { opponentPreview, opponentTimeline } from '../../lib/opponentTimeline';
import HeadToHeadView from '../ui/HeadToHeadView';

export const revalidate = 300;
export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return OPPONENT_PROFILES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { profile, report } = await getMatchup((await params).slug);
  const { title, summary: description } = describeMatchup(profile, report);
  const url = `/opponents/${profile.slug}`;
  const images = [{ url: versionedChart(opponentPreview(profile.slug, 'en'), opponentTimeline(report.matches)), width: 1200, height: 630, alt: description }];
  return {
    title,
    description,
    alternates: localeAlternates(url, 'en'),
    openGraph: { type: 'website', locale: 'en_US', alternateLocale: 'es_ES', title, description, url, images },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

export default async function OpponentPage({ params }: Props) {
  const { profile, report } = await getMatchup((await params).slug);
  return <HeadToHeadView locale="en" profile={profile} report={report} summary={describeMatchup(profile, report).summary} />;
}
