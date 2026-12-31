import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Check } from 'lucide-react';
import TeamCrest from '../components/TeamCrest';
import { formatMatchDate, matchHref } from '../lib/matchSummary';
import { competitionLabel } from '../lib/progression';
import { missingClues, missingCount, missingRound, missingScore, possibleLineups } from './missingRules';
import styles from './MissingFive.module.css';

type Props = { day: number; moves: readonly number[]; play: (move: number) => void };
type Round = ReturnType<typeof missingRound>;
const letters = 'ABCDEFGHIJ';

// Keep distinct names for players who share a surname, even on a four-player line.
function shortName(name: string) {
  const parts = name.split(' ');
  const surname = parts[parts.length - 1];
  if (parts.length > 2) return parts.slice(1).join(' ');
  if (['García', 'Torres', 'Fernández', 'Rodríguez', 'Rodriguez'].includes(surname))
    return parts[0][0] + '. ' + surname;
  return surname;
}

const chalk = (
  <svg className={styles.chalk} aria-hidden="true" viewBox="0 0 400 240" preserveAspectRatio="none">
    <path vectorEffect="non-scaling-stroke" d="M9 10H391V230H9Z M9 120H391 M118 10V49H282V10 M118 230V191H282V230
      M160 10V25H240V10 M160 230V215H240V230 M172 49Q200 74 228 49 M172 191Q200 166 228 191
      M9 20Q19 20 19 10 M381 10Q381 20 391 20 M9 220Q19 220 19 230 M381 230Q381 220 391 220
      M178 10V5H222V10 M178 230V235H222V230" />
    <path strokeWidth="3" strokeLinecap="round" d="M200 120h.1 M200 37h.1 M200 203h.1" />
  </svg>
);

function Pitch({ round, finished, checked }: { round: Round; finished: boolean; checked?: number }) {
  return <div className={styles.pitch} data-team={round.match.team}>
    {chalk}
    <span aria-hidden className={styles.circle} />
    {checked && !finished && <span aria-hidden className={styles.sweep} key={checked} />}
    {round.rows.map((row, r) => <div key={r} className={styles.line}>
      {row.map((name, i) => {
        const hidden = round.choices.includes(name);
        const blank = hidden && !finished;
        const keeper = r === round.rows.length - 1;
        const reveal = hidden && finished && checked;
        return <div key={i} className={styles.player} data-kind={blank ? 'blank' : keeper ? 'keeper' : 'kit'}
          data-reveal={reveal ? true : undefined}
          style={reveal ? { animationDelay: (r * 85 + i * 22) + 'ms' } : undefined}>
          <svg aria-hidden="true" viewBox="0 0 40 36" className={styles.shirt}>
            <path d="M14 2Q20 6 26 2L34 5L39 14L32 18L30 15V34H10V15L8 18L1 14L6 5Z" />
            {blank
              ? <path d="M15.5 15a4.6 4.6 0 1 1 7.2 3.9Q20 20 20 22M20 26h.1" fill="none"
                stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" />
              : <>
                {!keeper && round.match.team === 'Barcelona' &&
                  <path d="M13 4H18V33H13ZM22 4H27V33H22Z" fill="#f32255" />}
                <path d="M7 6L14 3L11 13L5 11ZM11 14L16 23L11 32ZM29 14L24 23L29 32Z" fill="#10143d" opacity=".28" />
                <path d="M14 2Q20 12 26 2M3 12L9 16M37 12L31 16" fill="#111b37" stroke="#ffe38a" strokeWidth="2" />
              </>}
          </svg>
          <span className="sr-only">{blank ? 'Missing starter' : name}</span>
          {!blank && <span className={styles.tag} aria-hidden data-answer={hidden} title={name}>{shortName(name)}</span>}
        </div>;
      })}
    </div>)}
  </div>;
}

function History({ round, moves, recall }: { round: Round; moves: readonly number[]; recall: (mask: number) => void }) {
  return <ol aria-label="Previous attempts" className="flex flex-wrap gap-x-3 text-sm">
    {moves.map((mask, i) => {
      const selected = round.choices.flatMap((name, n) => mask & (1 << n) ? [{ name, letter: letters[n] }] : []);
      const names = selected.map(pick => pick.name).join(', ');
      return <li key={mask}>
        <button type="button" className="flex min-h-11 items-center gap-2 px-1 hover:bg-white/5 focus-visible:outline-teal-200"
          onClick={() => recall(mask)} title={names}>
          <span className="sr-only">Recall attempt {i + 1}: {names}.</span>
          <span aria-hidden className="font-mono tracking-widest text-slate-300">{selected.map(pick => pick.letter).join('')}</span>
          <strong className="text-teal-200">{missingCount(mask & round.answer)}/5</strong>
        </button>
      </li>;
    })}
  </ol>;
}

