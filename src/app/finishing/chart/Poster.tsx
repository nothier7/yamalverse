import type { CSSProperties } from 'react';
import { chartColors } from '../../lib/chartColors';
import type { FinishReport } from '../../lib/finishing';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { gameDate } from '../../localizedGames/matchText';
import { decimal, labels } from '../../shooting/labels';
import { copy, rolling, subject } from '../labels';
import { colors, plot } from '../plot';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const column: CSSProperties = { display: 'flex', flexDirection: 'column' };
const strong: CSSProperties = { fontWeight: 800, lineHeight: 1, letterSpacing: '-0.035em' };
const width = 1040;

export function poster(report: FinishReport, lang: SiteLanguage, square: boolean) {
  const { trend, summary, count, games, span } = report;
  if (!summary) throw Error('Missing finishing sample');
  const height = square ? 450 : 206;
  const chart = plot(trend, width, height);
  const t = copy[lang];
  const last = trend.length - 1;
  const names = { goals: labels[lang].goals, xg: 'xG', xgot: 'xGOT' };
  const date = (i: number) => gameDate(trend[i].end, lang, true);
  return <div style={{ ...column, width: 1200, height: square ? 1200 : 630, padding: square ? '62px 56px' : '28px 56px',
    backgroundColor: chartColors.sheet, justifyContent: 'space-between', fontFamily: 'Geist', color: chartColors.title, fontWeight: 500, fontSize: square ? 29 : 22 }}>
    <div style={{ ...row, color: chartColors.muted }}>
      <span>{subject(report, lang)}</span>
      <span>{t.sample + ' · ' + games.length + '/' + count}</span>
    </div>
    <div style={row}>
      <span style={{ ...strong, fontSize: square ? 73 : 55 }}>Lamine Yamal</span>
      <span style={{ ...strong, fontSize: square ? 40 : 34 }}>{t.title}</span>
    </div>
    <div style={{ ...row, paddingTop: square ? 34 : 16, borderTop: '2px solid ' + chartColors.grid }}>
      {(['goals','xg','xgot'] as const).map(key =>
        <div key={key} style={{ ...row, color: colors[key] }}>
          <svg width="40" height="24">
            {key === 'goals' ? <rect x="10" y="0" width="20" height="24" fill={colors.goals} fillOpacity=".6"/> :
              <line x1="0" x2="40" y1="12" y2="12" stroke={colors[key]} strokeWidth="5" strokeDasharray={key === 'xg' ? '9 5' : undefined}/>}
          </svg>
          <span style={{ marginLeft: 10 }}>{names[key]}</span>
          <span style={{ ...strong, fontSize: square ? 61 : 47, marginLeft: 16 }}>
            {key === 'goals' ? summary.goals : decimal(summary[key], lang)}
          </span>
        </div>)}
    </div>
    <div style={{ ...column, color: chartColors.muted }}>
      <span>{rolling(span, lang)}</span>
      <div style={{ display: 'flex', position: 'relative', height: height + 44, marginLeft: 48 }}>
        {chart.ticks.map(tick => <span key={tick} style={{ position: 'absolute', right: width + 14, top: chart.y(tick) + (square ? 3 : 7) }}>{tick}</span>)}
        <svg width={width} height={height + 44} viewBox={'0 0 ' + width + ' ' + (height + 44)}>
          <g transform="translate(0 22)">
            {chart.ticks.map(tick => <line key={tick} x1="0" x2={width} y1={chart.y(tick)} y2={chart.y(tick)} stroke={chartColors.grid} strokeWidth="2" />)}
            <path d={chart.bars} fill={colors.goals} fillOpacity=".34"/>
            {(['xg','xgot'] as const).map(key => <g key={key}>
              <path d={chart[key]} fill="none" stroke={colors[key]} strokeLinejoin="round" strokeLinecap="round"
                strokeWidth={square ? 6 : 4} strokeDasharray={key === 'xg' ? '11 8' : undefined}/>
              <circle cx={chart.x(last)} cy={chart.y(trend[last][key])} r="6" fill={colors[key]}/>
            </g>)}
          </g>
        </svg>
      </div>
      <div style={{ ...row, marginLeft: 48 }}>
        <span>{date(0)}</span>{last > 0 && <span>{date(last)}</span>}
      </div>
    </div>
    {square && <span style={{ color: chartColors.muted, fontSize: 25 }}>{t.coverage}</span>}
    <div style={{ ...row, borderTop: '2px solid ' + chartColors.grid, paddingTop: square ? 24 : 13 }}>
      <span style={{color:chartColors.muted}}>xG · xGOT / FotMob</span>
      <span style={strong}>yamalverse.com</span>
    </div>
  </div>;
}
