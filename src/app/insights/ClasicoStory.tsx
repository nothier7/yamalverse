import Link from 'next/link';
import { clasicoAnalysis } from '../lib/clasico';
import type { RecordMatch } from '../lib/competitionRecords';
import { formatMatchDate, matchHref } from '../lib/matchSummary';
import { competitionLabel } from '../lib/progression';
import Comparison from './Comparison';

const link = 'text-indigo-200 underline decoration-indigo-300/50 underline-offset-4 hover:decoration-current';
const heading = 'mt-9 mb-3 text-2xl font-semibold leading-tight tracking-tight text-white';

export default function ClasicoStory({ matches }: { matches: RecordMatch[] }) {
  const { league, finals, standout, without, other } = clasicoAnalysis(matches);
  const a = finals.totals.per90?.toFixed(2);
  const b = league.totals.per90?.toFixed(2);
  const groups = [league, finals];
  const firstLeagueGoal = league.involved.findLast(row => row.goals);
  return (
    <>
      {a && b ? (
        <p>By goals and assists per 90 minutes, {a === b ? 'it’s level' : Number(a) > Number(b) ? 'yes' : 'no'}.
          Lamine Yamal has averaged <strong className="text-white">{a} in finals</strong> against Real Madrid
          and <strong className="text-white">{b} in La Liga</strong>. But that measures how much he produced,
          not how many times he made the difference.</p>
      ) : (
        <p>There isn’t enough complete scoring and minutes data to compare both groups per 90.
          Here’s what the recorded Clásicos tell us.</p>
      )}
      <Comparison kind="clasico" data={groups.map(({ name, totals }) => ({ name, ...totals }))} />
      <h2 className={heading}>How often did he score or assist?</h2>
      <p>Give each game one vote. A brace counts the same as a single assist, and a cameo counts the same as a full match.
        Only games with both goals and assists recorded enter this count.</p>
      <dl className="my-5 divide-y divide-white/10 border-y border-white/10 text-base">
        {groups.map(({ name, known, involved, totals }) => (
          <div className="flex items-baseline justify-between gap-3 py-3" key={name}>
            <dt>{name}{totals.appearances !== known && ` (${totals.appearances - known} incomplete)`}</dt>
            <dd className="font-semibold tabular-nums text-white">
              {known ? `${involved.length} of ${known} · ${Math.round(100 * involved.length / known)}%` : 'Unavailable'}
            </dd>
          </div>
        ))}
      </dl>
      {firstLeagueGoal && (
        <p>His <Link href={matchHref(firstLeagueGoal.id)} className={link}>first recorded league goal against Madrid</Link> came
          on {formatMatchDate(firstLeagueGoal.date, 'full')}.
          {firstLeagueGoal.date === '2024-10-26' && <> He was <a className={link} href="https://www.fcbarcelona.com/en/football/first-team/news/4156854/lamine-yamal-youngest-clsico-goalscorer">17 years and 105 days old</a> when he broke the Clásico scoring age record.</>}
        </p>
      )}
      {standout && (
        <>
          <h2 className={heading}>The weight of one final</h2>
          <p>In the <Link className={link} href={matchHref(standout.id)}>{competitionLabel(standout.competition ?? '')} final on {formatMatchDate(standout.date, 'full')}</Link>,
            Yamal {[
              standout.goals ? `scored ${standout.goals} ${standout.goals === 1 ? 'goal' : 'goals'}` : '',
              standout.assists ? `set up ${standout.assists} ${standout.assists === 1 ? 'goal' : 'goals'}` : '',
            ].filter(Boolean).join(' and ')}.
            {without?.per90 != null && <> Leave out that game and its {standout.minutes} minutes and his rate in
              the remaining finals goes from {a} to <strong className="text-white">{without.per90.toFixed(2)} G+A per 90</strong>.</>}
          </p>
        </>
      )}
      <p className="mt-5">That’s why a finals average needs the match list beside it. These are {finals.totals.appearances} finals
        and {league.totals.appearances} league appearances against the same opponent, not a test of whether pressure makes him a better player.
        {other > 0 && ` The comparison excludes ${other} appearances in other rounds.`}</p>
    </>
  );
}
