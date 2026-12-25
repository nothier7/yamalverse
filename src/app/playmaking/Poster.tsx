import type { CSSProperties } from 'react';
import type { Locale } from '../lib/locale';
import type { PlayReport } from '../lib/playmaking';
import { context, covered, display, labels } from './labels';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const column: CSSProperties = { display: 'flex', flexDirection: 'column' };
const secondary = '#bdcae6';
const emphasis: CSSProperties = { display: 'flex', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1 };

export function playPoster(report: PlayReport, locale: Locale) {
  const { filters: { mode, stat, period, top }, series, line, ranked, remaining } = report;
  const names = labels[locale];
  const es = locale === 'es';
  const groups = (['Club', 'International'] as const).map(scope => {
    const full = series.filter(p => p.scope === scope);
    const start = Math.max(0, full.findIndex(p => p.id === period) - 4);
    return { scope, rows: full.slice(start, start + 5) };
  }).filter(group => group.rows.length);
  const max = Math.max(0, ...groups.flatMap(group => group.rows.map(p => p.line[mode] ?? 0)));
  return (
    <div style={{ ...column, width: 1200, height: 630, padding: '36px 48px', backgroundColor: '#0e1431', color: 'white', fontFamily: 'Geist', fontWeight: 500, justifyContent: 'space-between' }}>
      <div style={{ ...row, alignItems: 'flex-start' }}>
        <div style={column}>
          <div style={{ ...emphasis, fontSize: es && stat === 'big-chances' ? 42 : 49 }}>{'Lamine Yamal · ' + names[stat]}</div>
          <div style={{ display: 'flex', color: secondary, fontSize: 27, marginTop: 12 }}>{context(report, locale) + ' · ' + names[mode]}</div>
        </div>
        <div style={{ ...emphasis, fontSize: 28, marginTop: 8 }}>yamalverse.com</div>
      </div>
      <div style={{ ...row, height: 385 }}>
        <div style={{ ...column, width: 390 }}>
          <div style={{ ...emphasis, fontSize: 113, color: '#a5b4fc' }}>{display(line, mode, locale)}</div>
          <div style={{ display: 'flex', fontSize: 23, color: secondary, marginTop: 10, marginBottom: 24 }}>
            {covered(line, mode) + ' ' + names.matches + (mode === 'per90' ? ' · ' + line.minutes.toLocaleString(locale) + ' min' : '')}
          </div>
          {[ranked, remaining].map((statLine, i) => (
            <div key={i} style={{ ...row, borderTop: '1px solid #344568', height: 80 }}>
              <div style={column}>
                <div style={{ display: 'flex', fontSize: 25 }}>{i ? names.remaining : 'Top ' + top}</div>
                <div style={{ display: 'flex', fontSize: 18, color: secondary }}>{covered(statLine, mode) + ' ' + names.matches}</div>
              </div>
              <div style={{ ...emphasis, fontSize: 42 }}>{display(statLine, mode, locale)}</div>
            </div>
          ))}
        </div>
        <div style={{ ...column, width: 630, justifyContent: 'center' }}>
          {groups.map(({ scope, rows }) => (
            <div key={scope} style={{ ...column, marginBottom: 6 }}>
              <div style={{ ...row, height: 34, color: secondary, fontSize: 20 }}><span>{names[scope]}</span><span>{names.coverage}</span></div>
              {rows.map(p => {
                const value = p.line[mode];
                const color = scope === 'Club' ? '#a5b4fc' : '#5eead4';
                return (
                  <div key={p.id} style={{ ...row, height: groups.length > 1 ? 32 : 54, fontSize: 22 }}>
                    <span style={{ width: 106, fontWeight: 800, color: p.id === period ? '#fde68a' : 'white' }}>{p.label}</span>
                    <div style={{ display: 'flex', width: 336, height: 13, borderRadius: 3, backgroundColor: '#253355' }}>
                      {value !== null && value > 0 && <div style={{ display: 'flex', width: Math.round(336 * value / max), borderRadius: 3, backgroundColor: color }} />}
                    </div>
                    <div style={{ ...row, justifyContent: 'flex-end', width: 75, fontWeight: 800 }}>{display(p.line, mode, locale)}</div>
                    <div style={{ ...row, justifyContent: 'flex-end', width: 92, color: secondary, fontSize: 19 }}>{covered(p.line, mode)}</div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div style={{ ...row, borderTop: '1px solid #344568', paddingTop: 15, color: secondary, fontSize: 20 }}>
        <span>{es ? 'Solo partidos con datos · Clasificación UEFA y FIFA' : 'Recorded matches only · UEFA and FIFA rankings'}</span>
        <span>{es ? 'Todas las competiciones' : 'All competitions'}</span>
      </div>
    </div>
  );
}
