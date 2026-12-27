import type { CSSProperties } from 'react';
import { crest } from '../../../cards/match/MatchPoster';
import { chartColors as colors } from '../../../lib/chartColors';
import type { Locale } from '../../../lib/locale';
import type { Rivalry } from '../../../lib/opponentCompare';
import { comparisonText } from '../presentation';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const bold: CSSProperties = { display: 'flex', fontWeight: 800, lineHeight: 1, letterSpacing: '-0.03em' };

export function rivalryPoster(report: Rivalry, locale: Locale, crests: (string | null)[]) {
  const { names, rows, coverage, scope } = comparisonText(report, locale);
  const nameSize = Math.min(43, 730 / Math.max(...names.map(name => name.length)));
  const vs = locale === 'es' ? 'ante' : 'vs';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: 1200, height: 630, background: colors.sheet,
      fontFamily: 'Geist', fontWeight: 500, color: colors.title }}>
      <div style={{ ...row, height: 110, background: colors.header, padding: '0 48px' }}>
        <div style={{ ...bold, fontSize: 56 }}>Lamine Yamal</div>
        <div style={{ display: 'flex', color: colors.muted, fontSize: 25 }}>{scope}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', padding: '0 48px' }}>
        <div style={{ ...row, height: 100 }}>
          {names.map((name, i) => (
            <div key={name} style={{ display: 'flex', alignItems: 'center', flexDirection: i ? 'row-reverse' : 'row' }}>
              {crest(crests[i], name, 62)}
              <span style={{ ...bold, color: i ? colors.gold : colors.focus, margin: '0 16px', fontSize: nameSize }}>
                {vs + ' ' + name}
              </span>
            </div>
          ))}
        </div>
        {rows.map(({ label, left, right }) => {
          const bar = (value: typeof left, reverse: boolean) => (
            <div style={{ ...row, flexDirection: reverse ? 'row-reverse' : 'row', width: 414 }}>
              <span style={{ ...bold, fontSize: 35 }}>{value.text}</span>
              <div style={{ display: 'flex', width: 302, height: 13, borderRadius: 4, background: colors.grid,
                justifyContent: reverse ? 'flex-start' : 'flex-end' }}>
                {value.length > 0 && <div style={{ display: 'flex', height: 13, width: value.length * 302,
                  background: reverse ? colors.gold : colors.focus, borderRadius: 4 }} />}
              </div>
            </div>
          );
          return <div key={label} style={{ ...row, height: 58, borderTop: '1px solid ' + colors.grid }}>
            {bar(left, false)}
            <span style={{ fontSize: 25, color: colors.muted }}>{label}</span>
            {bar(right, true)}
          </div>;
        })}
        <div style={{ ...row, height: 72, borderTop: '2px solid ' + colors.grid }}>
          <span style={{ color: colors.muted, fontSize: 20 }}>{coverage}</span>
          <div style={{ ...row, ...bold, fontSize: 26 }}>
            <svg width="52" height="23" viewBox="0 0 52 23">
              <path d="M0 22L18 2H31L13 22Z" fill={colors.focus} />
              <path d="M18 22L36 2H49L31 22Z" fill={colors.gold} />
            </svg>
            yamalverse.com
          </div>
        </div>
      </div>
    </div>
  );
}
