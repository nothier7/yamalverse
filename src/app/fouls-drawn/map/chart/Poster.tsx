import type { CSSProperties } from 'react';
import { foulCardColors, foulColors } from '../../../lib/foulMapSelection';
import type { FoulMapSummary } from '../../../lib/foulShareReport';
import type { SiteLanguage } from '../../../lib/siteLanguages';
import PitchLines from '../../../pitch-maps/PitchLines';
import { mapText } from '../../mapText';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const column: CSSProperties = { display: 'flex', flexDirection: 'column' };
const strong: CSSProperties = { fontWeight: 800, lineHeight: 1.04, letterSpacing: '-0.035em' };
const muted = '#c6d4eb';
const rule = '1px solid #35486b';
const note = {
  en: 'Cards after fouls · Partial coverage',
  es: 'Tarjetas tras faltas · Cobertura parcial',
  fr: 'Cartons après faute · Couverture partielle',
  pt: 'Cartões após faltas · Cobertura parcial',
  ca: 'Targetes després de faltes · Cobertura parcial',
};

function pitch({ points }: FoulMapSummary, locale: SiteLanguage) {
  const visible = points.toSorted((a, b) => Number(!!a.card) - Number(!!b.card));
  return <div style={{ display: 'flex', position: 'relative', width: 630, height: 408, borderRadius: 6, backgroundColor: '#102942' }}>
    {Array.from({ length: 5 }, (_, i) => <div key={i} style={{ position: 'absolute', left: i * 126, width: 63, height: 408, backgroundColor: '#45657c', opacity: 0.12 }} />)}
    {PitchLines({ width: 630, height: 408 })}
    <svg width="654" height="432" viewBox="-12 -12 654 432" style={{ position: 'absolute', left: -12, top: -12 }}>
      {visible.map(({ x, y, card, zone }, i) => card
        ? <rect key={i} x={x * 6.3 - 6} y={y * 4.08 - 8} width="12" height="16" rx="2"
          fill={foulCardColors[card]} stroke={card === 'second-yellow' ? foulCardColors.yellow : '#071529'} strokeWidth="2" />
        : <circle key={i} cx={x * 6.3} cy={y * 4.08} r="5.5" stroke="#071529" strokeWidth="1.5" fill={foulColors[zone]} fillOpacity=".9" />)}
    </svg>
    {!points.length && <span style={{ position: 'absolute', top: 184, width: 630, justifyContent: 'center',
      backgroundColor: '#0b1330', fontSize: 24, padding: 8 }}>{mapText[locale].unavailable}</span>}
  </div>;
}

export function mapPoster(report: FoulMapSummary, locale: SiteLanguage) {
  const { total, title, scope, sources, selected, plotted, coverage, zones, cards } = report;
  return <div style={{ ...column, width: 1200, height: 630, justifyContent: 'space-between', padding: '27px 48px',
    backgroundColor: '#0b1330', color: 'white', fontFamily: 'Geist', fontWeight: 500 }}>
    <div style={column}>
      <div style={row}>
        <span style={{ ...strong, fontSize: 44 }}>{title}</span>
        <span style={{ ...strong, fontSize: 27, color: foulColors.right }}>yamalverse.com</span>
      </div>
      <div style={{ ...row, fontSize: 23, color: muted, marginTop: 8 }}>
        <span>{scope}</span>
        <span>{selected}</span>
      </div>
    </div>
    <div style={row}>
      {pitch(report, locale)}
      <div style={{ ...column, width: 423, height: 408, justifyContent: 'space-between' }}>
        <div style={{ ...row, paddingBottom: 8, borderBottom: rule }}>
          <span style={{ ...strong, fontSize: 65, color: foulColors.right }}>{total}</span>
          <div style={{ ...column, alignItems: 'flex-end', color: muted }}>
            <span style={{ fontSize: 19 }}>{mapText[locale].plotted}</span>
            <span style={{ ...strong, fontSize: 28, marginTop: 3 }}>{plotted}</span>
          </div>
        </div>
        {zones.map(({ key, label, count }) => <div key={key} style={{ ...row, opacity: count === null ? .45 : 1 }}>
          <div style={{ ...row, fontSize: 22 }}>
            <span style={{ width: 13, height: 13, borderRadius: 7, marginRight: 12, backgroundColor: foulColors[key] }} />
            <span>{label}</span>
          </div>
          <div style={{ ...row, width: 178 }}>
            <div style={{ display: 'flex', width: 106, height: 7, backgroundColor: '#25375b', borderRadius: 4 }}>
              <div style={{ width: (count ?? 0) * 106 / total, height: 7, backgroundColor: foulColors[key], borderRadius: 4 }} />
            </div>
            <span style={{ ...strong, fontSize: 31 }}>{count ?? '–'}</span>
          </div>
        </div>)}
        <div style={{ ...column, paddingTop: 15, borderTop: rule }}>
          <span style={{ color: muted, fontSize: 18 }}>{note[locale]}</span>
          <div style={{ ...row, marginTop: 9 }}>
            {cards.map(({ key, label, count }) => <div key={key} style={{ ...column, alignItems: 'flex-start' }}>
              <div style={row}>
                <span style={{ width: 13, height: 18, borderRadius: 2, marginRight: 8, backgroundColor: foulCardColors[key],
                  border: key === 'second-yellow' ? '2px solid ' + foulCardColors.yellow : '0px solid transparent' }} />
                <span style={{ ...strong, fontSize: 27 }}>{count || '–'}</span>
              </div>
              <span style={{ marginTop: 2, fontSize: 17 }}>{label}</span>
            </div>)}
          </div>
        </div>
      </div>
    </div>
    <div style={{ ...row, fontSize: 20, color: muted, borderTop: rule, paddingTop: 14 }}>
      <div style={row}>
        <span>{mapText[locale].attack}</span>
        <svg width="48" height="24" viewBox="0 0 48 24">
          <path d="M10 12H46M36 2L46 12L36 22" fill="none" stroke={foulColors.right} strokeWidth="3" />
        </svg>
      </div>
      <span>{sources + ' · ' + coverage}</span>
    </div>
  </div>;
}
