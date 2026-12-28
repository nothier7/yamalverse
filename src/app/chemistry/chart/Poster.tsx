import type { CSSProperties } from 'react';
import type { PartnerReport } from '../../lib/chemistry';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { blue, canvas, connections, gold, height, layout } from '../Network';
import { scope, copy, sources } from '../labels';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const col: CSSProperties = { display: 'flex', flexDirection: 'column' };
const muted = '#c8d8e9';

function graphic(report: PartnerReport, scale: number) {
  const text = (x: number, y: number, value: string, color: string, size: number) =>
    <div key={x + '/' + y} style={{
      display: 'flex', position: 'absolute', color, left: (x - 55) * scale, top: (y - 10) * scale,
      width: 110 * scale, height: 20 * scale, alignItems: 'center', justifyContent: 'center',
      fontSize: size * scale, fontWeight: 800, whiteSpace: 'nowrap', letterSpacing: '-0.03em',
    }}>{value}</div>;
  return <div style={{ display: 'flex', position: 'relative', width: canvas * scale, height: height * scale }}>
    {connections(report, canvas * scale, height * scale)}
    {text(canvas / 2, height / 2, 'Yamal', 'white', 14)}
    {layout(report).flatMap(({ pair, x, y, label, initials, active, top }) => [
      text(x, y, initials, active ? '#0b1330' : 'white', 14),
      text(x, top ? y - 50 : y + 32, label.normalize('NFC'), muted, 13),
      text(x, top ? y - 33 : y + 49, String(pair[report.metric]),
        report.metric === 'received' ? gold : active || report.metric === 'sent' ? blue : 'white', 15),
    ])}
  </div>;
}

export function poster(report: PartnerReport, locale: SiteLanguage, square: boolean) {
  const t = copy[locale];
  const { selected: pair } = report;
  const stats = [
    { title: t.total, number: pair.total, color: 'white' },
    { title: t.sent, number: pair.sent, color: blue },
    { title: t.received, number: pair.received, color: gold },
  ];
  return <div style={{
    ...col, backgroundColor: '#0b1330', width: '100%', height: '100%', padding: square ? '42px 64px' : '28px 50px',
    fontFamily: 'Geist, GeistExt', fontWeight: 500, color: 'white', justifyContent: 'space-between',
  }}>
    <div style={{ ...row, fontSize: square ? 33 : 26, fontWeight: 800 }}>
      <span style={{ color: blue }}>Lamine Yamal · {t.report} · {t[report.metric]}</span>
      <span>yamalverse.com</span>
    </div>
    <div style={{ ...row, flexDirection: square ? 'column' : 'row' }}>
      {graphic(report, square ? 2.25 : 1.44)}
      <div style={{ ...col, width: square ? '100%' : 520, alignItems: square ? 'center' : 'flex-start' }}>
        <span style={{ fontSize: square ? 48 : 40, fontWeight: 800, letterSpacing: '-0.03em' }}>
          {pair.name.normalize('NFC')}
        </span>
        <span style={{ color: muted, fontSize: square ? 28 : 24 }}>{t.linked}: {pair.games}</span>
        <div style={{ ...row, marginTop: 20, width: '100%', flexDirection: square ? 'row' : 'column' }}>
          {stats.map(({ title, number, color }) => <div key={title}
            style={{ ...row, color, flexDirection: square ? 'column-reverse' : 'row', padding: '8px 0',
              width: square ? '32%' : '100%', borderTop: '1px solid #314163' }}>
            <span style={{ fontSize: square ? 30 : 27 }}>{title}</span>
            <span style={{ fontSize: square ? 62 : 48, fontWeight: 800 }}>{number}</span>
          </div>)}
        </div>
      </div>
    </div>
    <div style={{ ...row, color: muted, fontSize: square ? 27 : 23, paddingTop: 14, borderTop: '1px solid #314163' }}>
      <span>{sources(report)}</span><span>{scope(report, locale)}</span>
    </div>
  </div>;
}
