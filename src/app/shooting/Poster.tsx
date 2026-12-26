import type { CSSProperties } from 'react';
import { dateEs, type Locale } from '../lib/locale';
import { formatMatchDate } from '../lib/matchSummary';
import { linePath, plot, type ShootingReport } from '../lib/shooting';
import { context, decimal, labels, percent } from './labels';

const column: CSSProperties = { display: 'flex', flexDirection: 'column' };
const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const emphasis: CSSProperties = { display: 'flex', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1 };
const muted = '#becde7';
const rule = '1px solid #344568';

export function shootingPoster(report: ShootingReport, locale: Locale) {
  const { summary, trend, filters: { stat } } = report;
  const names = labels[locale];
  const line = summary[stat];
  const es = locale === 'es';
  const color = stat === 'conversion' ? '#5eead4' : '#a5b4fc';
  const { expected } = summary;
  const chart = plot(trend);
  const date = (iso: string) => es ? dateEs(iso, 'full') : formatMatchDate(iso, 'full');
  const totals = [
    [stat === 'conversion' ? names.goals : names.target, line.games ? line.made : '–'],
    [names.shots, line.games ? line.shots : '–'],
    [names.nonPenalty, summary.nonPenalty ?? '–'],
  ];
  return (
    <div style={{ ...column, width: 1200, height: 630, padding: '40px 48px', backgroundColor: '#0e1431',
      color: 'white', fontFamily: 'Geist', fontWeight: 500, justifyContent: 'space-between' }}>
      <div style={{ ...row, alignItems: 'flex-start' }}>
        <div style={column}>
          <div style={{ ...emphasis, fontSize: 49 }}>{'Lamine Yamal · ' + names[stat]}</div>
          <div style={{ display: 'flex', color: muted, fontSize: 26, marginTop: 14 }}>{context(report, locale)}</div>
        </div>
        <div style={{ ...emphasis, fontSize: 27, marginTop: 9 }}>yamalverse.com</div>
      </div>
      <div style={row}>
        <div style={{ ...column, width: 350 }}>
          <div style={{ ...emphasis, fontSize: 97, color }}>{percent(line.rate, locale)}</div>
          <div style={{ display: 'flex', color: muted, fontSize: 23, marginTop: 10, marginBottom: 22 }}>
            {line.games + '/' + summary.games + ' ' + (summary.games === 1 ? names.game : names.games)}
          </div>
          {totals.map(([label, value]) =>
            <div key={label} style={{ ...row, borderTop: rule, height: 58, fontSize: 24 }}>
              <span>{label}</span><span style={{ fontSize: 34, fontWeight: 800 }}>{value}</span>
            </div>)}
        </div>
        <div style={{ ...column, width: 690, paddingRight: 8 }}>
          {trend.some(p => p.rate !== null) ? (
            <div style={column}>
              <div style={{ ...row, marginBottom: 33, fontSize: 24 }}>
                <span style={{ fontWeight: 800 }}>{names.trend}</span>
                <span style={{ color }}>{(es ? 'Último: ' : 'Latest: ') + percent(trend[trend.length - 1].rate, locale)}</span>
              </div>
              <div style={row}>
                <div style={{ ...column, justifyContent: 'space-between', height: 242, color: muted, fontSize: 20 }}>
                  {[chart.top, chart.top / 2, 0].map(n => <span key={n}>{n + '%'}</span>)}
                </div>
                <svg width="620" height="230" viewBox="0 0 620 230">
                  {[5, 115, 225].map(y => <line key={y} x1="5" x2="615" y1={y} y2={y} stroke="#425276" />)}
                  <path transform="translate(5 5)" d={linePath(chart, 610, 220)} stroke={color}
                    strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  {chart.coordinates.map(({ x, y }, i, all) =>
                    y !== null && (i === all.length - 1 || (all[i - 1]?.y == null && all[i + 1]?.y == null))
                      ? <circle key={i} cx={5 + x * 610} cy={5 + y * 220} r="5" fill={color} /> : null)}
                </svg>
              </div>
              <div style={{ ...row, marginLeft: 64, marginTop: 10, color: muted, fontSize: 20 }}>
                <span>{date(trend[0].to)}</span>{trend.length > 1 && <span>{date(trend[trend.length - 1].to)}</span>}
              </div>
            </div>
          ) : (
            <div style={{ ...column, paddingLeft: 60 }}>
              {(['conversion', 'accuracy'] as const).map(metric => (
                <div key={metric} style={{ ...column, marginBottom: 28 }}>
                  <div style={{ ...row, fontSize: 29, marginBottom: 14 }}>
                    <span>{names[metric]}</span><span>{percent(summary[metric].rate, locale)}</span>
                  </div>
                  <div style={{ display: 'flex', height: 16, backgroundColor: '#253355' }}>
                    <div style={{ display: 'flex', backgroundColor: metric === 'conversion' ? '#5eead4' : '#a5b4fc', width: (summary[metric].rate ?? 0) + '%' }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div style={{ ...row, color: muted, fontSize: 23, borderTop: rule, paddingTop: 18 }}>
        <span>{expected ? names.goals + ': ' + expected.goals + '   ·   xG: ' + decimal(expected.xg, locale)
          : es ? 'xG no disponibles' : 'xG unavailable'}</span>
        <span>{(es ? 'Partidos con xG: ' : 'Games with xG: ') + (expected?.games ?? 0) + '/' + summary.games}</span>
      </div>
    </div>
  );
}
