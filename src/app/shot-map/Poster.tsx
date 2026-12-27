import type { CSSProperties } from 'react';
import type { ShotReport } from '../lib/shotMap';
import type { SiteLanguage } from '../lib/siteLanguages';
import { labels } from '../shooting/labels';
import { colors, frames, position, radius, results, resultText } from './geometry';
import { names, scope } from './labels';

const row: CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center' };
const column: CSSProperties = { display: 'flex', flexDirection: 'column' };
const strong: CSSProperties = { fontWeight: 800, lineHeight: 1.06, letterSpacing: '-0.035em' };
const muted = '#bfd0eb';
const rule = '1px solid #374767';

function plot({ visible, filters: { view } }: ShotReport, size: number) {
  const { width, height, lines } = frames[view];
  const pitch = view === 'pitch';
  const sorted = visible.toSorted((a, b) => Number(a.result === 'goal') - Number(b.result === 'goal'));
  return <svg width={size} height={Math.round(size * height / width)} viewBox={'0 0 ' + width + ' ' + height}>
    {pitch ? <rect x="20" y="24" width="680" height="525" fill="#10263f" /> :
      <path d="M250.2 30.2V249.8M469.8 30.2V249.8M30.6 140H689.4" stroke="#7695b7" strokeWidth="1.5" strokeDasharray="7 8" />}
    <path d={lines} fill="none" stroke={pitch ? '#6d8ea9' : '#bdcfe2'} strokeWidth={pitch ? 2 : 5} strokeLinejoin="round" />
    {sorted.map(shot => {
      const { x, y } = position(shot, view);
      return <circle key={shot.id} cx={x} cy={y} r={radius(shot, view)} fill={colors[shot.result]}
        fillOpacity={shot.result === 'goal' ? 1 : 0.7} stroke={shot.provider === '365Scores' ? '#fff' : '#0b1330'} strokeWidth={shot.provider === '365Scores' ? 2 : 1.5} />;
    })}
  </svg>;
}

export function poster(report: ShotReport, locale: SiteLanguage, square: boolean) {
  const t = names[locale];
  const l = labels[locale];
  const { filters: { view, part, goalsOnly }, summary, covered, count } = report;
  const pitch = view === 'pitch';
  const size = square ? pitch ? 884 : 1110 : pitch ? 478 : 692;
  const key = results.filter(result => report.visible.some(shot => shot.result === result));
  const textSize = square ? 29 : 23;
  const title = [t[view], part === 'all' ? '' : t[part], goalsOnly ? t.goalsOnly : ''].filter(Boolean).join(' · ');
  const stats = [
    { label: l.shots, value: summary.attempts, color: '#ffffff' },
    { label: l.target, value: summary.target, color: colors.saved },
    { label: l.goals, value: summary.goals, color: colors.goal },
  ];
  return <div style={{ ...column, width: '100%', height: '100%', justifyContent: 'space-between', color: '#ffffff',
    backgroundColor: '#0b1330', padding: square ? '42px 45px' : '28px 46px', fontFamily: 'Geist', fontWeight: 500 }}>
    <div style={column}>
      <div style={row}>
        <span style={{ ...strong, fontSize: square ? 60 : 43 }}>Lamine Yamal</span>
        <span style={{ ...strong, fontSize: square && title.length < 34 ? 39 : 28, color: colors.saved }}>{title}</span>
      </div>
      <span style={{ color: muted, fontSize: textSize, marginTop: 9 }}>{scope(report, locale)}</span>
    </div>
    <div style={{ ...row, flexDirection: square ? 'column' : 'row' }}>
      <div style={{ ...column, alignItems: 'center' }}>
        {plot(report, size)}
        {key.length > 0 && <div style={{ ...row, fontSize: square ? 25 : 18, marginTop: 4 }}>
          {key.map(result => <div key={result} style={{ ...row, margin: square ? '0 14px' : '0 7px' }}>
            <span style={{ width: square ? 16 : 12, height: square ? 16 : 12, backgroundColor: colors[result], borderRadius: '50%', marginRight: 6 }} />
            <span>{resultText[locale][result]}</span>
          </div>)}
        </div>}
      </div>
      <div style={{ ...row, flexDirection: square ? 'row' : 'column',
        width: square ? '100%' : 1060 - size, marginTop: square ? 25 : 0 }}>
        {stats.map(stat => <div key={stat.label} style={{ ...row, flexDirection: square ? 'column-reverse' : 'row',
          width: square ? '31%' : '100%', color: stat.color, padding: '12px 0', borderTop: rule }}>
          <span style={{ fontSize: square ? 32 : 27 }}>{stat.label}</span>
          <span style={{ ...strong, fontSize: square ? 76 : 57 }}>{covered ? stat.value : '—'}</span>
        </div>)}
      </div>
    </div>
    <div style={{ ...row, borderTop: rule, paddingTop: square ? 24 : 15, fontSize: textSize, color: muted }}>
      <div style={row}>
        {covered > report.supplemental && <span>FotMob</span>}
        {report.supplemental > 0 && <div style={{ ...row, marginLeft: covered > report.supplemental ? 14 : 0 }}>
          <span style={{ width: 14, height: 14, borderRadius: '50%', border: '2px solid #fff', marginRight: 6 }} />
          <span>365Scores</span>
        </div>}
        <span style={{ marginLeft: 15 }}>{covered ? t.coverage + ': ' + covered + '/' + count : t.missing}</span>
      </div>
      <span style={{ ...strong, color: 'white' }}>yamalverse.com</span>
    </div>
  </div>;
}