function Selection({ round, moves, play }: Omit<Props, 'day'> & { round: Round }) {
  const [mask, setMask] = useState(moves.at(-1) ?? 0);
  const first = useRef<HTMLButtonElement>(null);
  const { choices, answer } = round;
  const count = missingCount(mask);
  const full = count === 5;
  const duplicate = moves.includes(mask);
  const last = moves.at(-1);
  const clues = missingClues(answer, moves);
  const left = possibleLineups(answer, moves);

  return <>
    <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
      <p className="text-[15px] font-semibold">{last ? 'Swap players to try again' : 'Pick the five missing starters'}</p>
      <span className="text-xs text-slate-300">Try {moves.length + 1} of 5</span>
    </div>
    <div className="text-sm text-slate-300">
      {last ? <><strong className={styles.count}>{missingCount(last & answer)}/5 right</strong>
        {' · '}{left === 1 ? 'Only one lineup fits' : left + ' possible lineups'}</>
        : 'The other five came off the bench.'}
      {clues.map(clue => <span key={clue.kind} className="block text-amber-200">
        {choices[clue.index]} {clue.kind === 'starter' ? 'started.' : 'came on as a sub.'}
      </span>)}
    </div>
    <div role="group" aria-label="Choose five starters" className={styles.choices}>
      {choices.map((name, i) => {
        const bit = 1 << i;
        const active = Boolean(mask & bit);
        const disabled = !active && full;
        return <button type="button" key={name} ref={i === 0 ? first : undefined}
          aria-label={letters[i] + ' · ' + name} aria-pressed={active}
          aria-disabled={disabled} onClick={() => { if (!disabled) setMask(current => current ^ bit); }}
          className={styles.pick} title={name}>
          <span className={styles.letter}>{letters[i]}</span>
          <span className={styles.fullName}>{name}</span>
          <span className={styles.shortName}>{shortName(name)}</span>
          {active && <Check size={13} strokeWidth={3} aria-hidden className="shrink-0" />}
        </button>;
      })}
    </div>
    <button type="button" className={styles.submit} disabled={!full || duplicate}
      onClick={() => play(mask)}>
      {!duplicate && <span aria-hidden className={styles.slots}>
        {[0, 1, 2, 3, 4].map(i => <i key={i} data-filled={i < count} />)}
      </span>}
      {duplicate ? 'Already tried · swap a player' : full ? 'Check lineup' : count + ' of 5 selected'}
    </button>
    {moves.length > 0 && <div>
      <p className="text-xs text-slate-300">Tap a previous pick to bring it back</p>
      <History round={round} moves={moves} recall={previous => {
        setMask(previous);
        first.current?.focus();
      }} />
    </div>}
  </>;
}

export default function MissingFive({ day, moves, play }: Props) {
  const round = missingRound(day);
  const { match, answer, choices } = round;
  const points = missingScore(day, moves);
  const finished = points !== null;
  const board = useRef<HTMLDivElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const [submitted, setSubmitted] = useState<number>();
  const checked = submitted === moves.at(-1) ? submitted : undefined;
  useEffect(() => {
    if (!checked) return;
    feedback.current?.focus({ preventScroll: finished });
    if (finished && board.current && board.current.getBoundingClientRect().top < 64) {
      board.current.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }, [checked, finished]);
  return <div ref={board} className={`${styles.board} scroll-mt-20`}>
    <div className="flex items-center gap-2.5">
      <TeamCrest team={match.team} size={32} />
      <div className="min-w-0">
        <p className="font-semibold tracking-tight">{match.team} vs {match.opponent}</p>
        <p className="text-xs text-slate-300"><time dateTime={match.date}>{formatMatchDate(match.date, 'full')}</time>
          {' · '}{competitionLabel(match.competition)}</p>
      </div>
      <span className="ml-auto shrink-0 text-sm font-semibold tabular-nums text-teal-200">{match.formation}</span>
    </div>
    <Pitch round={round} finished={finished} checked={checked} />
    <div ref={feedback} tabIndex={-1} data-checked={checked} className="grid scroll-mt-24 gap-2.5 focus:outline-none">
      {finished ? <div role="status" className="text-sm text-slate-200">
        <strong className={points ? 'text-teal-200' : 'text-amber-200'}>
          {points ? 'Lineup complete!' : 'Out of attempts.'}
        </strong>{' '}The missing five: {choices.filter((_, i) => answer & (1 << i)).join(', ')}.
        <Link href={matchHref(match.id)} prefetch={false} className="flex min-h-11 w-fit items-center gap-1 font-medium text-teal-200 hover:underline">
          View match <ArrowUpRight size={15} aria-hidden />
        </Link>
      </div> : <Selection key={day + ':' + moves.length} round={round} moves={moves} play={mask => {
        setSubmitted(mask);
        play(mask);
      }} />}
    </div>
  </div>;
}
