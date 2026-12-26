import type { CSSProperties } from 'react';
import type { ChartData } from '../lib/chartBuilder';
import { chartColors as c } from '../lib/chartColors';
import { formatMatchDate } from '../lib/matchSummary';
import { chartPlot, colors } from './ChartGraphic';

const column: CSSProperties = { display: 'flex', flexDirection: 'column' };
const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const tick: CSSProperties = { position: 'absolute', display: 'flex', alignItems: 'center', height: 32 };
const rule = '2px solid ' + c.grid;

export function chartPoster(chart: ChartData) {
  const { matches, series, team, period, view } = chart;
  const { marks, labels, levels } = chartPlot(chart, 274);
  const range = [...new Set([matches[0].date, matches[matches.length - 1].date])]
    .map(date => formatMatchDate(date, 'full')).join(' – ');
  return <div style={{ ...column, justifyContent: 'space-between', width: 1200, height: 630, paddingBottom: 24,
    fontFamily: 'Geist', fontWeight: 500, color: c.title, backgroundColor: c.sheet }}>
    <div style={{ ...row, backgroundColor: c.header, padding: '24px 48px' }}>
      <div style={column}>
        <span style={{ fontSize: 54, letterSpacing: '-0.04em', fontWeight: 800 }}>Lamine Yamal</span>
        <span style={{ fontSize: 26, color: c.muted }}>{team} · {period} · {range}</span>
      </div>
      <div style={{ ...row, fontSize: 30, fontWeight: 800, letterSpacing: '-0.04em' }}>
        <svg width="62" height="24" viewBox="0 0 62 24">
          <path d="M0 22L20 2H34L14 22Z" fill={c.gold}/>
          <path d="M22 22L42 2H56L36 22Z" fill={c.focus}/>
        </svg>
        yamalverse.com
      </div>
    </div>
    <div style={{ ...row, padding: '0 48px 0 24px' }}>
      <div style={{ display: 'flex', width: 720, height: 340, color: c.muted, fontSize: 22 }}>
        <svg width="720" height="340" viewBox="0 0 720 340">{marks}</svg>
        {levels.map(t => <div key={t.label} style={{ ...tick, top: t.y - 16, left: 0, width: t.x,
          justifyContent: 'flex-end' }}>{t.label}</div>)}
        {labels.map(t => <div key={t.label} style={{ ...tick, top: t.y - 16, left: t.x - 40, width: 80,
          justifyContent: 'center' }}>{t.label}</div>)}
      </div>
      <div style={{ ...column, width: 380 }}>
        {series.map(({ key, label, total, coverage }, i) => <div key={key}
          style={{ ...column, padding: '14px 0', borderTop: i ? rule : 'none' }}>
          <div style={{ ...row, justifyContent: 'flex-start', color: colors[i], fontSize: 26, fontWeight: 800 }}>
            <svg width="48" height="14" viewBox="0 0 48 14">
              <path d="M0 7H38" stroke={colors[i]} strokeWidth="6"
                strokeDasharray={i && chart.style === 'line' ? '11 6' : undefined}/>
            </svg>
            {label}
          </div>
          <div style={{ ...row, marginTop: 4 }}>
            <span style={{ fontSize: total !== null && total >= 10000 ? 50 : 60, fontWeight: 800, letterSpacing: '-0.04em' }}>
              {total === null ? '—' : total.toLocaleString('en-US')}
            </span>
            <span style={{ fontSize: 20, color: c.muted }}>{coverage}/{matches.length} {matches.length === 1 ? 'match' : 'matches'}</span>
          </div>
        </div>)}
      </div>
    </div>
    <div style={{ ...row, margin: '0 48px', borderTop: rule, paddingTop: 16, fontSize: 21 }}>
      <span>{view === 'form' ? 'Per match' : 'Running total'} · Match number{chart.partial ? ' · × Missing data' : ''}</span>
      <span style={{ color: c.muted }}>Yamalverse match archive{chart.usesAssists ? ' · Opta assist definition' : ''}</span>
    </div>
  </div>;
}
