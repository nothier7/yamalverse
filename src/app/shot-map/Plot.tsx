'use client';

import Link from 'next/link';
import { useId, useMemo, useState } from 'react';
import TeamCrest from '../components/TeamCrest';
import { teamName } from '../lib/footballNames';
import type { ShotPoint } from '../lib/shotMap';
import type { SiteLanguage } from '../lib/siteLanguages';
import { gameDate, gameHref } from '../localizedGames/matchText';
import { decimal } from '../shooting/labels';
import { colors, frames, nearest, position, radius, results, resultText, type View } from './geometry';

const copy = {
  en: {
    ...resultText.en,
    left: 'Left foot', right: 'Right foot', head: 'Header', inspect: 'Shot', prev: 'Previous shot', next: 'Next shot',
    pitch: 'Larger dots indicate higher xG.', goalView: 'Shooter’s view · On target only',
    empty: 'No shots to plot.', noTarget: 'No shots on target to plot.',
  },
  es: {
    ...resultText.es,
    left: 'Izquierda', right: 'Derecha', head: 'Cabeza', inspect: 'Remate', prev: 'Remate anterior', next: 'Remate siguiente',
    pitch: 'A mayor tamaño del punto, mayor xG.', goalView: 'Vista del rematador · Solo a puerta',
    empty: 'No hay remates que mostrar.', noTarget: 'No hay remates a puerta que mostrar.',
  },
  fr: {
    ...resultText.fr,
    left: 'Pied gauche', right: 'Pied droit', head: 'Tête', inspect: 'Tir', prev: 'Tir précédent', next: 'Tir suivant',
    pitch: 'Plus le point est grand, plus le xG est élevé.', goalView: 'Vue du tireur · Tirs cadrés uniquement',
    empty: 'Aucun tir à afficher.', noTarget: 'Aucun tir cadré à afficher.',
  },
  pt: {
    ...resultText.pt,
    left: 'Pé esquerdo', right: 'Pé direito', head: 'Cabeçada', inspect: 'Chute', prev: 'Chute anterior', next: 'Próximo chute',
    pitch: 'Quanto maior o ponto, maior o xG.', goalView: 'Visão do finalizador · Só chutes no alvo',
    empty: 'Nenhum chute para exibir.', noTarget: 'Nenhum chute no alvo para exibir.',
  },
  ca: {
    ...resultText.ca,
    left: 'Peu esquerre', right: 'Peu dret', head: 'Cap', inspect: 'Xut', prev: 'Xut anterior', next: 'Xut següent',
    pitch: 'Com més gran és el punt, més alt és el xG.', goalView: 'Vista del xutador · Només a porteria',
    empty: 'No hi ha xuts per mostrar.', noTarget: 'No hi ha xuts a porteria per mostrar.',
  },
};

const button = 'size-11 cursor-pointer rounded-full border border-white/15 text-xl motion-safe:transition-colors hover:bg-sky-200/10 focus-visible:outline-2 disabled:cursor-default disabled:opacity-35';
const stripes = Array.from({ length: 5 }, (_, i) =>
  <rect key={i} x="20" width="680" y={24 + i * 105} height="52.5" fill="#446d87" opacity=".10" />);

type Props = { shots: readonly ShotPoint[]; view: View; locale: SiteLanguage };

