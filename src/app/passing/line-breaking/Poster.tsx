import type { LineReport } from '../../lib/lineBreaking';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { teamName } from '../../lib/footballNames';
import { context } from '../../shooting/labels';
import { names, metrics, scope } from './labels';

export function poster(report: LineReport, locale: SiteLanguage, square: boolean) {
  const { bars, selected } = report;
  const t = names[locale];
  const sky = '#81dafa', gold = '#ffce7a', muted = '#bfcee3';
  const gap = square ? 34 : 14;
  return <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', padding: square ? 64 : '32px 50px',
    color: 'white', fontFamily: 'Geist', fontWeight: 500, backgroundColor: '#0b1330' }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: sky, fontSize: square ? 38 : 26 }}>
      <span style={{ fontWeight: 800 }}>Lamine Yamal</span>
      <span>yamalverse.com</span>
    </div>
    <div style={{ display: 'flex', marginTop: gap, fontSize: square ? 63 : 46, fontWeight: 800, letterSpacing: -1 }}>{t.title}</div>
    <div style={{ display: 'flex', color: muted, fontSize: square ? 30 : 23, marginTop: 3 }}>{scope(report, locale)}</div>
    <div style={{ display: 'flex', marginTop: gap, paddingBottom: gap, borderBottom: '1px solid #394667' }}>
      {metrics(report, locale).map(({ value, label }, index) =>
        <div key={label} style={{ display: 'flex', flexDirection: 'column', width: index === 0 ? '35%' : index === 3 ? '27%' : '19%' }}>
          <span style={{ fontSize: square ? 66 : 43, color: index === 0 ? gold : 'white', fontWeight: 800 }}>{value}</span>
          <span style={{ fontSize: square ? 24 : 20, color: muted }}>{label}</span>
        </div>)}
    </div>
    <div style={{ display: 'flex', fontSize: square ? 29 : 21, marginTop: gap, marginBottom: 5, color: muted }}>
      {selected ? t.compare : t.high}
    </div>
    {bars.map(({ game, passes }) => {
      const color = selected ? selected.game.id === game.id ? gold : sky : passes === bars[0].passes ? gold : sky;
      const name = teamName(game.opponent ?? '', locale);
      return <div key={game.id} style={{ display: 'flex', alignItems: 'center', height: square ? 88 : 43, fontSize: square ? 30 : 24 }}>
        <span style={{ width: 295, fontSize: name.length > 18 ? 20 : square ? 29 : 24 }}>{name}</span>
        <span style={{ width: 190, fontSize: square ? 24 : 20, color: muted }}>{game.date}</span>
        <div style={{ display: 'flex', width: 500, backgroundColor: '#222f50', height: square ? 27 : 16 }}>
          <div style={{ backgroundColor: color, width: 500 * passes / Math.max(1, bars[0].passes) }} />
        </div>
        <span style={{ marginLeft: 24, fontWeight: 800, color }}>{passes}</span>
      </div>;
    })}
    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'auto', fontSize: square ? 27 : 20, color: muted }}>
      <span>{selected ? context(report, locale) : t.coverage + ': ' + report.summary.covered + '/' + report.summary.count}</span>
      <span>FotMob</span>
    </div>
  </div>;
}
