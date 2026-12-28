import type { CSSProperties } from 'react';
import { assistNetwork, networkLayout } from '../../lib/assistNetwork';
import type { ChanceCreationReport } from '../../lib/chanceCreation';
import { teamName } from '../../lib/footballNames';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { chanceLabels } from '../labels';
import { connectionColor, networkColors, networkLabels } from '../networkLabels';

type Props = { report: ChanceCreationReport; locale: SiteLanguage; square: boolean };
const flex: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };

export default function NetworkGraphic({ report, locale, square }: Props) {
  const { selected, rows, goals, total, club, spain } = assistNetwork(report);
  if (!goals.length) return null;
  const t = networkLabels[locale];
  const limit = square ? 30 : 22;
  const shown = rows.slice(0, limit);
  if (selected && !shown.includes(selected)) shown[limit - 1] = selected;
  const height = square ? 760 : 296;
  const margin = square ? 320 : 256;
  const width = 1080 - margin * 2;
  const nodes = networkLayout(shown, width, height);
  const radius = square ? 82 : 58;
  const legend = [
    { color: networkColors.club, label: teamName('Barcelona', locale), show: club > 0 },
    { color: networkColors.spain, label: chanceLabels[locale].spain, show: spain > 0 },
    { color: networkColors.mixed, label: t.mixed, show: rows.some(row => row.club && row.spain) },
  ];
  return <div style={{ ...flex, width: 1080, height: square ? 885 : 350, flexDirection: 'column' }}>
    <div style={{ ...flex, width: 1080, height: square ? 80 : 42, fontSize: square ? 27 : 21, borderBottom: '1px solid #32415e' }}>
      <span>{t.assists + ': ' + (selected ? selected.assists + '/' : '') + total}</span>
      <span>{shown.length === rows.length ? t.recipients + ': ' + rows.length :
        t.connections + ': ' + shown.length + '/' + rows.length}</span>
      {legend.filter(item => item.show).map(({ color, label }) =>
        <span key={label} style={{ color, fontWeight: 800 }}>{label}</span>)}
    </div>
    <div style={{ display: 'flex', position: 'relative', width: 1080, height }}>
      <div style={{ display: 'flex', marginLeft: margin }}>
        <svg width={width} height={height} viewBox={'0 0 ' + width + ' ' + height}>
          {nodes.map(({ row, path, weight }) => <path key={row.id} d={path} fill="none"
            stroke={connectionColor(row)} strokeWidth={1 + (square ? 15 : 9) * weight}
            strokeOpacity={selected && selected !== row ? 0.25 : 0.88} />)}
        </svg>
      </div>
      <div style={{ ...flex, position: 'absolute', left: 540 - radius, top: height / 2 - radius,
        border: '2px solid #8094be', backgroundColor: '#111b39', borderRadius: radius,
        width: radius * 2, height: radius * 2, justifyContent: 'center', fontSize: square ? 34 : 25, fontWeight: 800 }}>
        Yamal
      </div>
      {nodes.map(({ row, left, y }) => {
        const color = connectionColor(row);
        const focus = selected === row;
        const size = square ? 44 : 24;
        return <div key={row.id} style={{ ...flex, position: 'absolute', width: margin, height: size,
          flexDirection: left ? 'row-reverse' : 'row', top: y - size / 2, left: left ? 0 : width + margin,
          justifyContent: 'flex-start', backgroundColor: focus ? '#253d59' : 'transparent', borderRadius: 5 }}>
          <div style={{ width: square ? 16 : 10, height: square ? 16 : 10, backgroundColor: color, borderRadius: 10 }} />
          <span style={{ width: square ? 56 : 42, justifyContent: 'center', color,
            fontSize: square ? 29 : 21, fontWeight: 800 }}>{row.assists}</span>
          <span style={{ color: !selected || focus ? '#f8fbff' : '#a2b3cd', fontWeight: focus ? 800 : 500,
            fontSize: square ? row.name.length > 16 ? 23 : 27 : 19, letterSpacing: '-0.025em' }}>{row.name}</span>
        </div>;
      })}
    </div>
  </div>;
}
