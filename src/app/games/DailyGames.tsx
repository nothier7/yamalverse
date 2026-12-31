'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type Ref } from 'react';
import { ArrowRight, Check, ChevronRight, CircleHelp, Clock3, Flame, RotateCcw, Trophy } from 'lucide-react';
import DeadBall from './DeadBall';
import MissingFive from './MissingFive';
import BlindRank from './BlindRank';
import GameMark from './GameMark';
import ShareResult from './ShareResult';
import { appendMove, practiceCard, startDay, dayMs, dailyResults, games, score, streak, titles, type Game, type Scorecard } from './daily';
import { readChallenge, shareText } from './challenge';
import { gameStore } from './gameStore';
import { trackGame } from '../lib/engagement';

const boards = { 'dead-ball': DeadBall, 'missing-five': MissingFive, 'blind-rank': BlindRank };
const descriptions = {
  'dead-ball': 'Bend five free kicks',
  'missing-five': 'Rebuild the starting XI',
  'blind-rank': 'Rank five players unseen',
};
const instructions = {
  'dead-ball': 'Tap or drag inside the goal to aim, or use the arrow keys. Left and right bend the flight around the wall. Wait for the keeper to move away and shoot in the green. An early or late strike drifts towards the marker. Pause lets you step through the timing. One point per goal.',
  'missing-five': 'Pick five players who started. The other five came on as substitutes. Each check tells you how many were right, not which ones. Use your previous picks and the clues after tries three and four. Score five points on your first try, one less each try after that.',
  'blind-rank': 'Rank five players by their 2025/26 league totals, highest first. Each player’s stat is revealed after you commit. Use the combined total to plan ahead. You can swap two players at the end. Each exact rank earns one point.',
};

function watchHash(notify: () => void) {
  window.addEventListener('hashchange', notify);
  return () => window.removeEventListener('hashchange', notify);
}

const currentHash = () => window.location.hash;
function gameFromHash(hash: string) {
  if (hash === '#stat-duel') return 'blind-rank';
  if (hash === '#club-cipher') return 'missing-five';
  const [scope, , , tab] = hash.slice(1).split('/');
  return games.find(game => game === (scope === 'all' ? tab : scope)) ?? games[0];
}

function gameHref(game: Game, hash: string, card?: Scorecard) {
  if (card) {
    const challenge = readChallenge(hash, card.day);
    if (challenge?.game === 'all') return '#all/' + card.day + '/' + challenge.points + '/' + game;
  }
  return '#' + game;
}

function Challenge({ hash, card }: { hash: string; card: Scorecard }) {
  const challenge = readChallenge(hash, card.day);
  if (!challenge) return null;
  const { game, points } = challenge;
  const full = game === 'all';
  const max = full ? 15 : 5;
  const { completed, total } = dailyResults(card);
  const result = full ? (completed.length === games.length ? total : null) : score(card, game);
  const prompt = points === max ? 'Match' : 'Beat';
  const outcome = result === points ? 'Draw' : result !== null && result > points ? 'You won' : 'They won';
  return <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-amber-200" role="status">
    <Trophy size={16} aria-hidden />
    {result === null ? prompt + ' ' + points + '/' + max + (full ? ' across all three games' : ' in ' + titles[game])
      : outcome + ' · You ' + result + ' – ' + points + ' Challenger'}
  </p>;
}

