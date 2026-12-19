import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { STORIES, europeanAnalysis, finalsAnalysis } from '../../lib/insights';
import { formatMatchDate, matchHref } from '../../lib/matchSummary';
import { getStoryRecord } from '../../lib/queries/getRecords';
import { recordSummary, scoringLine, type RecordMatch } from '../../lib/competitionRecords';
import { competitionLabel } from '../../lib/progression';
import { SITE_ORIGIN } from '../../lib/siteOrigin';
import Comparison from '../Comparison';
import ClasicoStory from '../ClasicoStory';

export const revalidate = 300;
export const dynamicParams = false;
type Props = { params: Promise<{ story: string }> };

export function generateStaticParams() {
  return STORIES.map(item => ({ story: item.slug }));
}

async function storyFor({ params }: Props) {
  const { story } = await params;
  const entry = STORIES.find(item => item.slug === story);
  if (!entry) notFound();
  return entry;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug, title, deck: description } = await storyFor(props);
  const url = '/insights/' + slug;
  const images = ['/og-image.jpeg'];
  return { title, description, alternates: { canonical: url },
    openGraph: { type: 'article', title, description, url, images },
    twitter: { card: 'summary_large_image', title, description, images } };
}

const link = 'text-indigo-200 underline decoration-indigo-300/50 underline-offset-4 hover:decoration-current';
const heading = 'mt-9 mb-3 text-2xl font-semibold leading-tight tracking-tight text-white';

function FinalsStory({ matches }: { matches: RecordMatch[] }) {
  const { totals, results } = recordSummary(matches);
  const { known, involved, teams } = finalsAnalysis(matches);
  const standout = involved.slice().sort((a, b) =>
    (b.goals ?? 0) + (b.assists ?? 0) - (a.goals ?? 0) - (a.assists ?? 0))[0];
  const others = involved.filter(match => match.id !== standout?.id);
  return (
    <>
      <p>Lamine Yamal has {scoringLine(totals)} in finals. How many different finals did he score or assist in?
        {' '}<strong className="text-white">{involved.length} of the {known}</strong> with both stats recorded.
        {known < matches.length && ` Another ${matches.length - known} have incomplete records.`}</p>
      {standout && (
        <p className="mt-5">
          Take the <Link className={link} href={matchHref(standout.id)}>{competitionLabel(standout.competition ?? '')} final against {standout.opponent}</Link> on {formatMatchDate(standout.date, 'full')}.
          {' '}Yamal {[
            standout.goals ? `scored ${standout.goals} ${standout.goals === 1 ? 'goal' : 'goals'}` : '',
            standout.assists ? `set up ${standout.assists} ${standout.assists === 1 ? 'goal' : 'goals'}` : '',
          ].filter(Boolean).join(' and ')}.
          {' '}That performance adds {(standout.goals ?? 0) + (standout.assists ?? 0)} to his G+A total, but only one to the number of finals in which he contributed.
        </p>
      )}
      <h2 className={heading}>Two shirts, different samples</h2>
      <p>Switch to per 90 to account for time on the pitch. In a sample this small, one extra-time appearance can change the comparison considerably.</p>
      <Comparison kind="finals" data={teams} />
      <h2 className={heading}>What the scoreline leaves out</h2>
      <p>His teams won {results.wins} of these {totals.appearances} finals. That’s a different question from how often he was directly involved in a goal. A penalty shootout can decide the first without changing the second.</p>
      {others.length > 0 && <>
        <p className="mt-5">Here are the other finals in which he scored or assisted:</p>
        <ul className="mt-3 divide-y divide-white/10 text-base">
          {others.map(row => <li key={row.id}>
            <Link className="flex items-center justify-between gap-3 py-3 text-indigo-200 hover:underline" href={matchHref(row.id)}>
              <span>{row.year} · {competitionLabel(row.competition ?? '')} vs {row.opponent}</span>
              <span className="shrink-0 tabular-nums">{row.goals} G · {row.assists} A →</span>
            </Link>
          </li>)}
        </ul>
      </>}
      <p className="mt-5">The <Link className={link} href="/honours">trophy cabinet</Link> also includes league wins. A league title doesn’t require a final, so that total won’t tell you how many finals he played.</p>
    </>
  );
}

