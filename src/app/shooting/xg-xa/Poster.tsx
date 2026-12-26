import type { CSSProperties } from 'react';
import { metricName, type ExpectedReport } from '../../lib/expectedReport';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { gameDate } from '../../localizedGames/matchText';
import { context, decimal } from '../labels';
import { observedName, sampleSize, text } from './labels';
import { colors, plot } from './plot';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const column: CSSProperties = { display: 'flex', flexDirection: 'column' };
const heavy: CSSProperties = { fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1 };
const width = 940;
const height = 228;

export function poster(report: ExpectedReport, locale: SiteLanguage) {
  const { filters: { stat }, points, totals } = report;
  const t = text[locale];
  const chart = plot(points, width, height);
  const last = points.at(-1);
  const label = observedName(stat, locale);
  const metric = metricName[stat];
  const dates = last ? gameDate(points[0].date, locale, true) +
    (points.length > 1 ? ' – ' + gameDate(last.date, locale, true) : '') : '';
  return (
    <div style={{ ...column, width: 1200, height: 630, padding: '32px 50px', justifyContent: 'space-between',
      backgroundColor: colors.ink, color: 'white', fontFamily: 'Geist', fontSize: 23, fontWeight: 500 }}>
      <div style={{ ...row, color: colors.text }}>
        <span>{context(report, locale)}</span>
        <span>{sampleSize(report, locale)}</span>
      </div>
      <div style={row}>
        <span style={{ ...heavy, fontSize: 54 }}>Lamine Yamal</span>
        <span style={{ ...heavy, fontSize: 33 }}>{label + ' vs ' + metric}</span>
      </div>
      {totals && last ? <div style={{ ...column, height: 382, justifyContent: 'space-between' }}>
        <div style={{ ...row, paddingTop: 18, borderTop: '1px solid ' + colors.line }}>
          {[
            [label, String(totals.count), colors.actual],
            [metric, decimal(totals.sum, locale), colors.estimate],
            [t.difference, decimal(totals.difference, locale, true), 'white'],
          ].map(([name, value, color], i) => <div key={name} style={{ ...row, color }}>
            {i < 2 && <svg width="42" height="16" viewBox="0 0 42 16">
              <line x1="0" y1="8" x2="42" y2="8" stroke={color} strokeWidth="5" strokeDasharray={i ? '9 6' : undefined} />
            </svg>}
            <span style={{ marginLeft: 12 }}>{name}</span>
            <span style={{ ...heavy, marginLeft: 15, fontSize: 50 }}>{value}</span>
          </div>)}
        </div>
        <div style={{ display: 'flex', position: 'relative', width: 1100, height: 282 }}>
          {chart.ticks.map(n => <span key={n} style={{
            position: 'absolute', top: 2 + chart.y(n), right: 1068, fontSize: 21, color: colors.text,
          }}>{n}</span>)}
          <svg width="1030" height="256" viewBox="0 0 1030 256" style={{ marginLeft: 46 }}>
            <g transform="translate(4 14)">
              {chart.ticks.map(n => <line key={n} x1="0" x2={width} y1={chart.y(n)} y2={chart.y(n)}
                stroke={colors.line} strokeWidth="1.5" />)}
              <path d={chart.gap} fill="#96bfff" fillOpacity=".18" />
              <path d={chart.count} stroke={colors.actual} strokeWidth="5" strokeLinejoin="round" fill="none" />
              <path d={chart.sum} stroke={colors.estimate} strokeWidth="4" strokeDasharray="10 8" strokeLinecap="round"
                strokeLinejoin="round" fill="none" />
              <line x1={width} x2={width + 24} y1={chart.y(last.sum)} y2={chart.offsets.estimate} stroke={colors.estimate} strokeWidth="2" />
              <line x1={width} x2={width + 24} y1={chart.y(last.count)} y2={chart.offsets.actual} stroke={colors.actual} strokeWidth="2" />
              <circle cx={width} cy={chart.y(last.sum)} r="10" fill={colors.ink} stroke={colors.estimate} strokeWidth="4" />
              <circle cx={width} cy={chart.y(last.count)} r="6" fill={colors.actual} stroke={colors.ink} strokeWidth="2" />
            </g>
          </svg>
          <span style={{ ...heavy, position: 'absolute', top: chart.offsets.actual + 1, left: 1022,
            fontSize: 25, color: colors.actual }}>{last.count}</span>
          <span style={{ ...heavy, position: 'absolute', top: chart.offsets.estimate + 1, left: 1022,
            fontSize: 25, color: colors.estimate }}>{decimal(last.sum, locale)}</span>
          {chart.matches.map(n => <span key={n} style={{ position: 'absolute', bottom: 0,
            left: 50 + chart.x(n - 1), transform: 'translateX(-50%)', color: colors.text, fontSize: 21 }}>{n}</span>)}
          <span style={{ position: 'absolute', bottom: 0, right: 0, color: colors.text, fontSize: 21 }}>{t.match}</span>
        </div>
      </div> : <div style={{ display: 'flex' }}>{t.unavailable}</div>}
      <div style={{ ...row, color: colors.text, borderTop: '1px solid ' + colors.line, paddingTop: 16, fontSize: 21 }}>
        <span>{[t.running, dates, metric + ' · FotMob'].filter(Boolean).join(' · ')}</span>
        <span style={{ ...heavy, fontSize: 25, color: 'white' }}>yamalverse.com</span>
      </div>
    </div>
  );
}
