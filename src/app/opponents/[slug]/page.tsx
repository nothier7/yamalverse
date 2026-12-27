import { versionedChart } from '../../lib/chartCache';
import type { Metadata } from 'next';
import type { HeadToHead } from '../../lib/headToHead';
import { localeAlternates } from '../../lib/locale';
import { OPPONENT_PROFILES, type OpponentProfile } from '../../lib/opponents';
import { getMatchup } from '../../lib/queries/getRecords';
import { opponentPreview, opponentTimeline } from '../../lib/opponentTimeline';
import HeadToHeadView from '../ui/HeadToHeadView';

export const revalidate = 300;
export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return OPPONENT_PROFILES.map(({ slug }) => ({ slug }));
}

function describeRecord(profile: OpponentProfile, { appearances, goals, assists }: HeadToHead['totals']) {
  const team = profile.type === 'Club' ? 'Barcelona' : 'Spain';
  const opponent = profile.slug === 'psg' ? 'Paris Saint-Germain (PSG)' : profile.name;
  if (goals === null || assists === null) {
    return `See Lamine Yamal’s match history for ${team} against ${opponent}, including recorded goals, assists and ratings.`;
  }
  const scoring = `${goals} ${goals === 1 ? 'goal' : 'goals'} and ${assists} ${assists === 1 ? 'assist' : 'assists'}`;
  const games = `${appearances} ${appearances === 1 ? 'appearance' : 'appearances'}`;
  return `Lamine Yamal has ${scoring} in ${games} for ${team} against ${opponent}.`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { profile, report } = await getMatchup((await params).slug);
  const summary = describeRecord(profile, report.totals);
  const { appearances, goals, assists } = report.totals;
  const stats = goals === null || assists === null ? 'Match history' : `${goals}G, ${assists}A in ${appearances} games`;
  const clasico = profile.slug === 'real-madrid';
  const title = `Lamine Yamal vs ${profile.name}: ${stats}` + (clasico ? ' · El Clásico' : '');
  const description = clasico
    ? `${summary} Compare El Clásico goals, assists and ratings in La Liga and finals.`
    : `${summary} See every score, rating and contribution by ${profile.type === 'Club' ? 'season' : 'year'}.`;
  const url = `/opponents/${profile.slug}`;
  const images = [{ url: versionedChart(opponentPreview(profile.slug, 'en'), opponentTimeline(report.matches)), width: 1200, height: 630, alt: summary }];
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
  return <HeadToHeadView locale="en" profile={profile} report={report} summary={describeRecord(profile, report.totals)} />;
}
