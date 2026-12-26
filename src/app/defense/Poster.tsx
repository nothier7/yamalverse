import type { CSSProperties } from 'react';
import type { SiteLanguage } from '../lib/siteLanguages';
import type { DefenseReport } from '../lib/defense';
import { chartName, labels, context, format } from './labels';

const column: CSSProperties = { display: 'flex', flexDirection: 'column' };
const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const muted = '#c0cce5';
const accent = '#5eead4';

export function defensePoster(report: DefenseReport, locale: SiteLanguage) {
  const { filters, overview, recent, summary } = report;
  const t = labels[locale];
  const max = Math.max(1, ...recent.map(m => m.value ?? 0));
  return (
    <div style={{ ...column, width: 1200, height: 630, padding: '34px 48px', backgroundColor: '#0e1431',
      color: 'white', fontFamily: 'Geist', fontWeight: 500, justifyContent: 'space-between' }}>
      <div style={{ ...row, fontWeight: 800, letterSpacing: '-0.04em' }}>
        <span style={{ fontSize: 42 }}>{'Lamine Yamal · ' + t[filters.stat]}</span>
        <span style={{ fontSize: 25 }}>yamalverse.com</span>
      </div>
      <span style={{ color: muted, fontSize: 24 }}>{context(report, locale)}</span>
      <div style={{ ...row, padding: '16px 0', borderTop: '1px solid #344568', borderBottom: '1px solid #344568' }}>
        {overview.map(item => (
          <div key={item.key} style={{ ...column, width: '24%', color: item.key === filters.stat ? accent : 'white' }}>
            <span style={{ fontSize: 21 }}>{t[item.key] + (filters.mode === 'total' ? '' : ' / 90')}</span>
            <span style={{ fontSize: 48, fontWeight: 800 }}>{format(item[filters.mode], locale, filters.mode)}</span>
            <span style={{ fontSize: 18, color: muted }}>{t.matches + ' · ' + item.games + '/' + report.appearances}</span>
          </div>
        ))}
      </div>
      <div style={{ ...row, color: muted, fontSize: 22 }}>
        <span style={{ color: accent }}>{t.recent + ' · ' + t[filters.stat]}</span>
        <span>{t.coverage + ' · ' + summary.games + '/' + report.appearances}</span>
      </div>
      <div style={{ ...row, justifyContent: 'space-around' }}>
        {recent.map(({ row: game, value }) => {
          const opponent = chartName(game.opponent, locale);
          return (
            <div key={game.id} style={{ ...column, justifyContent: 'flex-end', height: 190, width: 104, alignItems: 'center' }}>
              <span style={{ fontSize: 24, marginBottom: 6 }}>{value ?? '–'}</span>
              <div style={{ width: 60, height: value === null ? 0 : value / max * 110, backgroundColor: accent, borderRadius: 4 }} />
              <span style={{ color: muted, fontSize: opponent.length > 11 ? 14 : 17, marginTop: 12, textAlign: 'center' }}>{opponent}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
