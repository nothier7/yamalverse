import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpDown, Check, Plus, Trophy, ListOrdered } from 'lucide-react';
import { rankPositions, rankRound, rankSlots, stand, swapMove } from './rankRules';
import RankKit from './RankKit';
import styles from './BlindRank.module.css';

type Props = { day: number; moves: readonly number[]; play: (move: number) => void };
const emptyLabels = ['Most', 'Second most', 'Third most', 'Fourth most', 'Fewest'];

export default function BlindRank({ day, moves, play }: Props) {
  const [selected, setSelected] = useState<number[]>([]);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const { players, metric, label, answer } = rankRound(day);
  const total = players.reduce((sum, player) => sum + player[metric], 0);
  const positions = rankPositions(moves);
  const active = players[moves.length];
  const swapping = moves.length === 5;
  const done = moves.length === 6;
  const previous = players[Math.min(moves.length, 5) - 1];
  const choice = selected.length === 0 ? stand : selected.length === 2 ? swapMove(selected[0], selected[1]) : null;

  const hits = positions.filter((slot, i) => slot === answer[i]).length;
  const kit = useRef<HTMLSpanElement>(null);
  const rows = useRef<(HTMLSpanElement | null)[]>([]);
  const motion = useRef<
    | { kind: 'placement'; from: DOMRect; slot: number }
    | { kind: 'exchange'; offsets: number[] }
    | null
  >(null);

  // Measure once at the tap, then animate the committed layout. Restored
  // moves and other tabs never start a reveal or a swap.
  function commit(move: number) {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (active && kit.current) {
        motion.current = { kind: 'placement', from: kit.current.getBoundingClientRect(), slot: move };
      } else if (swapping) {
        motion.current = { kind: 'exchange', offsets: positions.map(slot => rows.current[slot]?.getBoundingClientRect().top ?? 0) };
      }
    }
    play(move);
  }

  useLayoutEffect(() => {
    const action = motion.current;
    motion.current = null;
    if (!action) return;
    const timing = { duration: 380, easing: 'cubic-bezier(.22,.86,.27,1)' };
    if (action.kind === 'placement') {
      const { from, slot } = action;
      const row = rows.current[slot];
      const shirt = row?.querySelector("[data-shirt]");
      if (!shirt || !row) return;
      const to = shirt.getBoundingClientRect();
      const x = from.left - to.left + (from.width - to.width) / 2;
      const y = from.top - to.top + (from.height - to.height) / 2;
      shirt.animate([
        { transform: `translate(${x}px,${y}px) rotate(9deg) scale(${from.width / to.width})` },
        { transform: 'translate(0,0) rotate(-4deg) scale(1.16)', offset: .8 },
        { transform: 'none' },
      ], timing);
      row.querySelector("[data-stat]")?.animate([
        { opacity: 0, transform: 'translateY(8px) scale(.7)' },
        { transform: 'scale(1.25)', offset: .6 },
        { opacity: 1, transform: 'none' },
      ], { ...timing, duration: 290, delay: 180, fill: 'backwards' });
      return;
    }
    const finalSlots = rankPositions(moves);
    const targets = finalSlots.map(slot => rows.current[slot]);
    const delta = targets.map((row, i) => action.offsets[i] - (row?.getBoundingClientRect().top ?? 0));
    targets.forEach((row, i) => {
      const dy = delta[i];
      if (!row || !dy || moves[i] === finalSlots[i]) return;
      row.animate([
        { transform: `translateY(${dy}px)` },
        { transform: `translate(${Math.sign(dy) * 10}px,${dy / 2}px) scale(.94)`, offset: .5 },
        { transform: 'none' },
      ], { duration: 510, easing: 'cubic-bezier(.35,.06,.16,1)' });
    });
  }, [moves]);

  function choose(slot: number, keyboard: boolean) {
    if (active && !positions.includes(slot)) {
      commit(slot);
      if (keyboard) {
        const next = rankSlots.find(candidate => candidate !== slot && !positions.includes(candidate));
        buttons.current[next ?? 0]?.focus();
      }
    } else if (swapping) {
      setSelected(current => current.includes(slot) ? current.filter(s => s !== slot)
        : current.length === 2 ? [slot] : [...current, slot]);
    }
  }

  return <div className={styles.board}>
    <div className="mb-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
      <div>
        <p className="text-xs font-medium text-slate-300">2025/26 · Top 5 leagues</p>
        <h3 className="text-lg font-bold tracking-tight sm:text-xl">{label}</h3>
      </div>
      <div className="text-right">
        <p className="text-xs text-slate-300">Five combined</p>
        <p className="text-xl font-bold text-amber-200 tabular-nums">{total}</p>
      </div>
    </div>
    <div role="status" aria-atomic="true">
      {previous && !done && <span className="sr-only">{previous.name}: {previous[metric]} {label.toLowerCase()}. </span>}
      {active ? <div className={styles.pick} key={active.name}>
        <span ref={kit} className={styles.kit}><RankKit team={active.team} /></span>
        <div className={styles.bio}>
          <p className="flex items-center gap-2 text-xs font-semibold text-teal-200">
            <span className={styles.dots} aria-hidden>{rankSlots.map(n => <i key={n} data-lit={n <= moves.length} />)}</span>
            Choose a rank · {moves.length + 1} of 5
          </p>
          <p className={styles.name}>{active.name}</p>
          <p className="text-sm text-slate-200">{active.team} · {active.minutes.toLocaleString('en-GB')} min</p>
        </div>
      </div> : swapping ? <div className={styles.pick} data-swap>
        <p className="flex items-center gap-2 text-xl font-bold tracking-tight text-amber-200">
          <ArrowUpDown size={18} aria-hidden /> One last swap
        </p>
        <p className="mt-1 text-sm text-slate-200">
          {selected.length === 0 ? 'Pick two players to trade places or keep your order.'
            : selected.length === 1 ? 'Pick a partner for #' + (selected[0] + 1) + ' or tap again to undo.'
              : 'Swap #' + (selected[0] + 1) + ' and #' + (selected[1] + 1) + '? Tap a pick to undo.'}
        </p>
      </div> : <div className={styles.pick} data-finished={hits === 5 ? 'perfect' : 'done'}>
        <div className={styles.bio}>
          <p className="text-xl font-bold tracking-tight text-amber-200">{hits === 5 ? 'Perfect order!' : hits + ' of 5 in place'}</p>
          <p className="mt-1 text-sm text-slate-200">{hits === 5 ? 'All five in the right spot.' : 'Arrows show the correct ranks.'}</p>
        </div>
        <span className={styles.endMark} aria-hidden>
          {hits === 5 ? <Trophy /> : <ListOrdered />}
        </span>
      </div>}
    </div>
    <ol className="mt-3 grid gap-1.5" aria-label={label + ', most to fewest'}>
      {rankSlots.map(slot => {
        const index = positions.indexOf(slot);
        const player = players[index];
        const chosen = swapping && selected.includes(slot);
        const correct = answer[index] === slot;
        const state = done ? (correct ? 'correct' : 'miss') : chosen ? 'selected' : player ? 'filled' : 'empty';
        const row = <>
          <span className={styles.number}>{slot + 1}</span>
          {player ? <>
            <span className={styles.runner} ref={node => { rows.current[slot] = node; }}>
              <span data-shirt className={styles.mini}><RankKit team={player.team} /></span>
              <span className="min-w-0 font-semibold leading-tight tracking-tight">{player.name}</span>
              <strong data-stat className={styles.value}>{player[metric]}</strong>
            </span>
            {done && (correct ? <Check size={18} aria-label="Correct" /> :
              <span className="flex items-center gap-0.5 text-sm font-bold">
                <ArrowRight size={14} aria-hidden /><span className="sr-only">Correct rank: </span>#{answer[index] + 1}
              </span>)}
            {swapping && (chosen ? <Check size={18} aria-hidden /> : <ArrowUpDown size={16} aria-hidden />)}
          </> : <>
            <span className="text-sm font-medium">{emptyLabels[slot]}</span>
            <Plus className="ml-auto text-teal-200" size={18} aria-hidden />
          </>}
        </>;
        return <li key={slot}>
          {done ? <div className={styles.slot} data-state={state}>{row}</div> :
            <button type="button" className={styles.slot} data-state={state}
              ref={button => { buttons.current[slot] = button; }} onClick={event => choose(slot, event.detail === 0)}
              aria-label={!player ? 'Place ' + active.name + ' at #' + (slot + 1) + ' · ' + emptyLabels[slot] : undefined}
              aria-pressed={swapping ? chosen : undefined}
              aria-disabled={!swapping && !!player} tabIndex={!swapping && player ? -1 : 0}>{row}</button>}
        </li>;
      })}
    </ol>
    {swapping && <button type="button" className={styles.finish} disabled={choice === null}
      onClick={() => { if (choice !== null) commit(choice); }}>
      {choice === stand ? 'Keep this order' : choice === null ? 'Choose a second player' : 'Swap and finish'}
      {choice !== null && <ArrowRight size={17} aria-hidden />}
    </button>}
  </div>;
}
