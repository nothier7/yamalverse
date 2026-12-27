import type { CSSProperties } from 'react';
import { chartColors as c } from '../../../lib/chartColors';
import type { ClubReport } from '../../../lib/youngClub';
import GoalStrip from '../GoalStrip';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const column: CSSProperties = { display: 'flex', flexDirection: 'column' };
const strong: CSSProperties = { fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1 };
const rule = '2px solid ' + c.grid;

export function clubPoster({ title, rows, capacity }: ClubReport) {
  const compact = rows.length > 4;
  return (
    <div style={{ ...column, width: 1200, height: 630, backgroundColor: c.sheet, color: c.title,
      fontFamily: 'Geist', fontWeight: 500 }}>
      <div style={{ ...row, height: 128, padding: '0 48px', backgroundColor: c.header }}>
        <div style={column}>
          <span style={{ ...strong, fontSize: 50 }}>{title}</span>
          <span style={{ fontSize: 24, color: c.muted, marginTop: 10 }}>Competitive first-team appearances</span>
        </div>
        <div style={{ ...row, ...strong, fontSize: 30 }}>
          <svg width="62" height="24" viewBox="0 0 62 24">
            <path d="M0 22L20 2H34L14 22Z" fill={c.gold} />
            <path d="M22 22L42 2H56L36 22Z" fill={c.focus} />
          </svg>
          yamalverse.com
        </div>
      </div>
      <div style={{ ...column, padding: '0 48px' }}>
        {rows.map(({ id, name, context, color, total }, index) => (
          <div key={id} style={{ ...row, height: 432 / rows.length, borderTop: index ? rule : 'none' }}>
            <div style={{ ...column, width: 330 }}>
              <span style={{ ...strong, color, fontSize: compact ? 28 : 36 }}>{name}</span>
              <span style={{ fontSize: compact ? 19 : 24, marginTop: 4, color: c.muted }}>{context}</span>
            </div>
            <GoalStrip capacity={capacity} total={total} color={color} fixed />
            <div style={{ ...strong, display: 'flex', justifyContent: 'flex-end', width: 110,
              fontSize: compact ? 50 : 64, color }}>{total}</div>
          </div>
        ))}
        <div style={{ ...row, height: 68, borderTop: rule, color: c.muted, fontSize: 21 }}>
          <span>One coloured block per goal · Grouped in fives</span>
          <span style={{ ...strong, color: c.gold }}>Young stars</span>
        </div>
      </div>
    </div>
  );
}
