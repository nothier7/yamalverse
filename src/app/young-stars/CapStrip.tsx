import { chartColors } from '../lib/chartColors';

const slots = Array.from({ length: 20 }, (_, index) => index);

export default function CapStrip({ goals, color, fixed = false }: { goals: number[]; color: string; fixed?: boolean }) {
  return (
    <svg width={fixed ? 640 : '100%'} height={fixed ? 48 : '100%'} viewBox="0 0 640 48" aria-hidden="true">
      {slots.map(index => {
        const count = goals[index];
        const fill = count === undefined ? 'none' : count === 0 ? chartColors.grid : color;
        const x = 2 + 31.5 * index + 3 * Math.floor(index / 5);
        return (
          <g key={index} transform={'translate(' + x + ' 0)'}>
            <rect x="1" y="2" width="25" height="44" rx="5" fill={fill}
              stroke={count === undefined ? chartColors.grid : fill} strokeWidth="2"
              className="motion-safe:transition-colors" />
            {Array.from({ length: count ?? 0 }, (_, n) => (
              <circle key={n} cx="13.5" cy={24 + (n - (count - 1) / 2) * (count > 2 ? 12 : 16)}
                r={count > 2 ? 4.5 : 6} fill={chartColors.sheet} />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
