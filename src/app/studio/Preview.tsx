import { useEffect, useRef, useState } from 'react';
import { Pause, Play, SkipForward } from 'lucide-react';
import { raceCanvas, type RacePreview } from '../comparison/raceCanvas';
import { track } from '../lib/engagement';
import type { StudioView } from '../lib/creatorStudio';

const stamp = (seconds: number) => Math.floor(Math.round(seconds)/60)+':' + String(Math.round(seconds)%60).padStart(2,'0');

export default function Preview({view, skin}: {view:StudioView; skin?:RacePreview}) {
  const { film, selected, post } = view;
  const canvas = useRef<HTMLCanvasElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const readout = useRef<HTMLOutputElement>(null);
  const time = useRef(film.duration);
  const seek = useRef<(t:number)=>void>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!canvas.current) return;
    const draw = raceCanvas(canvas.current, film, selected.locale, undefined, skin);
    function paint(t:number) {
      time.current = t;
      draw(t);
      if (slider.current) slider.current.value = String(t);
      if (readout.current) readout.current.value = stamp(t);
    }
    seek.current = paint;
    let active = true;
    let frame = 0, start = 0;
    void Promise.all([document.fonts.ready,draw.ready]).then(() => {
      if (!active) return;
      paint(time.current);
      start = performance.now() - time.current * 1000;
      if (playing) frame=requestAnimationFrame(tick);
    });
    function tick(now:number) {
      const t = Math.max(0, Math.min(film.duration, (now-start)/1000));
      paint(t);
      if (t < film.duration) frame=requestAnimationFrame(tick);
      else setPlaying(false);
    }
    const pause = () => setPlaying(false);
    document.addEventListener('visibilitychange', pause);
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', pause);
    };
  }, [film, selected.locale, skin, playing]);

  return <section id="race-preview" tabIndex={-1} aria-label="Race preview" className="scroll-mt-16 flex min-w-0 flex-col bg-[#080f22]">
    <div className="flex items-center justify-between px-4 py-3 text-xs font-medium text-slate-300 sm:px-6">
      <span className={skin ? 'text-amber-200' : ''}>{skin?.preview ? 'Creator preview' : skin ? 'Pro · export preview' : 'Preview'}</span>
      <span className="tabular-nums">9:16 · PNG 1080 × 1920</span>
    </div>
    <div className="grid grow content-center justify-items-center py-3 sm:py-5 md:sticky md:top-16" style={{
      backgroundImage: 'radial-gradient(circle, #475a812f 1px, transparent 1.3px)', backgroundSize:'15px 15px'
    }}>
      <canvas width="720" height="1280" ref={canvas} role="img" aria-label={post.caption}
        className="aspect-[9/16] h-[clamp(300px,42svh,430px)] w-auto max-w-full rounded-[5px] shadow-[0_14px_40px_#0006] outline outline-white/15 md:h-[clamp(440px,60svh,582px)]"/>
    </div>
    <div className="flex items-center gap-3 px-4 py-2.5 sm:px-6">
      <button type="button" aria-label={playing?'Pause animation':'Play animation'} className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-[#0c142b] hover:bg-sky-100"
        onClick={() => {
          if (!playing) {
            if (time.current >= film.duration) seek.current?.(0);
            track('preview');
          }
          setPlaying(!playing);
        }}>
        {playing ? <Pause size={17} fill="currentColor"/> : <Play size={17} fill="currentColor"/>}
      </button>
      <input type="range" min={0} step={0.01} max={film.duration} defaultValue={film.duration} ref={slider}
        className="h-10 min-w-0 flex-1 cursor-pointer accent-[#88c5ff]" aria-label="Playback position in seconds"
        onInput={e=>{setPlaying(false); seek.current?.(e.currentTarget.valueAsNumber);}} />
      <span className="text-xs tabular-nums text-slate-300"><output aria-live="off" ref={readout}>{stamp(film.duration)}</output> / {stamp(film.duration)}</span>
      <button type="button" className="grid size-10 place-items-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white"
        aria-label="Show final standings" title="Show final standings" onClick={()=>{setPlaying(false);seek.current?.(film.duration);}}>
        <SkipForward size={17}/>
      </button>
    </div>
  </section>;
}
