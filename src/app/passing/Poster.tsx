import type { CSSProperties } from 'react';
import type { Locale } from '../lib/locale';
import type { PassingReport } from '../lib/passing';
import { context, percent } from '../shooting/labels';
import { chart, labels, rate } from './labels';

const column: CSSProperties = { display: 'flex', flexDirection: 'column' };
const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const muted = '#becde7';
const teal = '#5eead4';
const indigo = '#a5b4fc';
const rule = '1px solid #344568';

export function passingPoster(report: PassingReport, locale: Locale) {
  const { completion, rates } = report;
  const { bars, title, scale, byMatch } = chart(report, locale);
  const t = labels[locale];
  const es = locale === 'es';
  const fmt = (value: number) => byMatch ? value : rate(value, locale);
  const stats = [
    [t.completion, percent(completion.accuracy, locale), 'white'],
    [t.volume, rate(completion.per90, locale), 'white'],
    [t.passes + ' / 90', rate(rates?.passes, locale), teal],
    [t.carries + ' / 90', rate(rates?.carries, locale), indigo],
  ];
  return (
    <div style={{ ...column, width: 1200, height: 630, padding: '36px 48px', backgroundColor: '#0e1431',
      color: 'white', fontFamily: 'Geist', fontWeight: 500, justifyContent: 'space-between' }}>
      <div style={{ ...row, fontWeight: 800, letterSpacing: '-0.04em' }}>
        <span style={{ fontSize: 40 }}>{'Lamine Yamal · ' + (es ? 'Pases y progresión' : t.heading)}</span>
        <span style={{ fontSize: 25 }}>yamalverse.com</span>
      </div>
      <div style={{ display: 'flex', color: muted, fontSize: 24 }}>{context(report, locale)}</div>
      <div style={{ ...row, padding: '16px 0', borderTop: rule, borderBottom: rule }}>
        {stats.map(([label, value, color]) => (
          <div key={label} style={{ ...column, color }}>
            <span style={{ fontSize: 20 }}>{label}</span>
            <span style={{ fontSize: 44, fontWeight: 800 }}>{value}</span>
          </div>
        ))}
      </div>
      <div style={{ ...row, fontSize: 22 }}>
        <span style={{ color: teal }}>{t.passes}</span>
        <span style={{ color: muted }}>{title}</span>
        <span style={{ color: indigo }}>{t.carries}</span>
      </div>
      <div style={{ ...column, height: 218, justifyContent: 'center' }}>
        {bars.slice(0, 6).map(({ label, detail, game, passes, carries, period }) => (
          <div key={game?.id ?? period?.id} style={{ ...row, height: 36, fontSize: 22 }}>
            <span style={{ width: 72, color: teal, fontWeight: 800 }}>{fmt(passes)}</span>
            <div style={{ ...row, justifyContent: 'flex-end', width: 312 }}>
              <div style={{ display: 'flex', width: passes / scale * 312, height: 15, backgroundColor: teal }} />
            </div>
            <div style={{ ...row, justifyContent: 'center', width: 336, fontSize: label.length > 16 ? 17 : 20 }}>
              {game ? label + ' · ' + detail.split('-').reverse().join('/') : (period?.scope === 'Club' ? 'Barcelona' : es ? 'España' : 'Spain') + ' · ' + label}
            </div>
            <div style={{ ...row, width: 312 }}>
              <div style={{ display: 'flex', width: carries / scale * 312, height: 15, backgroundColor: indigo }} />
            </div>
            <div style={{ ...row, justifyContent: 'flex-end', width: 72, color: indigo, fontWeight: 800 }}>{fmt(carries)}</div>
          </div>
        ))}
        {!bars.length && <span style={{ textAlign: 'center', fontSize: 26 }}>
          {es ? 'No hay datos de progresión para esta selección.' : 'No progression data for this selection.'}
        </span>}
      </div>
      <div style={{ ...row, color: muted, fontSize: 22, borderTop: rule, paddingTop: 14 }}>
        <span>{t[report.source] + ' · ' + report.covered + '/' + report.games + ' ' + t.games + ' · ' + report.total.minutes + ' min'}</span>
        <span>{(es ? 'Pases completados: ' : 'Completed passes: ') + completion.completed + '/' + completion.attempted}</span>
      </div>
    </div>
  );
}