export default function Plot({ shots, view, locale }: Props) {
  const t = copy[locale];
  const [selected, select] = useState<ShotPoint['id']>();
  const net = useId();
  const { width, height, lines } = frames[view];
  const points = useMemo(() => shots.map(shot => position(shot, view)), [shots, view]);
  const marks = useMemo(() => {
    const marks = shots.map((shot, i) => {
      const point = points[i];
      const goal = shot.result === 'goal';
      return <circle key={shot.id} cx={point.x} cy={point.y} r={radius(shot, view)}
        stroke={shot.provider === '365Scores' ? '#fff' : '#0b1330'} strokeWidth={shot.provider === '365Scores' ? 2 : goal ? 1.6 : 1} fill={colors[shot.result]} fillOpacity={goal ? 1 : 0.67} />;
    });
    return [marks.filter((_, i) => shots[i].result !== 'goal'), marks.filter((_, i) => shots[i].result === 'goal')];
  }, [points, shots, view]);
  const index = selected === undefined ? -1 : shots.findIndex(shot => shot.id === selected);
  const i = index < 0 ? shots.length - 1 : index;
  const shot = shots[i];
  const point = points[i];
  if (!shot) return <p className="py-12 text-center text-slate-300">{view === 'pitch' ? t.empty : t.noTarget}</p>;
  const opponent = teamName(shot.opponent, locale);
  const date = gameDate(shot.date, locale, true);
  const color = colors[shot.result];
  const minute = shot.minute;
  const xg = decimal(shot.xg, locale);
  const xgot = shot.xgot === null ? '—' : decimal(shot.xgot, locale);
  const pitch = view === 'pitch';
  return <div className="@container bg-[#0b1330] text-white tabular-nums">
    <div className={'grid items-center gap-3 ' + (pitch ? '@2xl:grid-cols-[1.9fr_1fr]' : '@2xl:grid-cols-[2.25fr_1fr]')}>
      <div>
        <svg viewBox={'0 0 ' + width + ' ' + height} aria-hidden="true"
          className="block w-full cursor-crosshair touch-pan-y select-none"
          onClick={event => {
            const rect = event.currentTarget.getBoundingClientRect();
            const scale = width / rect.width;
            const match = nearest(points, {
              x: (event.clientX - rect.left) * scale,
              y: (event.clientY - rect.top) * scale,
            }, 22 * scale);
            if (match >= 0) select(shots[match].id);
          }}>
          {pitch ? <>
            <rect x="20" y="24" width="680" height="525" fill="#10263f" />
            {stripes}
          </> : <>
            <defs>
              <pattern id={net} width="14" height="14" patternUnits="userSpaceOnUse">
                <path d="M0 7L7 0L14 7L7 14Z" stroke="#4a6d90" opacity="0.35" fill="none" />
              </pattern>
            </defs>
            <rect x="30.6" y="30.2" width="658.8" height="219.6" fill={'url(#' + net + ')'} />
            <path d="M250.2 30.2V249.8M469.8 30.2V249.8M30.6 140H689.4" stroke="#7695b7" strokeWidth="1.5" strokeDasharray="7 8" />
          </>}
          <path d={lines} fill="none" stroke={pitch ? '#6d8ea9' : '#bdcfe2'} strokeWidth={pitch ? 2 : 5} strokeLinejoin="round" />
          {marks}
          <g transform={'translate(' + point.x + ' ' + point.y + ')'}>
            <circle r="17" fill="#0b1330" fillOpacity=".85" stroke="#0b1330" strokeWidth="5" />
            <circle r="17" fill="none" stroke="white" strokeWidth="2.5" />
            <circle r={radius(shot, view)} fill={color} />
          </g>
        </svg>
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 px-2 text-xs text-slate-200">
          {results.map(result => {
            const count = shots.filter(s => s.result === result).length;
            return count ? <span key={result} className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full" style={{ backgroundColor: colors[result] }} />
              {t[result]} <strong className="text-white">{count}</strong>
            </span> : null;
          })}
        </div>
        <p className="mt-2 text-center text-xs text-slate-400">{pitch ? t.pitch : t.goalView}</p>
      </div>
      <div className="min-w-0 border-t border-white/10 px-2 pt-3 @2xl:border-t-0 @2xl:border-l @2xl:pt-0 @2xl:pl-6">
        <div className="flex items-center justify-between gap-2">
          <button type="button" className={button} aria-label={t.prev} disabled={i === 0}
            onClick={() => select(shots[i - 1].id)}>←</button>
          <span className="text-sm text-slate-300">{t.inspect} <strong className="text-white">{i + 1}</strong> / {shots.length}</span>
          <button type="button" className={button} aria-label={t.next} disabled={i === shots.length - 1}
            onClick={() => select(shots[i + 1].id)}>→</button>
        </div>
        {shots.length > 1 && <input type="range" className="block h-9 w-full cursor-pointer accent-sky-300"
          min={1} max={shots.length} aria-label={t.inspect} value={i + 1}
          aria-valuetext={[i + 1, shot.provider, opponent, date, minute, t[shot.result], t[shot.part], 'xG ' + xg, 'xGOT ' + xgot].join(' · ')}
          onChange={e => select(shots[e.currentTarget.valueAsNumber - 1].id)} />}
        <div aria-live="polite" aria-atomic="true">
          <Link prefetch={false} className="my-2 flex min-h-11 items-center gap-3 font-semibold text-sky-100 hover:underline"
            href={gameHref(shot.match, locale)}>
            <TeamCrest team={shot.opponent} size={32} />
            <span>{opponent} ↗<span className="block text-xs font-normal text-slate-300">{date}</span></span>
          </Link>
          <p className="flex flex-wrap items-baseline gap-x-2 text-sm text-slate-300">
            <strong className="text-lg text-white">{minute}</strong>
            <strong style={{ color }}>{t[shot.result]}</strong> · {t[shot.part]}
          </p>
          <p className="mt-1 text-xs text-slate-300">{shot.provider}</p>
          <dl className="mt-3 grid grid-cols-2 gap-4 border-t border-white/10 pt-3">
            <div><dt className="text-xs text-slate-300">xG</dt><dd className="text-2xl font-semibold">{xg}</dd></div>
            <div><dt className="text-xs text-slate-300">xGOT</dt><dd className="text-2xl font-semibold">{xgot}</dd></div>
          </dl>
        </div>
      </div>
    </div>
  </div>;
}
