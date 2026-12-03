import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { formatMatchDate } from '../lib/matchSummary';
import {
  getMilestones,
  PROGRESSION_METRICS,
  type ProgressionMetric,
  type ProgressionPoint,
  type ProgressionView,
} from '../lib/progression';

const GRID = '#818aa82e';
const AXIS_TEXT = '#aab4cc';
const AVERAGE_COLOR = '#f0dbab';

function usePlotWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(680);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width > 0) setWidth(Math.max(240, Math.floor(entry.contentRect.width)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return { ref, width };
}

function gridScale(maximum: number) {
  const desired = Math.max(1, maximum / 4);
  const magnitude = 10 ** Math.floor(Math.log10(desired));
  const factor = [1, 2, 2.5, 5, 10].find((number) => number * magnitude >= desired) ?? 10;
  const step = Math.ceil(factor * magnitude);
  const top = Math.max(step, Math.ceil(maximum / step) * step);
  return { top, ticks: Array.from({ length: top / step + 1 }, (_, index) => index * step) };
}

function axisDates(points: ProgressionPoint[], view: ProgressionView, gap: number, width: number) {
  const seasons = new Set<string>();
  const starts: { index: number; label: string }[] = [];
  for (const { match: { season } } of points) if (season) seasons.add(season);

  if (view === 'career' && seasons.size > 1) {
    let previous = '';
    for (const [index, { match }] of points.entries()) {
      if (!match.season || match.season === previous) continue;
      previous = match.season;
      const last = starts.at(-1);
      if (last && (index - last.index) * gap < 60) continue;
      starts.push({ index, label: width < 500 ? match.season.slice(2) : match.season });
    }
    return starts;
  }

  const count = Math.min(points.length, Math.max(2, Math.floor(width / 110)));
  return Array.from({ length: count }, (_, item) => {
    const index = Math.round(item * (points.length - 1) / (count - 1 || 1));
    return { index, label: formatMatchDate(points[index].match.date) };
  });
}

function plotLine(
  points: ProgressionPoint[],
  read: (point: ProgressionPoint) => number | null,
  x: (index: number) => number,
  y: (value: number) => number,
) {
  let drawing = false;
  return points.map((point, index) => {
    const value = read(point);
    if (value === null) {
      drawing = false;
      return '';
    }
    const segment = `${drawing ? 'L' : 'M'}${x(index)},${y(value)}`;
    drawing = true;
    return segment;
  }).join(' ');
}

export default function ProgressionChart({
  points, metric, view, activeIndex, setActive,
}: {
  points: ProgressionPoint[];
  metric: ProgressionMetric;
  view: ProgressionView;
  activeIndex: number;
  setActive: (index: number) => void;
}) {
  const { ref, width } = usePlotWidth();
  const isForm = view === 'form';
  const metricInfo = PROGRESSION_METRICS[metric];
  const height = width < 500 ? 235 : 300;
  const left = 32;
  const right = width - (isForm ? 14 : 43);
  const top = 14;
  const bottom = height - 30;
  const plotWidth = right - left;
  const spacing = plotWidth / points.length;
  const barWidth = Math.min(24, Math.max(1, spacing * 0.62));
  const values = points.map((point) => isForm ? point.value : point.total);
  const maximum = values.reduce<number>((max, value) => Math.max(max, value ?? 0), 0);
  const scale = gridScale(maximum);
  const x = (index: number) => left + spacing * (index + 0.5);
  const y = (value: number) => bottom - value / scale.top * (bottom - top);
  const labels = axisDates(points, view, spacing, width);
  const milestones = isForm ? [] : getMilestones(points, metric);
  const lastValueIndex = values.findLastIndex((value) => value !== null);
  const lastValue = values[lastValueIndex];
  const current = values[activeIndex];
  const d = isForm
    ? plotLine(points, (point) => point.average, x, y)
    : plotLine(points, (point) => point.total, x, y);

  function selectAtPointer(event: PointerEvent<SVGRectElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const index = Math.floor((event.clientX - rect.left) / rect.width * points.length);
    setActive(Math.max(0, Math.min(points.length - 1, index)));
  }

  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowLeft') setActive(Math.max(0, activeIndex - 1));
    else if (event.key === 'ArrowRight') setActive(Math.min(points.length - 1, activeIndex + 1));
    else if (event.key === 'Home') setActive(0);
    else if (event.key === 'End') setActive(points.length - 1);
    else return;
    event.preventDefault();
  }

  return (
    <div ref={ref} tabIndex={0} role="group" aria-label="Explore appearances"
      aria-describedby="progression-chart-instructions" onKeyDown={handleKeys}
      className="min-w-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-300">
      <p id="progression-chart-instructions" className="sr-only">Use the left and right arrow keys to choose a match, or open the match log below.</p>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ height }}
        className="block w-full touch-pan-y"
        role="img"
        aria-label={`${metricInfo.label} ${isForm ? 'per match with a five-match average' : 'running total'}`}
      >
        {scale.ticks.map((value) => (
          <g key={value}>
            <line x1={left} x2={right} y1={y(value)} y2={y(value)} stroke={GRID} />
            <text x={left - 7} y={y(value) + 3.5} textAnchor="end" fill={AXIS_TEXT} fontSize={11}>{value}</text>
          </g>
        ))}
        {labels.map(({ index, label }) => (
          <text key={index} x={Math.max(left + 15, Math.min(right - 15, x(index)))} y={bottom + 20}
            textAnchor="middle" fill={AXIS_TEXT} fontSize={11}>{label}</text>
        ))}

        {isForm && points.map(({ match, value }, index) => {
          if (value === null) return null;
          const px = x(index) - barWidth / 2;
          if (value === 0) return <rect key={match.id} x={px} y={bottom - 2} width={barWidth} height={2} fill="#7886ac80" />;
          if (metric === 'ga') {
            const goals = match.goals ?? 0;
            return (
              <g key={match.id} opacity={index === activeIndex ? 1 : 0.78}>
                <rect x={px} y={y(goals)} width={barWidth} height={bottom - y(goals)} fill={PROGRESSION_METRICS.goals.color} />
                <rect x={px} y={y(value)} width={barWidth} height={y(goals) - y(value)} fill={PROGRESSION_METRICS.assists.color} />
              </g>
            );
          }
          return <rect key={match.id} x={px} y={y(value)} width={barWidth} height={bottom - y(value)}
            fill={metricInfo.color} opacity={index === activeIndex ? 1 : 0.78} />;
        })}
        <path d={d} fill="none" stroke={isForm ? AVERAGE_COLOR : metricInfo.color} strokeWidth={isForm ? 1.5 : 2.5}
          strokeDasharray={isForm ? '4 4' : undefined} strokeLinecap="round" strokeLinejoin="round" />

        {!isForm && milestones.map(({ index, value }) => {
          const total = points[index].total;
          return total === null ? null : (
            <circle key={value} cx={x(index)} cy={y(total)} r={4} stroke={AVERAGE_COLOR} strokeWidth={1.5} fill="#131a34">
              <title>{value} {metric === 'ga' ? 'G+A' : metricInfo.short.toLowerCase()}</title>
            </circle>
          );
        })}
        {!isForm && lastValue != null && (
          <text x={right + 6} y={y(lastValue) + 4} fill={metricInfo.color} fontSize={12} fontWeight={700}>{lastValue}</text>
        )}
        <line x1={x(activeIndex)} x2={x(activeIndex)} y1={top} y2={bottom} stroke="#bac7eea0" strokeDasharray="3 4" />
        {current != null && (
          <circle cx={x(activeIndex)} cy={y(current)} r={4.5} fill="#e0e7ff" stroke="#121933" strokeWidth={2} />
        )}
        <rect x={left} y={top} width={plotWidth} height={bottom - top} fill="transparent"
          className="cursor-crosshair"
          onPointerDown={selectAtPointer}
          onPointerMove={(event) => { if (event.pointerType === 'mouse') selectAtPointer(event); }} />
      </svg>
    </div>
  );
}
