import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import RecordOverview from '../../components/RecordOverview';
import TeamCrest from '../../components/TeamCrest';
import { recordSummary, scoringLine, stageLabel, type RecordMatch } from '../../lib/competitionRecords';
import { formatMatchDate, matchHref } from '../../lib/matchSummary';
import { profileForOpponent } from '../../lib/opponents';
import { competitionLabel } from '../../lib/progression';
import { getRecordArchive } from '../../lib/queries/getRecords';
import { buildSeasonArchive } from '../../lib/seasonArchive';
import { summarizeCompetitions, teamMatchesHref } from '../../lib/teamStats';
import { OpponentMatchRow } from '../../opponents/ui/OpponentHistory';
import { seasonMetadata } from '../metadata';
import SeasonTable, { textLink } from '../SeasonTable';

export const revalidate = 300;
type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return buildSeasonArchive(await getRecordArchive()).map(({ slug }) => ({ slug }));
}

const getSeason = cache(async (slug: string) => {
  if (!/^(?:\d{4}-\d{2}|spain-\d{4})$/.test(slug)) notFound();
  const archive = buildSeasonArchive(await getRecordArchive());
  const season = archive.find(period => period.slug === slug);
  if (!season) notFound();
  return { season, periods: archive.filter(period => period.scope === season.scope) };
});

export async function generateMetadata({ params }: Props) {
  const { season } = await getSeason((await params).slug);
  const { slug, label, team, totals } = season;
  return seasonMetadata({
    title: `Lamine Yamal ${label} Stats for ${team}: Goals & Assists`,
    description: `Lamine Yamal has ${scoringLine(totals)} for ${team} in ${label}. See his minutes, ratings and results by competition and match.`,
    url: `/seasons/${slug}`,
  });
}

function opponentName(match: RecordMatch) {
  return match.opponent ? profileForOpponent(match.opponent, match.type)?.name ?? match.opponent : 'Unknown opponent';
}

function Firsts({ matches }: { matches: RecordMatch[] }) {
  const chronological = matches.slice().reverse();
  const highlights = [
    { label: 'First appearance', match: chronological[0] },
    { label: 'First goal', match: chronological.find(row => row.goals) },
    { label: 'First assist', match: chronological.find(row => row.assists) },
  ];
  return (
    <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
      {highlights.map(({ label, match }) => match && (
        <div key={label}>
          <dt className="text-xs text-slate-300">{label}</dt>
          <dd>
            <Link href={matchHref(match.id)} prefetch={false} className={`inline-block py-1 text-sm ${textLink}`}>
              {formatMatchDate(match.date, 'full')} · vs {opponentName(match)} →
            </Link>
          </dd>
        </div>
      ))}
    </dl>
  );
}

export default async function SeasonPage({ params }: Props) {
  const { season, periods } = await getSeason((await params).slug);
  const { scope, team, label, matches, totals } = season;
  const club = scope === 'Club';
  const competitions = summarizeCompetitions(matches);
  const unit = club ? 'season' : 'calendar year';
  const compare = new URLSearchParams({ view: 'compare', [club ? 'season' : 'year']: label });

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-6 sm:px-6 sm:pt-9">
      <nav aria-label={`${team} stats by ${unit}`} className="mb-5 flex flex-wrap items-center gap-x-5 text-sm">
        <Link href="/seasons" className={`py-2 sm:me-auto ${textLink}`}>← All seasons</Link>
        {periods.map(period => (
          <Link key={period.slug} href={`/seasons/${period.slug}`} aria-current={period === season ? 'page' : undefined}
            className={`${textLink} border-b-2 border-transparent py-2 aria-[current=page]:border-teal-300 aria-[current=page]:text-white`}>
            {period.label}
          </Link>
        ))}
      </nav>
      <header>
        <div className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-200">
          <TeamCrest team={team} size={24} /> {team} · {unit === 'season' ? 'Club season' : 'Calendar year'}
        </div>
        <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
          Lamine Yamal <span className="text-teal-200">{label}</span> stats
        </h1>
        <p className="mt-2 text-lg text-slate-100">{scoringLine(totals)} for {team}.</p>
      </header>
      <RecordOverview {...recordSummary(matches)} />
      <section aria-labelledby="by-competition">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="by-competition" className="text-lg font-semibold">By competition</h2>
          {periods.length > 1 && (
            <Link href={`${club ? '/club' : '/international'}?${compare}`} className={`py-2 text-sm ${textLink}`}>
              Compare {club ? 'seasons' : 'years'} →
            </Link>
          )}
        </div>
        <SeasonTable heading="Competition" rows={competitions.map(({ competition, ...summary }) => ({
          label: competition ? competitionLabel(competition) : 'Unknown competition',
          href: competition ? teamMatchesHref(scope, label, competition) : null,
          totals: summary,
        }))} />
        <Firsts matches={matches} />
      </section>
      <section aria-labelledby="match-history" className="mt-7">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4">
          <h2 id="match-history" className="text-lg font-semibold">Match history</h2>
          <Link href={teamMatchesHref(scope, label)} className={`py-2 text-sm ${textLink}`}>Filter matches →</Link>
        </div>
        <ol className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#0d1332]">
          {matches.map(match => (
            <OpponentMatchRow key={match.id} match={match} opponent={opponentName(match)}
              result={match.result_outcome} stage={match.round ? stageLabel(match) : undefined} />
          ))}
        </ol>
      </section>
      <div className="mt-6 flex flex-wrap justify-between gap-3 text-sm">
        <Link href="/seasons" className={textLink}>← All seasons</Link>
        <Link href="/methodology#assists" className={textLink}>How we count assists →</Link>
      </div>
    </main>
  );
}
