import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { buildHeadToHead, type HeadToHead } from '../../lib/headToHead';
import { OPPONENT_PROFILES, type OpponentProfile } from '../../lib/opponents';
import { getMatchLog } from '../../lib/queries/getMatchLog';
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

const loadMatchup = cache(async (slug: string) => {
  const profile = OPPONENT_PROFILES.find((item) => item.slug === slug);
  if (!profile) notFound();
  const matches = await getMatchLog();
  if (matches === null) throw new Error('Opponent match log unavailable');
  const report = buildHeadToHead(profile, matches);
  if (!report) throw new Error(`No match history found for ${slug}`);
  return { profile, report, summary: describeRecord(profile, report.totals) };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { profile, summary, report } = await loadMatchup((await params).slug);
  const { appearances, goals, assists } = report.totals;
  const stats = goals === null || assists === null ? 'Match history' : `${goals}G, ${assists}A in ${appearances} games`;
  const title = `Lamine Yamal vs ${profile.name}: ${stats}`;
  const description = `${summary} See every score, rating and contribution by ${profile.type === 'Club' ? 'season' : 'year'}.`;
  const url = `/opponents/${profile.slug}`;
  const images = ['/og-image.jpeg'];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: 'website', title, description, url, images },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

export default async function OpponentPage({ params }: Props) {
  const matchup = await loadMatchup((await params).slug);
  return <HeadToHeadView {...matchup} />;
}
