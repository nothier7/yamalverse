import type { Period } from '../../lib/shotEvolution';
import { colors, frames, position } from '../../shot-map/geometry';

export function pitch(p: Period, size?: number) {
  const { width, height, lines } = frames.pitch;
  const radius = Math.round((p.distance ?? 0) * 10);
  const sorted = p.points.toSorted((a,b) => Number(a.result === 'goal') - Number(b.result === 'goal'));
  return <svg aria-hidden="true" width={size ?? '100%'} height={size ? Math.round(size * height / width) : undefined}
    viewBox={'0 0 ' + width + ' ' + height}>
    <rect x="20" y="24" width="680" height="525" fill="#10263f" />
    <path d={lines} fill="none" stroke="#6d8ea9" strokeWidth="2.5" />
    {radius > 0 && <path d={'M' + (360-radius) + ' 24a' + radius + ' ' + radius + ' 0 0 0 ' + (radius*2) + ' 0'}
      stroke="#e7edf8" strokeWidth="3.5" strokeDasharray="10 8" fill="none" />}
    {sorted.map(s => {
      const { x, y } = position(s, 'pitch');
      const goal = s.result === 'goal';
      return <circle key={s.id} cx={x} cy={y} r={goal ? 10 : 7}
        fill={goal ? colors.goal : colors.saved} fillOpacity={goal ? 1 : 0.65} stroke="#0b1330" strokeWidth="1.6" />;
    })}
  </svg>;
}
