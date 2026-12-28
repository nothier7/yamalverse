import type { PartnerReport } from '../lib/chemistry';

export const blue = '#81dafa';
export const gold = '#ffce7a';
export const canvas = 360;
export const height = 324;
const cx = 180;
const cy = 162;
const slots = [[92, 63], [268, 63], [57, 162], [303, 162], [92, 261], [268, 261]];
const abbreviations = new Map([
  ['Frenkie de Jong', 'De Jong'], ['Marc-André ter Stegen', 'Ter Stegen'],
  ['Fermín López', 'Fermín'], ['Nico Williams', 'Nico'], ['Robin Le Normand', 'Le Normand'],
  ['Dani Olmo', 'Olmo'], ['Robert Lewandowski', 'Lewandowski'],
]);

export function layout({ nodes, selected }: PartnerReport) {
  return nodes.map((pair, i) => {
    const [x, y] = nodes.length === 2 ? slots[i + 2] : slots[i];
    const parts = pair.name.normalize().split(' ');
    const label = abbreviations.get(pair.name) ?? parts.at(-1) ?? pair.name;
    const initials = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0][0];
    return { pair, x, y, top: y < cy, label, initials, active: selected.id === pair.id };
  });
}

// Draw the arrows as paths as well as the curves: the social renderer cannot use marker-end.
function arc(x: number, y: number, fromYamal: boolean, count: number, max: number) {
  if (!count) return null;
  const distance = Math.hypot(x - cx, y - cy);
  const ux = (x - cx) / distance;
  const uy = (y - cy) / distance;
  const sign = fromYamal ? 1 : -1;
  const point = (step: number, offset: number) =>
    (cx + ux * step - uy * offset).toFixed(2) + ' ' + (cy + uy * step + ux * offset).toFixed(2);
  const color = fromYamal ? blue : gold;
  const end = fromYamal ? distance - 24 : 34;
  const base = end - sign * 9;
  const w = 1 + 5 * Math.sqrt(count / max);
  const line = 'M' + point(fromYamal ? 30 : distance - 20, sign * 5) +
    ' Q' + point(distance / 2, sign * 15) + ' ' + point(base, sign * 7);
  const head = 'M' + point(end, sign * 5) + ' L' + point(base - sign, sign * 7 - 4.8) +
    ' L' + point(base - sign, sign * 7 + 4.8) + ' Z';
  return <g>
    <path d={line} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" />
    <path d={head} fill={color} />
  </g>;
}

export function connections(report: PartnerReport, width: string | number, h: string | number) {
  return <svg width={width} height={h} viewBox={'0 0 ' + canvas + ' ' + height} aria-hidden="true">
    <circle cx={cx} cy={cy} r="128" fill="none" stroke="#263858" strokeDasharray="2 5" />
    <circle cx={cx} cy={cy} r="80" fill="none" stroke="#1c3050" />
    {layout(report).map(({ x, y, pair, active }) => <g key={pair.id}>
      <g opacity={active ? 1 : 0.58}>
        <g opacity={report.metric === 'received' ? 0.2 : 1}>{arc(x, y, true, pair.sent, report.peak)}</g>
        <g opacity={report.metric === 'sent' ? 0.2 : 1}>{arc(x, y, false, pair.received, report.peak)}</g>
      </g>
      {active && <circle cx={x} cy={y} r="22" fill="none" stroke={blue} />}
      <circle cx={x} cy={y} r="19" fill={active ? blue : '#203350'} stroke={active ? blue : '#52678c'} />
    </g>)}
    <circle cx={cx} cy={cy} r="31" fill="#182f51" stroke="#52739c" />
    <circle cx={cx} cy={cy} r="27" fill="#101e39" stroke="#456184" />
  </svg>;
}
