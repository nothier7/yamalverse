import type { CSSProperties } from 'react';
import type { ChanceCreationReport } from '../../lib/chanceCreation';
import type { SiteLanguage } from '../../lib/siteLanguages';
import KeeperNet from '../KeeperNet';
import { keeperLabels } from '../keeperLabels';
import { symbols } from '../shotSymbols';

type Props = { report: ChanceCreationReport; locale: SiteLanguage; square: boolean };
const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const col: CSSProperties = { display: 'flex', flexDirection: 'column' };
const muted = '#bac9e0', rule = '1px solid #32415e';
const right: CSSProperties = { display: 'flex', justifyContent: 'flex-end' };
const sky = symbols.saved.color, mint = symbols.goals.color;

export default function KeeperGraphic({ report, locale, square }: Props) {
  const data = report.keepers;
  if (!data) return null;
  if (!data.total) return null;
  const t = keeperLabels[locale], limit = square ? 6 : 5;
  const ranked = data.rows.map((entry, index) => ({ ...entry, rank: index + 1 }));
  const rows = ranked.slice(0, limit);
  const focus = ranked.find(r => r.keeperId === data.selected?.keeperId);
  if (focus && focus.rank > limit) rows[limit - 1] = focus;
  const max = Math.max(...rows.map(r => r.total));
  const n = square ? 123 : 90;
  const scores = [
    { outcome: 'saved', label: t.saves, total: data.saves },
    { outcome: 'goals', label: t.goals, total: data.goals },
  ] as const;
  return <div style={{ ...row, width: 1080, height: square ? 885 : 350,
    flexDirection: square ? 'column' : 'row', borderTop: rule }}>
    <div style={{ ...col, width: square ? 1080 : 598, alignItems: 'center' }}>
      <div style={{ ...row, width: '100%', height: square ? 75 : 55 }}>
        <span style={{ fontSize: square ? 36 : 24, fontWeight: 800, letterSpacing: '-0.025em' }}>
          {focus?.name ?? t.all}
        </span>
        {scores.map(({ outcome, label, total }) => <div key={label} style={{
          ...row, color: symbols[outcome].color, fontSize: square ? 28 : 21 }}>
          <svg width="28" height="24" viewBox="-10 -10 24 20">
            <path d={'M0 0' + symbols[outcome].path} fill={symbols[outcome].color} />
          </svg>
          <span>{label}</span>
          <span style={{ marginLeft: 9, fontWeight: 800, fontSize: square ? 38 : 27 }}>{total}</span>
        </div>)}
      </div>
      <KeeperNet duels={data.duels} width={square ? 930 : 598} />
      <div style={{ ...row, width: '100%', height: square ? 43 : 33, color: muted, fontSize: square ? 24 : 18 }}>
        <span>{t.facing}</span>
        <span>{t.direct}: {data.direct} · {t.lineup}: {data.lineup}</span>
      </div>
    </div>
    <div style={{ ...col, width: square ? 1080 : 448, height: square ? 380 : 328 }}>
      <div style={{ ...row, height: square ? 45 : 48, color: muted, fontSize: square ? 24 : 19 }}>
        <span style={{ flex: 1 }}>{t.keepers}</span>
        <span style={{ ...right, width: n, color: sky }}>{t.saves}</span>
        <span style={{ ...right, width: n, color: mint }}>{t.goals}</span>
      </div>
      {rows.map(r => <div key={r.keeperId} style={{
        ...row, borderTop: rule, height: 55, fontWeight: 800, fontSize: square ? 30 : 25,
        ...(r === focus && { backgroundColor: '#123a49', margin: '0 -10px', padding: '0 10px' }),
      }}>
        <span style={{ width: square ? 60 : 37, color: muted, fontSize: square ? 24 : 18 }}>{r.rank}</span>
        <span style={{ flex: 1, fontSize: square ? 29 : r.name.length > 17 ? 19 : 23, letterSpacing: '-0.025em' }}>
          {r.name}
        </span>
        {square && <div style={{ display: 'flex', width: 395, height: 13, backgroundColor: '#223253' }}>
          <div style={{ width: 395 * r.saves / max, backgroundColor: sky }} />
          <div style={{ width: 395 * r.goals / max, backgroundColor: mint }} />
        </div>}
        <span style={{ ...right, width: n, color: sky }}>{r.saves}</span>
        <span style={{ ...right, width: n, color: mint }}>{r.goals}</span>
      </div>)}
    </div>
  </div>;
}