function EuropeStory({ matches }: { matches: RecordMatch[] }) {
  const data = europeanAnalysis(matches);
  const [early, late] = data.all;
  const [pairedEarly, pairedLate] = data.paired;
  const comparison = (a: number, b: number) => a.toFixed(2) === b.toFixed(2) ? 'the same as' : a > b ? 'higher than' : 'lower than';
  return (
    <>
      <p>In the Champions League, Lamine Yamal has {scoringLine(late)} in the knockouts, compared with {scoringLine(early)} in the group and league phases.</p>
      {late.scoring !== null && early.scoring !== null && (
        <p className="mt-5">Count goals per 90 minutes and his knockout scoring rate is <strong className="text-white">{late.scoring.toFixed(2)}</strong>, {comparison(late.scoring, early.scoring)} his earlier-round rate of {early.scoring.toFixed(2)}.
          {late.creating !== null && early.creating !== null && ` For assists, the knockout rate is ${late.creating.toFixed(2)}, ${comparison(late.creating, early.creating)} the earlier figure of ${early.creating.toFixed(2)}.`}</p>
      )}
      {late.per90 !== null && early.per90 !== null && (
        <p className="mt-5">Put goals and assists together and he has {late.per90.toFixed(2)} contributions per 90 in the knockouts and {early.per90.toFixed(2)} in the earlier rounds. But those numbers don’t necessarily cover the same seasons.</p>
      )}
      <Comparison kind="europe" data={data} />
      <h2 className={heading}>Which seasons are we comparing?</h2>
      <p>Every Champions League run starts before the knockout rounds. A season can add goals and minutes to the first bar for months before it adds anything to the second.</p>
      {pairedLate.per90 !== null && pairedEarly.per90 !== null && (
        <p className="mt-5">Keep only seasons in which Yamal played both phases. Across those {data.seasons.length} seasons, his knockout output is <strong className="text-white">{pairedLate.per90.toFixed(2)} G+A per 90</strong>, {comparison(pairedLate.per90, pairedEarly.per90)} the {pairedEarly.per90.toFixed(2)} he recorded in those same seasons before the knockouts.</p>
      )}
      {early.appearances > pairedEarly.appearances && pairedEarly.appearances > 0 && early.contributions !== null && pairedEarly.contributions !== null && (
        <p className="mt-5">That comparison leaves out {early.appearances - pairedEarly.appearances} early-round appearances with {early.contributions - pairedEarly.contributions} goals and assists combined. They count towards his career record, but there’s no knockout appearance from the same season to compare them with.</p>
      )}
      <h2 className={heading}>Four chances, no assists</h2>
      <p>Assists depend on a teammate finishing the move. In the <Link href="/matches/305" className={link}>April 2026 second leg against Atlético Madrid</Link>, Yamal created four big chances and finished without an assist. He also scored. A goals-only comparison would pick up his finish and miss all four chances.</p>
      <p className="mt-5">That’s why the chart separates goals and assists. It also counts each leg as a match, regardless of who advanced. It can tell us how often he contributed directly, but it can’t isolate the effect of pressure, opponents or tactics.</p>
      {data.excluded > 0 && <p className="mt-4 text-sm">Excluded from the comparison: {data.excluded} appearances without a recognized phase.</p>}
    </>
  );
}

export default async function Article(props: Props) {
  const story = await storyFor(props);
  const { matches, name } = await getStoryRecord(story);
  const schema = {
    '@context': 'https://schema.org', '@type': 'Article', headline: story.title, description: story.deck,
    mainEntityOfPage: SITE_ORIGIN + '/insights/' + story.slug, image: SITE_ORIGIN + '/og-image.jpeg',
    author: { '@type': 'Organization', name: 'Yamalverse', url: SITE_ORIGIN },
  };
  return (
    <main className="mx-auto max-w-3xl px-5 py-8 text-white sm:px-10 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      <article>
        <header className="mb-7 border-b border-white/20 pb-6">
          <Link className="text-sm font-medium text-indigo-200 hover:underline" href="/insights">← All insights</Link>
          <p className="mt-8 text-xs font-semibold uppercase tracking-[0.15em] text-indigo-200">{story.section}</p>
          <h1 className="mt-3 text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{story.title}</h1>
          <p className="mt-5 text-sm text-slate-300">By Yamalverse · Match data through <time dateTime={matches[0].date}>{formatMatchDate(matches[0].date, 'full')}</time></p>
        </header>
        <div className="text-base leading-7 text-slate-200 sm:text-lg sm:leading-8">
          {story.slug === 'el-clasico' && <ClasicoStory matches={matches} />}
          {story.slug === 'finals' && <FinalsStory matches={matches} />}
          {story.slug === 'champions-league-knockouts' && <EuropeStory matches={matches} />}
        </div>
        <footer className="mt-9 border-y border-white/20 py-5 text-sm leading-6 text-slate-300">
          <Link className="font-semibold text-indigo-200 hover:underline" href={'/' + story.record}>Explore the full {name} record →</Link>
          <p className="mt-2">Figures update from the Yamalverse match archive. Rates use total minutes, including extra time. <Link className={link} href="/methodology">Sources and definitions</Link></p>
        </footer>
      </article>
      {STORIES.filter(item => item.slug !== story.slug).map(item => (
        <Link href={'/insights/' + item.slug} key={item.slug} className="mt-7 block text-xl font-semibold tracking-tight hover:underline">
          <span className="mb-2 block font-sans text-xs font-medium uppercase tracking-widest text-indigo-200">Read next</span>
          {item.title} →
        </Link>
      ))}
    </main>
  );
}
