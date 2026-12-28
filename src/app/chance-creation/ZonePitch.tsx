import type { ZoneReport } from '../lib/chanceZones';
import { frames } from '../shot-map/geometry';

const teal = ['#102640', '#173e56', '#135964', '#0a7074', '#42cbb6', '#99f6e4'];
const gold = ['#162640', '#373645', '#614836', '#93602f', '#f5b966', '#ffda8b'];

export function heat(count: number, peak: number, pitch = false) {
  const index = count && peak ? Math.ceil(5 * Math.sqrt(count / peak)) : 0;
  return { backgroundColor: (pitch ? teal : gold)[index], color: index >= 4 ? '#07162b' : '#f0f9ff' };
}

export function pitchHeight(rows: number) {
  return 24 + rows * 87.5;
}

export function ZonePitch({ zones, width }: { zones: ZoneReport; width?: number }) {
  const height = pitchHeight(zones.rows);
  const peak = Math.max(...zones.cells.map(c => c.keys.length));
  return <svg aria-hidden="true" width={width ?? '100%'} height={width ? width * height / 720 : undefined}
    viewBox={'0 0 720 ' + height}>
    {zones.cells.map(({ keys }, i) => <rect key={i} width={136} height={87.5}
      x={20 + i % 5 * 136} y={24 + Math.floor(i / 5) * 87.5}
      fill={heat(keys.length, peak, true).backgroundColor} stroke="#102039" strokeWidth="1.5" />)}
    <path d={frames.pitch.lines} stroke="#c2e1e9" strokeOpacity="0.58" strokeWidth="2" fill="none" />
    <path d="M323.4 24V7H396.6V24" stroke="#e5f7ff" strokeWidth="3" fill="none" />
  </svg>;
}