function ResetClock() {
  const [time, setTime] = useState('--:--:--');
  useEffect(() => {
    function tick() {
      const seconds = Math.ceil((dayMs - Date.now() % dayMs) / 1000);
      setTime([Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
        .map(n => String(n).padStart(2, '0')).join(':'));
    }
    tick();
    const timer = window.setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return <span className="inline-flex items-center gap-2 text-sm text-slate-300" title="New games at midnight UTC">
    <Clock3 size={15} aria-hidden /> New games in <span className="font-semibold text-white tabular-nums">{time}</span>
  </span>;
}

function Lineup({ active, card, hash }: { hash: string; active: Game; card?: Scorecard }) {
  return <nav aria-label="Choose a daily game" className="grid grid-cols-3 gap-1 md:block md:space-y-1">
    <h2 className="mb-3 hidden px-3 text-xs font-semibold tracking-widest text-slate-300 uppercase md:block">Today’s lineup</h2>
    {games.map(game => {
      const points = card ? score(card, game) : null;
      const started = !!card?.moves[game].length;
      return <a key={game} href={gameHref(game, hash, card)} aria-current={game === active ? 'true' : undefined}
        className="group flex min-w-0 flex-col items-center gap-1 rounded-xl border border-transparent px-1 py-2 transition-colors hover:bg-white/5 aria-current:border-teal-200/35 aria-current:bg-teal-200/10 md:flex-row md:gap-3 md:p-3">
        <GameMark game={game} />
        <span className="min-w-0 flex-1 text-xs font-semibold whitespace-nowrap group-aria-current:text-teal-100 min-[390px]:text-sm md:text-base">
          {titles[game]}
          <span className="mt-0.5 hidden text-xs font-normal whitespace-normal text-slate-300 md:block">
            {points === null ? started ? 'In progress' : descriptions[game] : 'Full time'}
          </span>
        </span>
        {points !== null
          ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-200 md:text-sm">
            <Check size={14} aria-label="Completed" /> {points}/5
          </span>
          : <ChevronRight className="hidden size-4 text-slate-400 group-aria-current:text-teal-200 md:block" aria-hidden />}
      </a>;
    })}
  </nav>;
}

function Results({ card, active, hash }: { hash: string; card: Scorecard; active: Game }) {
  const { completed, total } = dailyResults(card);
  const next = games.find(game => score(card, game) === null);
  const points = score(card, active);
  const text = shareText(card, active);
  return <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
    <p role="status" className="mr-auto basis-full font-semibold sm:basis-auto">
      {next ? titles[active] + ' · ' + points + '/5' : 'Full time · ' + total + '/' + completed.length * 5}
    </p>
    {next && <a href={gameHref(next, hash, card)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-teal-200 px-4 text-sm font-semibold text-slate-950 hover:bg-teal-100">
      Play {titles[next]} <ArrowRight size={15} aria-hidden />
    </a>}
    <ShareResult key={text} text={text} />
  </div>;
}

function BoardSession({ active, card, submit, heading, hash }: { hash: string; heading: Ref<HTMLHeadingElement>; active: Game; card: Scorecard; submit: (choice: number) => void }) {
  const [practice, setPractice] = useState<Scorecard | null>(null);
  const board = practice ?? card;
  const Board = boards[active];
  const points = score(board, active);
  const top = useRef<HTMLDivElement>(null);

  const canRetry = active === 'dead-ball' && score(card, active) !== null;
  function newPractice() {
    return practiceCard(card.day, Math.floor(Math.random() * 10000) + 1);
  }

  function switchMode(next: Scorecard | null) {
    setPractice(next);
    top.current?.scrollIntoView({ block: 'nearest' });
  }

  function play(move: number) {
    if (!practice) return submit(move);
    setPractice(current => current === practice ? appendMove(practice, active, move) : current);
  }

  return <>
    <div className="mb-3 grid scroll-mt-20 grid-cols-[1fr_auto_auto] items-center gap-x-2 border-b border-white/10 pb-1 text-sm sm:gap-x-5" ref={top}>
      <h2 id="game-heading" ref={heading} tabIndex={-1}
        className="scroll-mt-24 text-lg font-semibold tracking-tight focus:outline-none min-[375px]:text-xl sm:text-2xl">{titles[active]}</h2>
      {practice ?
        <button type="button" className="min-h-11 cursor-pointer text-xs font-semibold text-teal-200 hover:underline sm:text-sm" onClick={() => switchMode(null)}>
          Back to daily
        </button> :
        <button type="button" className="inline-flex min-h-11 cursor-pointer items-center gap-1 text-xs font-semibold text-teal-200 hover:underline sm:text-sm"
          onClick={() => switchMode(canRetry ? startDay(card.day) : newPractice())}>
          <RotateCcw size={13} aria-hidden /> {canRetry ? 'Retry kicks' : 'Practice'}
        </button>}
      <details className="contents">
        <summary aria-label="How to play" className="flex min-h-11 min-w-10 cursor-pointer list-none items-center justify-center gap-1.5 text-teal-200 hover:text-white [&::-webkit-details-marker]:hidden">
          <CircleHelp aria-hidden className="size-5 sm:size-4" /> <span className="hidden sm:inline">How to play</span>
        </summary>
        <p className="col-span-full pt-1 pb-2 leading-relaxed text-slate-200">{instructions[active]}</p>
      </details>
      {practice && <span className="col-span-full pb-2 text-xs font-semibold text-amber-200">Practice · {practice.day === card.day ? 'Same kicks · You scored ' + score(card, active) + '/5' : 'Daily score safe'}</span>}
    </div>
    {!practice && <Challenge hash={hash} card={card} />}
    <Board key={practice ? 'practice:' + practice.day : card.day} day={board.day} moves={board.moves[active]} play={play} />
    {points !== null && (practice
      ? <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <span role="status" className="font-medium">Practice · {points}/5</span>
          <button type="button" className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-teal-200 px-4 text-sm font-semibold text-slate-950 hover:bg-teal-100"
            onClick={() => switchMode(practice.day === card.day ? newPractice() : startDay(practice.day - 1))}>New round <RotateCcw size={15} aria-hidden /></button>
        </div>
      : <Results hash={hash} card={card} active={active} />)}
  </>;
}

export default function DailyGames() {
  const [store] = useState(gameStore);
  const snapshot = useSyncExternalStore(store.subscribe, store.snapshot, () => null);
  const hash = useSyncExternalStore(watchHash, currentHash, () => '');
  const active = gameFromHash(hash);
  const heading = useRef<HTMLHeadingElement>(null);
  const previousGame = useRef(active);
  useEffect(() => {
    if (active === previousGame.current) return;
    previousGame.current = active;
    const title = heading.current;
    if (!title) return;
    title.focus({ preventScroll: true });
    if (title.getBoundingClientRect().top < 64) title.scrollIntoView({ block: 'start' });
  }, [active]);
  const card = snapshot?.card;
  const run = card ? streak(card) : 0;
  const total = card ? dailyResults(card).total : 0;

  return <>
    <header className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-1">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Daily football games</h1>
      <ResetClock />
    </header>
    <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(16rem,30%)] md:gap-x-7 md:gap-y-5">
      <div className="md:col-start-2 md:row-start-1">
        <Lineup hash={hash} active={active} card={card} />
      </div>
      <section key={`${active}:${card?.day}`} aria-labelledby="game-heading"
        className="min-w-0 rounded-2xl border border-white/10 bg-[#0c132e] p-3 sm:px-5 sm:pb-5 md:col-start-1 md:row-span-3 md:row-start-1">
        {card ? <BoardSession hash={hash} heading={heading} card={card} active={active} submit={move => {
            const next = store.play(card, active, move);
            if (!next) return;
            if (!card.moves[active].length) {
              trackGame('game_start', active);
              if (card.previousStreak && games.every(game => !card.moves[game].length)) trackGame('game_return', active);
            }
            if (score(next, active) !== null) trackGame('game_complete', active);
        }} /> : <div role="status" className="grid min-h-80 place-items-center text-sm text-slate-300">Loading today’s games…</div>}
      </section>
      <aside className="px-2 md:col-start-2 md:row-start-2 md:px-3">
        <div className="flex items-center justify-between gap-3 border-y border-white/15 py-4 font-semibold tabular-nums">
          <span className="inline-flex items-center gap-2"><Trophy size={18} className="text-amber-200" aria-hidden /> {total}/15 pts</span>
          <span className="inline-flex items-center gap-1.5"><Flame size={18} className={run ? 'text-orange-300' : 'text-slate-400'} aria-hidden /> {run}-day streak</span>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-slate-300">
          Finish one daily game to keep your streak. Practice as often as you like without changing your daily score.
        </p>
        <p className="mt-2 text-sm text-slate-400" role="status">
          {snapshot?.temporary ? 'Storage unavailable. Progress lasts until you leave this page.' : 'Progress saves in this browser.'}
        </p>
      </aside>
    </div>
  </>;
}
