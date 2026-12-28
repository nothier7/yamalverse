import type { MouseEventHandler } from 'react';
import type { RecipientDuel } from '../lib/recipientKeepers';
import { frames } from '../shot-map/geometry';
import { shotPaths, symbols } from './shotSymbols';

const net = Array.from({ length: 29 }, (_, i) => 'M' + (30.6 + 21.96 * (i + 1)).toFixed(1) + ' 30.2v219.6').join('') +
  Array.from({ length: 9 }, (_, i) => 'M30.6 ' + (30.2 + 21.96 * (i + 1)).toFixed(1) + 'h658.8').join('');

type Props = {
  duels: RecipientDuel[];
  focus?: RecipientDuel;
  width?: number;
  onClick?: MouseEventHandler<SVGSVGElement>;
};

export default function KeeperNet({ duels, focus, width, onClick }: Props) {
  const paths = shotPaths(duels);
  return <svg viewBox="0 0 720 280" width={width ?? '100%'} height={width ? width * 280 / 720 : undefined}
    onClick={onClick} aria-hidden className={onClick ? 'cursor-crosshair touch-pan-y select-none' : undefined}>
    <rect x="30.6" y="30.2" width="658.8" height="219.6" fill="#122b45" />
    <path d={net} stroke="#22405b" fill="none" />
    <path d="M250.2 30.2V249.8 M469.8 30.2V249.8 M30.6 140H689.4"
      stroke="#456782" strokeWidth="1.2" strokeDasharray="7 7" fill="none" />
    <path d={frames.goal.lines} stroke="#c0d5ed" strokeWidth="4" fill="none" />
    {paths.saved && <path d={paths.saved} fill={symbols.saved.color} stroke="#06132a" strokeWidth="1.6" />}
    {paths.goals && <path d={paths.goals} fill={symbols.goals.color} stroke="#06132a" strokeWidth="1.5" />}
    {focus && <g transform={'translate(' + focus.x + ' ' + focus.y + ')'}>
      <circle r="17" fill="#09142d" stroke="#09142d" strokeWidth="7" />
      <circle r="17" stroke="#fff" strokeWidth="3" fill="none" />
      <path d={'M0 0' + symbols[focus.outcome].path} fill={symbols[focus.outcome].color} transform="scale(1.25)" />
    </g>}
  </svg>;
}
