import { chartColors } from '../../lib/chartColors';

type Props = { capacity: number; total: number; color: string; fixed?: boolean };

export default function GoalStrip({ capacity, total, color, fixed = false }: Props) {
  const gap = Math.min(3, 100 / capacity);
  const step = (640 - gap * 2 * (capacity / 5 - 1) + gap) / capacity;
  return (
    <svg width={fixed ? 600 : '100%'} height={fixed ? 42 : '100%'} viewBox="0 0 640 42" aria-hidden="true">
      {Array.from({ length: capacity }, (_, index) => {
        const x = index * step + Math.floor(index / 5) * 2 * gap;
        return (
          <rect key={index} x={x} y="1" width={step - gap} height="40" rx={gap}
            fill={index < total ? color : chartColors.grid} className="motion-safe:transition-colors" />
        );
      })}
    </svg>
  );
}
