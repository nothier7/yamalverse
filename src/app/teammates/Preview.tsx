import type { CSSProperties } from 'react';
import { chartColors as c } from '../lib/chartColors';
import { teammateCard, type TeammateSelection } from '../lib/teammateCard';
import type { SiteLanguage } from '../lib/siteLanguages';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const bold: CSSProperties = { fontWeight: 800, lineHeight: 1, letterSpacing: '-0.035em' };
// The bundled Geist subsets lack the narrow French grouping space.
const displayNumber = (value: string) => value.replaceAll('\u202f', ' ');

export function teammatePoster(locale: SiteLanguage, selection: TeammateSelection) {
  const card = teammateCard(locale, selection);
  const bar = (fraction: number, color: string, start: boolean) =>
    <div style={{ display: 'flex', width: 282, height: 12, backgroundColor: c.grid,
      justifyContent: start ? 'flex-end' : 'flex-start' }}>
      <div style={{ width: 282 * fraction, height: 12, backgroundColor: color }}/>
    </div>;
  return <div style={{ display: 'flex', flexDirection: 'column', width: 1200, height: 630,
    backgroundColor: c.sheet, color: c.title, fontFamily: 'Geist, GeistExt', fontWeight: 500 }}>
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
      height: 150, backgroundColor: c.header, padding: '24px 54px 22px' }}>
      <div style={{ ...row, fontSize: 23 }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <svg width="46" height="24" viewBox="0 0 46 24">
            <path d="M0 21 16 3h11L11 21Z" fill={c.gold}/>
            <path d="M18 21 34 3h11L29 21Z" fill={c.focus}/>
          </svg>
          <span style={{ ...bold, marginLeft: 14 }}>{card.mode}</span>
          <span style={{ marginLeft: 20, color: c.muted }}>{card.context}</span>
        </div>
        <span style={bold}>yamalverse.com</span>
      </div>
      <span style={{ ...bold, fontSize: Math.min(63, 1800 / card.title.length) }}>{card.title.normalize('NFC')}</span>
    </div>
    <div style={{ ...row, height: 182, padding: '0 116px' }}>
      <svg style={{ position: 'absolute', left: 0, top: 0 }} width="1200" height="182" viewBox="0 0 1200 182">
        <g fill="none" stroke={c.grid} strokeWidth="3">
          <path d="M0 23h78v136H0M0 61h28v60H0M1200 23h-78v136h78M1200 61h-28v60h28M600 0v182"/>
          <circle cx="600" cy="91" r="70"/>
        </g>
      </svg>
      {[card.left, card.right].map(({ label, rate }, index) =>
        <div key={label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center',
          color: index ? c.gold : c.focus, width: 370 }}>
          <span style={{ ...bold, fontSize: 29 }}>{label}</span>
          <span style={{ ...bold, fontSize: 96, marginTop: 5 }}>{rate}</span>
        </div>)}
      <div style={{ ...bold, display: 'flex', position: 'absolute', left: 470, top: 67, width: 260, height: 48,
        alignItems: 'center', justifyContent: 'center', backgroundColor: c.sheet, fontSize: 32 }}>{card.metric}</div>
    </div>
    {card.rows.map(({ label, left, right }) =>
      <div key={label} style={{ ...row, height: 58, margin: '0 54px', borderTop: '2px solid ' + c.grid }}>
        <span style={{ ...bold, fontSize: 34, width: 130, color: c.focus }}>{displayNumber(left.value)}</span>
        {bar(left.fraction, c.focus, true)}
        <div style={{ display: 'flex', width: 250, fontSize: 25, justifyContent: 'center' }}>{label}</div>
        {bar(right.fraction, c.gold, false)}
        <div style={{ ...bold, display: 'flex', justifyContent: 'flex-end', fontSize: 34, width: 130, color: c.gold }}>{displayNumber(right.value)}</div>
      </div>)}
    <div style={{ ...row, height: 66, margin: '0 54px', borderTop: '2px solid ' + c.grid, color: c.muted, fontSize: 20 }}>
      <span>{card.method}</span><span>ESPN · {card.minimum}</span>
    </div>
  </div>;
}
