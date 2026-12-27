import type { CSSProperties } from 'react';
import type { OnOff } from '../../lib/onOff';
import { languageTag, type SiteLanguage } from '../../lib/siteLanguages';
import { context } from '../../shooting/labels';
import { rate, selection, text } from '../labels';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const col: CSSProperties = { display: 'flex', flexDirection: 'column' };
const gold = '#ffce7a', blue = '#81dafa', dim = '#bccae0';
const sides = ['on', 'off'] as const;
const stats = ['scored', 'conceded'] as const;

export function poster(report: OnOff, locale: SiteLanguage, square: boolean) {
  const t = text[locale];
  const { on, off } = report;
  const peak = Math.max(1, ...[on, off].flatMap(s => s.rates ? [s.rates.conceded, s.rates.scored] : []));
  const color = (side: typeof sides[number]) => side === 'on' ? gold : blue;
  return <div style={{ ...col, backgroundColor: '#0b1330', color: 'white', fontFamily: 'Geist, GeistExt',
    width: '100%', height: '100%', fontWeight: 500, padding: square ? '64px 60px' : '28px 56px', justifyContent: 'space-between' }}>
    <div style={{ ...row, fontSize: square ? 32 : 27, fontWeight: 800 }}>
      <span style={{ color: blue }}>{t.title}</span>
      <span>yamalverse.com</span>
    </div>
    <div style={{ ...col, marginTop: square ? 10 : 0 }}>
      <span style={{ fontSize: square ? 45 : 34, fontWeight: 800, letterSpacing: '-0.025em' }}>{selection(report, locale)}</span>
      <span style={{ color: dim, marginTop: 4, fontSize: square ? 29 : 24 }}>{context(report, locale)}</span>
    </div>
    <div style={{ ...row, borderTop: '1px solid #344564', paddingTop: square ? 28 : 12 }}>
      {sides.map(side => <div key={side} style={{ ...col, alignItems: 'center', width: '50%' }}>
        <span style={{ color: color(side), fontWeight: 800, fontSize: square ? 41 : 32 }}>{t[side]}</span>
        <span style={{ color: dim, fontSize: square ? 28 : 22 }}>{report[side].minutes?.toLocaleString(languageTag[locale]) ?? '—'} min</span>
      </div>)}
    </div>
    {stats.map(stat => <div key={stat} style={{ ...row }}>
      <div style={{ ...row, fontWeight: 800, fontSize: square ? 76 : 50, width: '37%', justifyContent: 'center' }}>{on[stat]}</div>
      <span style={{ color: dim, fontSize: square ? 30 : 24 }}>{t[stat]}</span>
      <div style={{ ...row, fontWeight: 800, fontSize: square ? 76 : 50, width: '37%', justifyContent: 'center' }}>{off[stat]}</div>
    </div>)}
    <div style={{ ...row, borderTop: '1px solid #344564', paddingTop: square ? 30 : 14,
      fontSize: square ? 34 : 24, fontWeight: 800, justifyContent: 'center' }}>{t.per90}</div>
    {stats.map(stat => <div key={stat} style={{ ...row }}>
      {sides.map(side => {
        const value = report[side].rates?.[stat];
        return <div key={side} style={{ ...row, width: '37%', flexDirection: side === 'on' ? 'row' : 'row-reverse' }}>
          <span style={{ fontSize: square ? 39 : 29, fontWeight: 800 }}>{rate(value, locale)}</span>
          <div style={{ ...row, width: 292, height: square ? 26 : 17, backgroundColor: '#1c2948',
            justifyContent: side === 'on' ? 'flex-end' : 'flex-start' }}>
            {value !== undefined && <div style={{ backgroundColor: color(side), width: 292 * value / peak, height: '100%' }} />}
          </div>
        </div>;
      })}
      <div style={{ ...row, position: 'absolute', width: '100%', color: dim, justifyContent: 'center', fontSize: square ? 27 : 22 }}>{t[stat]}</div>
    </div>)}
    <div style={{ ...row, color: dim, fontSize: square ? 26 : 20, borderTop: '1px solid #344564', paddingTop: square ? 22 : 9 }}>
      <span>ESPN · {t.reviewed} {report.covered}/{report.games.length}</span>
      <span>{t.difference} · {on.difference > 0 ? '+' : ''}{on.difference} / {off.difference > 0 ? '+' : ''}{off.difference}</span>
    </div>
  </div>;
}
