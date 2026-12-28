import type { CSSProperties } from 'react';
import type { ChanceCreationReport } from '../../lib/chanceCreation';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { heat, pitchHeight, ZonePitch } from '../ZonePitch';
import { zoneLabels } from '../zoneLabels';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const col: CSSProperties = { ...row, flexDirection: 'column' };

export default function ZonesGraphic({ report, locale, square }: {
  report: ChanceCreationReport; locale: SiteLanguage; square: boolean;
}) {
  const { zones, shots } = report;
  if (!zones) return null;
  const t = zoneLabels[locale];
  const height = pitchHeight(zones.rows);
  const scale = Math.min((square ? 1040 : 580) / 720, (square ? 570 : 302) / height);
  const peak = Math.max(...zones.cells.map(c => c.keys.length));
  return <div style={{ ...row, width: 1080, height: square ? 885 : 350, flexDirection: square ? 'column' : 'row' }}>
    <div style={{ ...col, width: square ? 1080 : 580 }}>
      <div style={{ ...row, width: '100%', fontSize: square ? 34 : 25, marginBottom: 12 }}>
        <span>{t.shots}</span><span style={{ color: '#99f6e4', fontWeight: 800 }}>{zones.mapped + ' / ' + shots.length}</span>
      </div>
      <div style={{ display: 'flex', position: 'relative', width: 720 * scale, height: height * scale }}>
        <ZonePitch zones={zones} width={720 * scale} />
        {zones.cells.map(({ keys }, i) => keys.length ? <div key={i} style={{
          ...row, position: 'absolute', left: (20 + i % 5 * 136) * scale, top: (24 + Math.floor(i / 5) * 87.5) * scale,
          width: 136 * scale, height: 87.5 * scale, justifyContent: 'center', fontSize: scale * 36, fontWeight: 800,
          color: heat(keys.length, peak, true).color,
        }}>{keys.length}</div> : null)}
      </div>
    </div>
    <div style={{ ...col, width: square ? 1080 : 455, height: square ? 225 : 340 }}>
      <div style={{ ...row, width: '100%', fontSize: square ? 26 : 21, color: '#ffda8b' }}>
        <span>{t.assists}</span><span>{t.reports}</span>
      </div>
      <div style={{ ...row, width: '100%', height: square ? 172 : 302, flexDirection: square ? 'row' : 'column' }}>
        {(['delivery', 'reception'] as const).map(layer => {
          const count = layer === 'delivery' ? zones.origins : zones.receipts;
          return <div key={layer} style={{ ...col, width: square ? 515 : 455 }}>
            <div style={{ ...row, width: '100%', fontSize: square ? 28 : 24, marginBottom: 9 }}>
              <span>{t[layer]}</span><span style={{ fontWeight: 800 }}>{zones.goals ? count + ' / ' + zones.goals : '—'}</span>
            </div>
            <div style={{ ...row, width: '100%' }}>
              {zones[layer].map(({ lane, events }) => <div key={lane} style={{
                ...col, ...heat(events.length, count), justifyContent: 'center', width: square ? 168 : 148,
                height: square ? 116 : 89, fontSize: square ? 23 : 20,
              }}>
                <span>{t[lane]}</span>
                <span style={{ fontSize: square ? 46 : 36, fontWeight: 800 }}>{events.length || '—'}</span>
              </div>)}
            </div>
          </div>;
        })}
      </div>
    </div>
  </div>;
}
