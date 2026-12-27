import { chartColors as c } from '../lib/chartColors';
import type { SeasonPresentation } from './seasonText';

const row = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const mint = '#5eead4', blue = '#a5b4fc';
const bold = { display: 'flex', fontWeight: 800, lineHeight: 1 };

export function seasonPoster({ title, left, right, context, sample, rows }: SeasonPresentation) {
  return <div style={{ display: 'flex', flexDirection: 'column', width: 1200, height: 630, padding: '36px 54px',
    backgroundColor: c.sheet, fontFamily: 'Geist', fontWeight: 500, color: c.title }}>
    <div style={{ ...row, ...bold, fontSize: 28 }}>
      <div style={{ display: 'flex' }}>{title}</div>
      <div style={{ display: 'flex' }}>yamalverse.com</div>
    </div>
    <div style={{ ...row, ...bold, marginTop: 22, marginBottom: 20, fontSize: 56 }}>
      <div style={{ display: 'flex', color: mint }}>{left}</div>
      <div style={{ display: 'flex', fontSize: 24, fontWeight: 500, color: c.muted }}>{sample}</div>
      <div style={{ display: 'flex', color: blue }}>{right}</div>
    </div>
    {rows.filter(({ metric }) => metric !== 'keyPasses' && metric !== 'dribbles').map(({ metric, label, a, b, max }) =>
      <div key={metric} style={{ ...row, height: 64, borderTop: '2px solid ' + c.grid }}>
        <div style={{ ...bold, width: 170, fontSize: 32, color: mint }}>{a.display + (a.coverage ? ' (' + a.coverage + ')' : '')}</div>
        <div style={{ display: 'flex', width: 232, height: 12, backgroundColor: c.grid, justifyContent: 'flex-end' }}>
          <div style={{ width: max && a.value ? a.value / max * 232 : 0, backgroundColor: mint }} />
        </div>
        <div style={{ display: 'flex', fontSize: 25, width: 288, justifyContent: 'center' }}>{label}</div>
        <div style={{ display: 'flex', width: 232, height: 12, backgroundColor: c.grid }}>
          <div style={{ width: max && b.value ? b.value / max * 232 : 0, backgroundColor: blue }} />
        </div>
        <div style={{ ...bold, width: 170, fontSize: 32, color: blue, justifyContent: 'flex-end' }}>{b.display + (b.coverage ? ' (' + b.coverage + ')' : '')}</div>
      </div>)}
    <div style={{ display: 'flex', justifyContent: 'center', borderTop: '2px solid ' + c.grid, paddingTop: 16, fontSize: 23, color: c.muted }}>{context}</div>
  </div>;
}
