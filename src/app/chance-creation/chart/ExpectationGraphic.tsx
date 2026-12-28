import type { CSSProperties } from 'react';
import type { ChanceCreationReport } from '../../lib/chanceCreation';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { expectationLabels, seriesLabels } from '../expectationLabels';
import { chanceLabels } from '../labels';
import { finishingLabels, metric } from '../recipientFinishingLabels';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: 1080 };
const muted = '#b6c8e3';
const rule = '1px solid #2e4162';
const tone = (n: number) => n > 0 ? '#5eead4' : n < 0 ? '#fda4af' : '#f8fbff';

function Marker({ value, max, square }: { value: number; max: number; square: boolean }) {
  const x = 180 + 170 * value / max;
  const r = square ? 9 : 7;
  return <svg width="280" height="25" viewBox="0 0 360 32">
    <path d="M10 16H350" stroke="#354663" strokeWidth="2" />
    <path d="M10 10V22M95 10V22M265 10V22M350 10V22" stroke="#667997" strokeWidth="1.5" />
    <path d="M180 2V30" stroke="#9baeca" strokeWidth="2" />
    <path d={'M180 16H' + x} stroke={tone(value)} strokeWidth={r} />
    <circle cx={x} cy="16" r={r} fill={tone(value)} />
  </svg>;
}

export default function ExpectationGraphic({ report, locale, square }: {
  report: ChanceCreationReport; locale: SiteLanguage; square: boolean;
}) {
  const group = report.expected;
  if (!group) return null;
  const rows = group.rows.slice(0, square ? 10 : 6);
  const { actual, estimate, difference, dimension, label } = seriesLabels(group, locale);
  const t = expectationLabels[locale], f = finishingLabels[locale];
  const format = (n: number, signed = false) => metric(n, locale, signed);
  const max = Math.max(0.01, ...rows.map(r => Math.abs(r.difference)));
  const crop = rows.length < group.rows.length ? ' · ' + rows.length + '/' + group.rows.length : '';
  const note = group.kind === 'xg' ? [
    group.others.length && f.omitted + ': ' + group.others[0].model,
    group.excluded && f.excluded + ': ' + group.excluded,
  ].filter(Boolean).join(' · ') : '';
  const size = square ? 27 : 22;
  const height = Math.min(square ? 146 : 80, (square ? 680 : 232) / rows.length);
  const detail = group.kind === 'xg' ? f.shots : chanceLabels[locale].matches;
  return <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
    width: 1080, height: square ? 885 : 350, fontSize: size, whiteSpace: 'nowrap' }}>
    <div style={{ ...row, height: square ? 116 : 62, borderBottom: rule }}>
      {[[actual, group.actual], [estimate, format(group.estimate)], [difference, format(group.difference, true)]].map(([key, value]) =>
        <div key={key} style={{ display: 'flex', alignItems: 'center', color: muted }}>
          <span>{key}</span>
          <span style={{ marginLeft: 16, fontSize: square ? 58 : 38, fontWeight: 800, letterSpacing: '-0.04em',
            color: key === difference ? tone(group.difference) : '#f8fbff' }}>{value}</span>
        </div>)}
    </div>
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ ...row, color: muted, height: square ? 65 : 35, fontSize: size - 2, borderBottom: rule }}>
        <span style={{ width: 315 }}>{dimension}</span>
        <div style={{ ...row, width: 110, justifyContent: 'center' }}>{detail}</div>
        <div style={{ ...row, width: 228, justifyContent: 'center', fontSize: square ? 22 : 19 }}>{actual} / {estimate}</div>
        <div style={{ ...row, width: 280 }}>
          <span>{format(-max)}</span><span>0</span><span>{format(max, true)}</span>
        </div>
        <div style={{ ...row, width: 105, justifyContent: 'flex-end' }}>+/−</div>
      </div>
      {rows.map(r => {
        const name = label(r.label);
        return <div key={r.label} style={{ ...row, height, borderBottom: rule }}>
          <span style={{ width: 315, fontSize: Math.min(size, 510 / name.length), fontWeight: 700 }}>{name}</span>
          <div style={{ ...row, width: 110, justifyContent: 'center' }}>{group.kind === 'xg' ? r.shots : r.matches}</div>
          <div style={{ ...row, width: 228, justifyContent: 'center' }}>{r.actual} / {format(r.estimate)}</div>
          <Marker value={r.difference} max={max} square={square} />
          <div style={{ ...row, width: 105, justifyContent: 'flex-end', fontWeight: 800, color: tone(r.difference) }}>{format(r.difference, true)}</div>
        </div>;
      })}
    </div>
    <div style={{ ...row, color: muted, fontSize: size - 3 }}>
      <span>{t.leaders + crop}</span>
      <span>{note}</span>
      <span>{actual} − {estimate}</span>
    </div>
  </div>;
}
