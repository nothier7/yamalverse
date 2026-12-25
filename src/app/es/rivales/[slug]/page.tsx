import { notFound } from 'next/navigation';
import { describeMatchupEs } from '../../../lib/headToHead';
import { spanishPath } from '../../../lib/locale';
import { OPPONENT_PROFILES } from '../../../lib/opponents';
import { getMatchup } from '../../../lib/queries/getRecords';
import HeadToHeadView from '../../../opponents/ui/HeadToHeadView';
import { spanishMetadata } from '../../metadata';

export const revalidate = 300;
export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return OPPONENT_PROFILES.flatMap(({ slug }) => {
    const path = spanishPath('/opponents/' + slug);
    return path ? [{ slug: path.slice('/es/rivales/'.length) }] : [];
  });
}

async function matchup({ params }: Props) {
  const { slug } = await params;
  const profile = OPPONENT_PROFILES.find(item => spanishPath('/opponents/' + item.slug) === '/es/rivales/' + slug);
  if (!profile) notFound();
  const { report } = await getMatchup(profile.slug);
  return { profile, report, ...describeMatchupEs(profile, report.totals) };
}

export async function generateMetadata(props: Props) {
  const { profile, title, description } = await matchup(props);
  return spanishMetadata('/opponents/' + profile.slug, title, description);
}

export default async function RivalPage(props: Props) {
  const { profile, report, summary } = await matchup(props);
  return <HeadToHeadView locale="es" profile={profile} report={report} summary={summary} />;
}
