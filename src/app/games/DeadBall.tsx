import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { ArrowRight, Check, Crosshair, Pause, Play, X } from 'lucide-react';
import { SetPiece, Wall } from './SetPiece';
import styles from './DeadBall.module.css';
import { arc, ballSize, cycle, freeKick, net, packKick, rhythm, shotPath, shots, sweetSpot, unpackKick, type Point } from './kickRules';

type Props = { day: number; moves: readonly number[]; play: (move: number) => void };
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(Math.round(n), high));
const aimAt = (x: number, y: number) => ({
  x: clamp(x, net.left, net.right),
  y: clamp(y, net.top, net.bottom),
});

function path(point: (t: number) => Point, end: number) {
  const a = point(0), b = point(end / 2), c = point(end);
  return `M${a.x} ${a.y}Q${2*b.x - (a.x + c.x)/2} ${2*b.y - (a.y + c.y)/2} ${c.x} ${c.y}`;
}

function commentary(result: ReturnType<typeof shotPath>) {
  const { verdict, drift } = result;
  if (verdict === 'Wall') return 'Blocked! Try a higher shot or curl around the wall.';
  if (verdict === 'Saved') return 'Saved! Wait for the keeper to move away.';
  if (verdict === 'Goal') return Math.abs(drift) < 8 ? 'Goal! Perfect contact.' : 'Goal! Past the keeper.';
  if (verdict === 'Woodwork') return 'Off the frame! Leave a little more room.';
  const miss = verdict === 'Over' ? 'Over the bar!' : 'Wide!';
  return miss + (drift ? ` Your shot drifted ${drift < 0 ? 'left' : 'right'}. Strike in the green.` : ' Aim inside the posts.');
}

export default function DeadBall({ day, moves, play }: Props) {
  const [advanced, setAdvanced] = useState(0);
  const [manual, setManual] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const reveal = moves.length > 0 && (moves.length !== advanced || moves.length === shots);
  const index = reveal ? moves.length - 1 : moves.length;
  const progress = Array.from({ length: shots }, (_, i) => {
    if (moves[i] === undefined) return null;
    return shotPath(freeKick(day, i), unpackKick(moves[i])).verdict === 'Goal';
  });

  return <>
    <div className="mb-2 flex items-center justify-between gap-2">
      <span className="text-sm font-medium text-slate-200">Free kick {index + 1} of 5</span>
      <ol aria-label="Free kicks" className="flex gap-1.5">
        {progress.map((hit, i) => <li key={i} className={`grid size-6 place-items-center rounded-full border text-xs font-semibold ${hit === null
          ? i === index ? 'border-teal-200 text-teal-100' : 'border-white/15 text-slate-400'
          : hit ? 'border-transparent bg-teal-200 text-slate-950' : 'border-transparent bg-rose-300 text-slate-950'}`}>
          <span className="sr-only">Kick {i+1}: {hit === null ? 'pending' : hit ? 'goal' : 'miss'}</span>
          {hit === null ? <span aria-hidden>{i+1}</span> : hit ? <Check size={15} aria-hidden /> : <X size={15} aria-hidden />}
        </li>)}
      </ol>
    </div>
    <KickBoard key={index} day={day} index={index} saved={reveal ? moves[index] : undefined}
      play={play} next={() => setAdvanced(moves.length)} manual={manual} toggle={() => setManual(!manual)} />
  </>;
}

