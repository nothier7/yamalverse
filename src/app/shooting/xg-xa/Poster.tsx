import type { CSSProperties } from 'react';
import { comparisonPlot, metricName, type ExpectedReport } from '../../lib/expectedReport';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { gameDate } from '../../localizedGames/matchText';
import { context, decimal } from '../labels';
import { observedName, sampleSize, text } from './labels';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const column: CSSProperties = { display: 'flex', flexDirection: 'column' };
const muted = '#b8c8e1';
const actual = '#5eead4';
const model = '#fcd586';

export function poster(report: ExpectedReport, locale: SiteLanguage) {
  const { filters: { stat }, points, totals } = report;
  const t = text[locale];
  const chart = comparisonPlot(points, 1000, 206);
  const last = points.at(-1);
  const label = observedName(stat, locale);
  return (
    <div style={{ ...column, width: 1200, height: 630, padding: '35px 50px', justifyContent: 'space-between',
      backgroundColor: '#0e1431', color: 'white', fontFamily: 'Geist', fontSize: 24, fontWeight: 500 }}>
      <div style={row}>
        <span style={{ fontWeight: 800, fontSize: 44, letterSpacing: '-0.035em' }}>{'Lamine Yamal · ' + label + ' vs ' + metricName[stat]}</span>
        <span style={{ fontWeight: 800 }}>yamalverse.com</span>
      </div>
      <div style={{ ...row, color: muted }}>
        <span>{context(report, locale)}</span>
        <span>{sampleSize(report, locale)}</span>
      </div>
      {totals && last ? <div style={{ ...column, height: 395, justifyContent: 'space-between' }}>
        <div style={{ ...row, marginTop: 8 }}>
          {[
            [label, String(totals.count), actual],
            [metricName[stat], decimal(totals.sum, locale), model],
            [t.difference, decimal(totals.difference, locale, true), 'white'],
          ].map(([name, value, color]) => <div key={name} style={{ ...row, color }}>
            <span style={{ fontSize: 60, marginRight: 14, fontWeight: 800 }}>{value}</span>
            <span>{name}</span>
          </div>)}
        </div>
        <div style={{ ...row, paddingRight: 10 }}>
          <div style={{ ...column, height: 232, justifyContent: 'space-between', color: muted, fontSize: 20 }}>
            {chart.ticks.slice().reverse().map(n => <span key={n}>{n}</span>)}
          </div>
          <svg width="1020" height="226" viewBox="0 0 1020 226">
            {chart.ticks.map(n => <line key={n} x1="10" x2="1010" y1={10 + chart.y(n)} y2={10 + chart.y(n)} stroke="#344568" />)}
            <path d={chart.sum} transform="translate(10 10)" stroke={model} strokeWidth="5" strokeDasharray="10 6" fill="none"/>
            <path d={chart.count} transform="translate(10 10)" stroke={actual} strokeWidth="5" strokeLinejoin="round" fill="none"/>
            <circle cx="1010" cy={10 + chart.y(last.sum)} r="7" fill={model} />
            <circle cx="1010" cy={10 + chart.y(last.count)} r="7" fill={actual} />
          </svg>
        </div>
        <div style={{ ...row, paddingLeft: 78, color: muted, fontSize: 21 }}>
          <span>{gameDate(points[0].date, locale, true)}</span>
          {points.length > 1 && <span>{gameDate(last.date, locale, true)}</span>}
        </div>
      </div> : <div style={{ display: 'flex' }}>{t.unavailable}</div>}
      <div style={{ ...row, color: muted, borderTop: '1px solid #344568', paddingTop: 13 }}>
        <span>{t.running}</span>
        <span>{metricName[stat] + ' · FotMob'}</span>
      </div>
    </div>
  );
}
