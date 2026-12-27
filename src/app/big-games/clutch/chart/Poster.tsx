import type { CSSProperties } from 'react';
import type { ClutchReport } from '../../../lib/clutch';
import type { SiteLanguage } from '../../../lib/siteLanguages';
import { analysis } from '../../../lib/reportLinks';
import { context } from '../../../shooting/labels';
import { names, selection } from '../labels';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const col: CSSProperties = { display: 'flex', flexDirection: 'column' };
const gold = '#ffce7a', blue = '#81dafa', dim = '#bccae0';

export function poster(report: ClutchReport, locale: SiteLanguage, square: boolean) {
  const { summary, intervals, filters } = report;
  const t = names[locale];
  const peak = Math.max(...intervals.map(i => i.total), 1);
  const height = square ? 425 : 176;
  return <div style={{ ...col, backgroundColor: '#0b1330', color: 'white', fontFamily: 'Geist, GeistExt',
    width: '100%', height: '100%', fontWeight: 500, padding: square ? '54px 62px' : '30px 52px', justifyContent: 'space-between' }}>
    <div style={{ ...row, fontSize: square ? 33 : 26, fontWeight: 800 }}>
      <span style={{ color: blue }}>Lamine Yamal · {analysis.clutch[locale]}</span>
      <span>yamalverse.com</span>
    </div>
    <div style={{ ...col }}>
      <span style={{ fontSize: square ? 65 : 46, fontWeight: 800, letterSpacing: '-0.035em' }}>{selection(report, locale)}</span>
      <div style={{ display: 'flex', fontSize: square ? 38 : 28, marginTop: 6 }}>
        {filters.type !== 'assist' && <span style={{ color: gold, marginRight: 36 }}>{t.goal}: {summary.goals}</span>}
        {filters.type !== 'goal' && <span style={{ color: blue }}>{t.assist}: {summary.assists}</span>}
      </div>
    </div>
    <div style={{ ...row }}>
      {intervals.map(i => <div key={i.label} style={{ ...col, alignItems: 'center', width: '14%' }}>
        <div style={{ ...col, alignItems: 'center', justifyContent: 'flex-end', height: height + 54 }}>
          <span style={{ fontWeight: 800, marginBottom: 6, fontSize: square ? 38 : 28 }}>{i.total}</span>
          <div style={{ backgroundColor: blue, width: 83, height: i.assists * height / peak }} />
          <div style={{ backgroundColor: gold, width: 83, height: i.goals * height / peak }} />
        </div>
        <span style={{ color: dim, fontSize: square ? 26 : 23, borderTop: '2px solid #344564', paddingTop: 12 }}>{i.label}</span>
      </div>)}
    </div>
    <div style={{ ...row, borderTop: '1px solid #344564', paddingTop: 14, fontSize: square ? 25 : 22, color: dim }}>
      <span>ESPN · {report.covered}/{report.games.length}</span><span>{context(report, locale)}</span>
    </div>
  </div>;
}