function KickBoard({ day, index, saved, play, next, manual, toggle }: Omit<Props, 'moves'> & {
  index: number; saved: number | undefined; next: () => void; manual: boolean; toggle: () => void;
}) {
  const [kick] = useState(() => freeKick(day, index));
  const [aim, setAim] = useState({ x: 320, y: 102 });
  const [bend, setBend] = useState(0);
  const [step, setStep] = useState(0);
  const tick = useRef(0);
  const fired = useRef(false);
  const scene = useRef<HTMLDivElement>(null);
  const keeper = useRef<SVGGElement>(null);
  const ball = useRef<SVGGElement>(null);
  const needle = useRef<HTMLSpanElement>(null);
  const trail = useRef<SVGPathElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const shot = saved === undefined ? null : unpackKick(saved);
  const result = shot && shotPath(kick, shot);
  const contact = result?.position(result.end);
  const ideal = arc(kick.start, aim, bend);

  // Animate only the scene nodes. Persist the input on the strike, not at
  // animation end: switching games or reloading never grants another shot.
  useLayoutEffect(() => {
    const strike = saved === undefined ? null : unpackKick(saved);
    const replay = strike && shotPath(kick, strike);
    let frame = 0;
    const start = performance.now();
    const initial = tick.current;
    // Don't let the next action appear under the pointer during the strike.
    const animate = replay && fired.current && !manual && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (animate && feedback.current && scene.current) {
      feedback.current.style.visibility = 'hidden';
      scene.current.dataset.phase = 'flight';
    }
    function paint(now: number) {
      const elapsed = Math.max(0, now - start);
      let x: number, angle = 0;
      if (replay) {
        const progress = animate ? Math.min(1, elapsed / (560 * replay.end)) : 1;
        const t = progress * replay.end;
        const p = replay.position(t);
        const dive = replay.verdict === 'Wall' ? 0 : replay.dive * Math.max(0, 2 * t - 1);
        x = replay.keeper + dive;
        angle = dive * .64;
        ball.current?.setAttribute('transform', `translate(${p.x} ${p.y}) scale(${ballSize(t)/22}) rotate(${t * 460})`);
        // The ball travels at variable speed along the curve: draw up to its
        // actual position, not a fraction of the total path length.
        trail.current?.setAttribute('d', path(replay.position, t));
        if (progress < 1) frame = requestAnimationFrame(paint);
        else if (fired.current) {
          if (animate && scene.current) scene.current.dataset.phase = 'impact';
          fired.current = false;
          if (feedback.current) feedback.current.style.visibility = 'visible';
          nextButton.current?.focus({ preventScroll: true });
        }
      } else {
        tick.current = manual ? step : (initial + Math.floor(elapsed / 10)) % cycle;
        const state = rhythm(kick, tick.current);
        x = state.keeper;
        if (needle.current) needle.current.style.left = (state.needle + 1) * 50 + '%';
        if (!manual) frame = requestAnimationFrame(paint);
      }
      keeper.current?.setAttribute('transform', `translate(${x} 126) rotate(${angle})`);
    }
    paint(start);
    return () => cancelAnimationFrame(frame);
  }, [kick, saved, manual, step]);

  function shoot() {
    if (saved !== undefined || fired.current) return;
    fired.current = true;
    play(packKick({ aim, bend, tick: tick.current }));
  }

  function aimPointer(e: PointerEvent<HTMLButtonElement>) {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId);
    else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const rect = e.currentTarget.parentElement?.getBoundingClientRect();
    if (rect) setAim(aimAt(640 * (e.clientX - rect.left) / rect.width, 390 * (e.clientY - rect.top) / rect.height));
  }

  return <>
    <div ref={scene} data-verdict={result?.verdict}
      className={`${styles.scene} relative isolate overflow-hidden rounded-xl bg-[#060d28]`}>
      <svg viewBox="0 0 640 390" className="block w-full" aria-hidden>
        <SetPiece kick={kick} struck={!!result} />
        <g ref={keeper}><g className={styles.gloves}><use href="#keeper" /></g></g>
        <Wall kick={kick} />
        {result && contact ? <g fill="none" strokeLinecap="round">
            <defs><path ref={trail} id="db-flight" d={path(result.position, result.end)} /></defs>
            <use href="#db-flight" stroke="#071b31" strokeWidth="8" opacity=".48" />
            <use href="#db-flight" stroke="currentColor" strokeWidth="5" />
            <use href="#db-flight" className={styles.streak} stroke="currentColor" strokeWidth="16" opacity=".28" />
            <g transform={`translate(${contact.x} ${contact.y})`}>
              <circle r="19" stroke="currentColor" strokeWidth="2.5" className={styles.mark} />
              <g className={styles.burst} strokeWidth="4">
                <circle r="28" stroke="currentColor" />
                <path stroke="#fff" d="M0 -38v-17M0 38v17M-38 0h-17M38 0h17M27 27l7 7M-27 27l-7 7M27 -27l7 -7M-27 -27l-7 -7" />
              </g>
            </g>
          </g>
          : <g>
            <path d={path(ideal, 1)} fill="none" stroke="#fff" strokeDasharray="1 15" strokeWidth="5" strokeLinecap="round" opacity=".85" />
            <g transform={`translate(${aim.x} ${aim.y})`} stroke="#ffe680" strokeWidth="3.5">
              <circle r="18" fill="#142037" fillOpacity=".5" />
              <path d="M0-26v14M0 26V12M-26 0h14M26 0H12" />
              <circle r="3" fill="#ffe680" />
            </g>
          </g>}
        <g ref={ball} transform={`translate(${kick.start} 332)`}>
          <circle r="48" fill="url(#db-bloom)" className={styles.streak} />
          <use href="#football" />
        </g>
      </svg>
      {result && <span aria-hidden className={styles.call}>
        {result.verdict === 'Wall' ? 'Blocked' : result.verdict === 'Goal' ? 'Goal! +1' : result.verdict}
      </span>}
      {!result && <button type="button" className="absolute top-[10%] left-[17%] h-[41%] w-[66%] touch-none cursor-crosshair rounded-md focus-visible:outline-2 focus-visible:outline-amber-200"
        aria-label={`Aim with arrow keys or tap the net. Aim: ${Math.round((aim.x - net.left) / 3.94)}% from left, ${Math.round((aim.y-net.top) / 1.31)}% from top. Enter to shoot.`}
        onKeyDown={e => {
          const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft');
          const dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp');
          if (dx || dy) {
            e.preventDefault();
            const distance = e.shiftKey ? 3 : 14;
            setAim(a => aimAt(a.x + distance * dx, a.y + distance * dy));
          }
        }}
        onPointerDown={aimPointer}
        onPointerMove={aimPointer}
        onClick={e => { if (!e.detail) shoot(); }}
      />}
    </div>
    {result ? <div ref={feedback} className="mt-3 flex min-h-14 flex-wrap items-center justify-between gap-2">
      <p role="status" className={`text-sm font-medium ${result.verdict === 'Goal' ? 'text-teal-200' : 'text-rose-200'}`}>
        {commentary(result)}
      </p>
      {index < shots - 1 && <button type="button" onClick={next} ref={nextButton}
        className="inline-flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-teal-200 px-4 font-semibold whitespace-nowrap text-slate-950 hover:bg-teal-100">
        Next kick <ArrowRight size={17} aria-hidden />
      </button>}
    </div> : <>
      <p className="mt-2 flex items-center gap-2 text-sm text-slate-200">
        <Crosshair aria-hidden size={16} className="shrink-0 text-amber-200" />
        Tap the net to aim. Shoot when the marker hits green.
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <div role="group" aria-label="Shot bend" className="flex flex-1 gap-1 rounded-lg bg-[#050b20] p-1">
          {['Left', 'Straight', 'Right'].map((text, i) => <button key={text} type="button" aria-pressed={bend === i - 1}
            aria-label={i === 1 ? 'Straight' : 'Bend ' + text.toLowerCase()} onClick={() => setBend(i - 1)}
            className="flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1 rounded-md px-1 text-sm font-medium text-slate-300 hover:bg-white/10 aria-pressed:bg-[#303d60] aria-pressed:text-white sm:px-3">
            {i !== 1 && <svg aria-hidden viewBox="0 0 16 16" className={`size-4 shrink-0 ${!i ? '-scale-x-100' : ''}`} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 14Q18 9 5 2M5 6V2H9" />
            </svg>}
            {text}
          </button>)}
        </div>
        <button type="button" title={manual ? 'Resume automatic timing' : 'Pause and advance timing manually'}
          className="inline-flex min-h-11 cursor-pointer items-center gap-1 text-xs font-semibold text-slate-300 hover:text-white sm:px-2 sm:text-sm"
          onClick={() => { setStep(tick.current); toggle(); }}>
          {manual ? <Play size={15} aria-hidden /> : <Pause size={15} aria-hidden />}{manual ? 'Auto' : 'Pause'}
        </button>
      </div>
      <div className="mt-2 flex items-center gap-3">
        <div className="mx-1 flex-1">
          <div aria-hidden className="relative h-3 rounded-md bg-[linear-gradient(to_right,#fa647d,#ffc269_35%,#ffc269_65%,#fa647d)]">
            <span className="absolute inset-y-0 left-1/2 -translate-x-1/2 border-x-2 border-[#0c132e] bg-emerald-400" style={{ width: sweetSpot * 100 + '%' }} />
            <span ref={needle} className="absolute -top-2 -bottom-2 w-[7px] -translate-x-1/2 rounded-full border-2 border-slate-950 bg-white shadow" />
          </div>
        </div>
        {manual && <button type="button" onClick={() => setStep(s => (s + 5) % cycle)}
          className="min-h-12 cursor-pointer rounded-lg border border-white/30 px-2 text-sm font-semibold">Step</button>}
        <button type="button" onClick={shoot} className="min-h-12 cursor-pointer rounded-lg bg-teal-200 px-6 text-base font-bold text-slate-950 hover:bg-teal-100 active:bg-teal-300 sm:min-w-40">
          Shoot
        </button>
      </div>
    </>}
  </>;
}
