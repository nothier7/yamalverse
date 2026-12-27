import type { CSSProperties } from 'react';
import { chartColors as c } from '../../lib/chartColors';
import { compareStars, type StarSelection } from '../../lib/youngStars';
import CapStrip from '../CapStrip';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const column: CSSProperties = { display: 'flex', flexDirection: 'column' };
const strong: CSSProperties = { fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1 };
const rule = '2px solid ' + c.grid;

export function youngStarsPoster(selection: StarSelection) {
  const { title, rows } = compareStars(selection);
  const pair = rows.length === 2;
  return (
    <div style={{ ...column, width: 1200, height: 630, backgroundColor: c.sheet, color: c.title,
      fontFamily: 'Geist', fontWeight: 500 }}>
      <div style={{ ...row, height: 146, padding: '0 48px', backgroundColor: c.header }}>
        <div style={column}>
          <span style={{ ...strong, fontSize: 52 }}>{title}</span>
          <span style={{ fontSize: 25, color: c.muted, marginTop: 12 }}>
            Senior internationals · Age at cap {selection.caps}
          </span>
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
        {rows.map(({ name, team, age, color, goals, total }, index) => (
          <div key={name} style={{ ...row, height: 416 / rows.length, borderTop: index ? rule : 'none' }}>
            <div style={{ ...column, width: 330 }}>
              <span style={{ ...strong, color, fontSize: pair && name.length < 15 ? 40 : 32 }}>{name}</span>
              <span style={{ fontSize: pair ? 27 : 22, marginTop: 7, color: c.muted }}>{team} · {age}</span>
            </div>
            <CapStrip goals={goals} color={color} fixed />
            <div style={{ ...strong, display: 'flex', justifyContent: 'flex-end', width: 84,
              fontSize: pair ? 97 : 69, color }}>{total}</div>
          </div>
        ))}
        <div style={{ ...row, height: 68, borderTop: rule, color: c.muted, fontSize: 21 }}>
          <span>One slot per cap · One dot per goal · Includes friendlies</span>
          <span style={{ ...strong, color: c.gold }}>Young stars</span>
        </div>
      </div>
    </div>
  );
}
