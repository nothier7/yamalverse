import type { CSSProperties } from 'react';
import type { ChanceCreationReport } from '../../lib/chanceCreation';
import { intervalLabel } from '../../lib/recipientBigChances';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { bigLabels } from '../bigLabels';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const col: CSSProperties = { display: 'flex', flexDirection: 'column' };
const mint = '#5eead4', muted = '#bac9e0', blue = '#a6bcfa', rule = '1px solid #32415e';

type Props = { report: ChanceCreationReport; locale: SiteLanguage; square: boolean };

export default function BigGraphic({ report, locale, square }: Props) {
  const { big, filters } = report;
  if (!big) return null;
  const t = bigLabels[locale];
  const limit = square ? 10 : 5;
  const focus = big.rows.find(r => r.slug === filters.player);
  const rows = big.rows.slice(0, limit);
  if (focus && !rows.includes(focus)) rows[limit - 1] = focus;
  const max = Math.max(1, ...rows.map(r => r.high));
  const width = 568;
  const h = square ? 23 : 16;
  const metrics = [
    [t.missed, intervalLabel(big)],
    [t.covered, big.games.length],
    [t.exact, big.exact],
    ...(big.created === null ? [] : [[t.created, big.created]]),
  ];
  return <div style={{ ...col, width: 1080, height: square ? 885 : 350 }}>
    <div style={{ ...row, height: square ? 142 : 82, borderTop: rule, borderBottom: rule }}>
      {metrics.map(([name, value], i) => <div key={name} style={{ ...col, color: i ? muted : mint }}>
        <span style={{ fontSize: square ? 27 : 20 }}>{name}</span>
        <span style={{ fontSize: square ? 65 : 40, lineHeight: 1.08, letterSpacing: '-0.04em', fontWeight: 800 }}>
          {value}
        </span>
      </div>)}
    </div>
    <div style={{ ...row, fontSize: square ? 26 : 20, color: muted, height: square ? 69 : 45 }}>
      <span>{t.peers}</span>
      <div style={row}>
        {[t.certain, t.possible].map((text, i) => <div key={text} style={{ ...row, marginLeft: 30 }}>
          <div style={{ width: 25, height: 12, backgroundColor: i ? blue : mint, marginRight: 10 }} />
          <span>{text}</span>
        </div>)}
      </div>
    </div>
    {rows.map(r => {
      const active = r.slug === filters.player;
      return <div key={r.slug} style={{ ...row, borderTop: rule, fontWeight: 800,
        height: square ? 66 : 44, fontSize: square ? 35 : 26, color: active ? mint : '#f8fbff',
        ...(active && { margin: '0 -12px', padding: '0 12px', backgroundColor: '#123a49' }) }}>
        <span style={{ width: 356, fontSize: r.name.length > 16 ? 25 : square ? 33 : 25,
          letterSpacing: '-0.025em' }}>{r.name}</span>
        <svg width={width} height={h} viewBox={'0 0 ' + width + ' ' + h}>
          <rect width={width} height={h} fill="#223253" />
          {r.high > 0 && <rect width={width * r.high / max} height={h} fill={blue} />}
          {r.low > 0 && <rect width={width * r.low / max} height={h} fill={mint} />}
        </svg>
        <span style={{ display: 'flex', justifyContent: 'flex-end', width: 136 }}>{intervalLabel(r)}</span>
      </div>;
    })}
  </div>;
}
