import type { CSSProperties } from 'react';
import type { KeeperReport } from '../../lib/goalkeepers';
import { keeperMeetings } from '../../lib/goalkeeperRivalry';
import { keeperProfiles } from '../../lib/goalkeeperProfiles';
import { profileLabels } from './profileCopy';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { colors, frames, position } from '../../shot-map/geometry';
import { names as maps } from '../../shot-map/labels';
import { context, labels } from '../labels';
import { names } from './labels';

export function plot(report: Pick<KeeperReport, 'visible'>, size?: number) {
  const dense = report.visible.length > 50;
  const events = report.visible.toSorted((a, b) => Number(a.result === 'goal') - Number(b.result === 'goal'));
  return <svg aria-hidden="true" width={size ?? '100%'} height={size ? Math.round(size * 280 / 720) : undefined} viewBox="0 0 720 280">
    <rect x="30.6" y="30.2" width="658.8" height="219.6" fill="#122241" />
    <path d="M250.2 30.2V249.8M469.8 30.2V249.8M30.6 140H689.4" stroke="#627ea1" strokeWidth="1.5" strokeDasharray="7 8" />
    <path d={frames.goal.lines} fill="none" stroke="#d3e4fa" strokeWidth="5" strokeLinejoin="round" />
    {events.map(d => {
      if (!d.point) return null;
      const { x, y } = position(d.point, 'goal');
      return <circle key={d.id} cx={x} cy={y} r={dense ? 6 : 10}
        fill={colors[d.result]} fillOpacity={d.result === 'goal' ? 1 : 0.75} stroke="#0b1330" strokeWidth="1.5" />;
    })}
  </svg>;
}

export function stats(report: KeeperReport, locale: SiteLanguage) {
  const t = names[locale];
  return [
    { label: t.duels, value: report.summary.total, color: '#ffffff' },
    { label: labels[locale].goals, value: report.summary.goals, color: colors.goal },
    { label: t.saves, value: report.summary.saves, color: colors.saved },
  ];
}

const row: CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center' };
const bold: CSSProperties = { fontWeight: 800, lineHeight: 1.06, letterSpacing: '-0.035em' };
export function poster(report: KeeperReport, locale: SiteLanguage, square: boolean) {
  const t = names[locale];
  const profile = keeperProfiles.find(p => p.id === report.selected?.id);
  const title = report.selected ? 'vs ' + (profile?.name ?? report.selected.name) : t.title;
  const footer = profile
    ? (report.visible.some(d => d.provider === '365Scores') ? 'FotMob + 365Scores' : 'FotMob') +
      ' · ' + profileLabels[locale].meetings + ': ' + keeperMeetings(report).length
    : report.sources + ' · ' + maps[locale].coverage + ': ' + report.mapped + '/' + report.games.length;
  const size = square ? 1104 : 680;
  const column: CSSProperties = { ...row, flexDirection: 'column', alignItems: 'flex-start' };
  return <div style={{ ...column, width: '100%', height: '100%', color: 'white', padding: square ? 48 : 36,
    backgroundColor: '#0b1330', fontFamily: 'Geist, GeistExt', fontSize: square ? 29 : 23, fontWeight: 500 }}>
    <div style={column}>
      <span style={{ ...bold, fontSize: square ? 66 : 52 }}>Lamine Yamal {title.startsWith('vs ') ? '' : '· '}{title}</span>
      <span style={{ color: '#c4d2e9', marginTop: 10 }}>{context(report, locale)}</span>
    </div>
    <div style={{ ...row, width: '100%', flexDirection: square ? 'column' : 'row' }}>
      {plot(report, size)}
      <div style={{ ...row, flexDirection: square ? 'row' : 'column', width: square ? '100%' : 382 }}>
        {stats(report, locale).map(s => <div key={s.label} style={{ ...row, width: square ? '30%' : '100%',
          flexDirection: square ? 'column-reverse' : 'row', padding: '14px 0', borderTop: '1px solid #435273', color: s.color }}>
          <span style={{ fontSize: square ? 38 : 30 }}>{s.label}</span>
          <span style={{ ...bold, fontSize: square ? 86 : 61 }}>{s.value}</span>
        </div>)}
      </div>
    </div>
    <div style={{ ...row, width: '100%', borderTop: '1px solid #435273', paddingTop: 14 }}>
      <div style={{ ...column, color: '#c4d2e9' }}>
        <span>{footer}</span>
        {report.unplaced > 0 && <span>{t.omitted}: {report.unplaced}</span>}
      </div>
      <span style={bold}>yamalverse.com</span>
    </div>
  </div>;
}
