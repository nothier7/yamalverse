import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { SiteLanguage } from '../lib/siteLanguages';
import { copy } from './copy';
import { names, cutoff, labels, yearSuffix } from '../lib/careerRaceLabels';
import { compareAt, type Metric, type Race, type Score } from '../lib/careerRace';
import { chartColors as c } from '../lib/chartColors';
import { plot, previewPlot } from '../lib/comparisonPreview';
import { playerStyle, raceMarkers } from '../lib/raceGraphic';

export type ChartProps = { race: Race; score: Score; stat: Metric; locale: SiteLanguage };

export default function Timeline({race,score,stat,locale,onChange}:ChartProps & {onChange?:(at:number)=>void}) {
  const id = useId();
  const svg = useRef<SVGSVGElement>(null);
  const [compact, setCompact] = useState(false);
  const interactive = !!onChange;
  useEffect(() => {
    const node = svg.current;
    if (!interactive || !node) return;
    const observer = new ResizeObserver(([entry]) => setCompact(entry.contentRect.width < 480));
    observer.observe(node);
    return () => observer.disconnect();
  }, [interactive]);

  const { min, mode } = race;
  const max = interactive ? race.max : score.at;
  // On screen the scale stays put during a drag. Shared images end on the selected game.
  const { ticks, levels, paths } = useMemo(() =>
    previewPlot(race, compareAt(race, max), stat), [race, max, stat]);
  const width = compact ? 346 : 660;
  const height = compact ? 226 : 298;
  const left = compact ? 32 : 42;
  const right = width - (compact ? 52 : 136);
  const top = 17;
  const bottom = height - 35;
  const sx = (right - left) / (plot.right - plot.left);
  const sy = (bottom - top) / (plot.bottom - plot.top);
  const mapX = (px:number) => left + (px - plot.left) * sx;
  const mapY = (px:number) => top + (px - plot.top) * sy;
  const cursor = max === min ? right : left + (right - left) * (score.at - min) / (max - min);
  const marks = raceMarkers({score, stat, min: top, max: bottom, spacing: compact ? 22 : 28,
    y: value => bottom - value / levels[levels.length - 1].value * (bottom - top) });
  const t = copy[locale];
  const values = score.entries.map(({player,line}) => labels[player].name + ' ' + (line[stat] ?? t.missing));
  const label = names[locale][stat] + ' · ' + cutoff(mode, score.at, locale) + ': ' + values.join(', ');
  function move(event:React.PointerEvent<SVGSVGElement>) {
    if (!onChange) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const position = ((event.clientX - rect.left) * width / rect.width - left) / (right - left);
    onChange(Math.round(min + Math.min(1,Math.max(0,position)) * (max - min)));
  }
  const lines = <g transform={`translate(${left} ${top}) scale(${sx} ${sy}) translate(${-plot.left} ${-plot.top})`}>
    {paths.map(({player, d}) => <path key={player} d={d} fill="none" stroke={playerStyle[player].color}
      strokeLinejoin="round" strokeLinecap="round" strokeWidth={compact ? 2.1 : 3.1}
      strokeDasharray={playerStyle[player].dash} vectorEffect={interactive ? 'non-scaling-stroke' : undefined} />)}
  </g>;

  return <svg ref={svg} role="img" aria-label={label} viewBox={`0 0 ${width} ${height}`} width="100%" height={interactive ? undefined : '100%'}
    style={interactive ? {display:'block',height:'auto',cursor:'crosshair',touchAction:'pan-y'} : undefined}
    onPointerDown={event=>{ if(onChange){ event.currentTarget.setPointerCapture(event.pointerId); move(event); } }}
    onPointerMove={event=>{ if(event.currentTarget.hasPointerCapture(event.pointerId)) move(event); }}>
    <g fontSize={compact ? 13 : 15} fill={c.muted}>
      {levels.map(level => <g key={level.value}>
        <path d={`M${left} ${mapY(level.y)}H${right}`} stroke={level.value ? c.grid : c.axis} />
        <text x={left-8} y={mapY(level.y)+5} textAnchor="end">{level.value}</text>
      </g>)}
      {ticks.map(tick => <g key={tick.value}>
        <path d={`M${mapX(tick.x)} ${top}V${bottom}`} stroke={c.grid} strokeDasharray="3 5" />
        <text x={mapX(tick.x)} y={bottom + 24} textAnchor="middle">
          {tick.value}{mode === 'age' ? yearSuffix[locale] : ''}
        </text>
      </g>)}
      {!compact && <text x={width-2} y={bottom + 24} textAnchor="end">{mode === 'age' ? t.age : t.games}</text>}
    </g>
    {score.at < max ? <>
      <defs><clipPath id={id}><rect width={cursor + 1} height={bottom + 4} /></clipPath></defs>
      <g opacity=".2">{lines}</g>
      <g clipPath={'url(#'+id+')'}>{lines}</g>
      <path d={`M${cursor} ${top}V${bottom}`} stroke={c.muted} strokeDasharray="4 4" />
    </> : lines}
    {marks.map(({player,at,label,value,ties}) => {
      const { color } = playerStyle[player];
      const end = cursor + (compact ? 16 : 24);
      const edge = cursor + width - right - 1;
      return <g key={player} fill={color} fontWeight="700" fontSize={compact ? 14 : 17}>
        <path d={`M${cursor} ${at}L${end} ${label}h4`} fill="none" stroke={color} strokeWidth="1.3"/>
        <circle cx={cursor} cy={at} r={(compact ? 4.5 : 6) + ties * 3.5} stroke={c.sheet} strokeWidth="2"/>
        <rect x={end + 4} y={label - 10} width={edge - end - 1} height={21} fill={c.sheet} />
        {!compact && <text x={end + 7} y={label + 5} fontSize="15">{labels[player].name}</text>}
        <text x={edge} y={label + 5} textAnchor="end">{value}</text>
      </g>;
    })}
  </svg>;
}
