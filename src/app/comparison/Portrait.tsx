import { useId } from 'react';
import type { Player } from '../lib/careerRace';
import { playerStyle } from '../lib/raceGraphic';

// Static comparison pages and PNGs only. Source and display crop credits: /photos.txt.
const photos = {
  yamal: { src: '/race/yamal-2024.png', width: 132 },
  messi: { src: '/messi-2018.jpg', width: 100 },
  ronaldo: { src: '/ronaldo-2018.jpg', width: 100 },
};

export default function Portrait({ player, size, x, y, className }: {
  player: Player; size: number; x?: number; y?: number; className?: string;
}) {
  const id = useId();
  const {src, width} = photos[player];
  return <svg aria-hidden="true" x={x} y={y} width={size} height={size} viewBox="0 0 100 100" className={className}>
    <defs><clipPath id={id}><circle cx="50" cy="50" r="46"/></clipPath></defs>
    <circle cx="50" cy="50" r="48" fill="#121c38" stroke={playerStyle[player].color} strokeWidth="4"/>
    <image data-portrait="" href={src} x={(100-width)/2} width={width} height={width}
      preserveAspectRatio="xMidYMin slice" clipPath={'url(#'+id+')'}/>
  </svg>;
}
