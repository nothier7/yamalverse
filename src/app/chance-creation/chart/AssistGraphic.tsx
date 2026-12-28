import type { CSSProperties } from 'react';
import type { ChanceCreationReport } from '../../lib/chanceCreation';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { assistLabels } from '../assistLabels';
import { assistFlow, flowColors } from '../assistFlow';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const muted = '#bac9e0';

export default function AssistGraphic({ report, locale, square }: {
  report: ChanceCreationReport; locale: SiteLanguage; square: boolean;
}) {
  const { filters, anatomy } = report;
  if (!anatomy?.selected.length) return null;
  const a = assistLabels[locale];
  const { pass, finish } = filters;
  const active = [pass && a[pass], finish && a[finish]].filter(Boolean).join(' → ');
  const { left, right, ribbons } = assistFlow(anatomy, filters);
  const h = square ? 650 : 270;
  const caption = (center: number): CSSProperties => ({
    ...row, position: 'absolute', left: 0, top: (center * h / 400) - 21, width: 254, height: 42,
    fontSize: square ? 25 : 22, letterSpacing: '-0.025em',
  });
  return <div style={{ ...row, flexDirection: 'column', width: 1080, height: square ? 885 : 350 }}>
    <div style={{ ...row, width: 1080, fontSize: square ? 34 : 27, fontWeight: 800 }}>
      <span style={{ color: '#5eead4' }}>{active || a.chart}</span>
      <span>{a.assists + ': ' + anatomy.selected.length + (active ? ' / ' + anatomy.events.length : '')}</span>
    </div>
    <div style={{ ...row, width: 1080, height: h }}>
      <div style={{ display: 'flex', position: 'relative', width: 254, height: h }}>
        {left.map(r => <div key={r.key} style={{ ...caption(r.center), color: flowColors[r.key] }}>
          <span>{a[r.key]}</span><span style={{ fontWeight: 800, fontSize: square ? 38 : 29 }}>{r.count}</span>
        </div>)}
      </div>
      <svg width="524" height={h} viewBox="0 0 400 400" preserveAspectRatio="none">
        {ribbons.map(r => <path key={r.from + r.to} d={r.path} fill={flowColors[r.from]} fillOpacity={r.active ? 0.84 : 0.12}
          stroke="#0b1330" strokeWidth="1" />)}
      </svg>
      <div style={{ display: 'flex', position: 'relative', width: 254, height: h }}>
        {right.map(r => <div key={r.key} style={caption(r.center)}>
          <span style={{ fontWeight: 800, fontSize: square ? 38 : 29 }}>{r.count}</span><span>{a[r.key]}</span>
        </div>)}
      </div>
    </div>
    <div style={{ ...row, width: 1080, color: muted, fontSize: square ? 27 : 21 }}>
      <span>{a.documented + ': ' + anatomy.classified + '/' + anatomy.selected.length}</span>
      <span>{a.corner + ': ' + anatomy.selected.filter(s => s.phase === 'corner').length}</span>
    </div>
  </div>;
}
