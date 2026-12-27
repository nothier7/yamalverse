import type { CSSProperties } from 'react';
import type { ThreatReport } from '../../lib/attackingThreat';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { gameDate } from '../../localizedGames/matchText';
import { labels, sourceLabel, display, context, signed } from '../labels';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const column: CSSProperties = { display: 'flex', flexDirection: 'column' };
const accent = '#8edcff';
const muted = '#bfcee5';
const border = '1px solid #3a4b71';

export function poster(report: ThreatReport, lang: SiteLanguage, square: boolean) {
  const { active: { key, now, before, change }, sample, ceiling } = report;
  const t = labels[lang];
  const first = gameDate(sample[0].date, lang, true);
  const last = gameDate(sample[sample.length - 1].date, lang, true);
  const barHeight = square ? 342 : 175;
  const fontSize = square ? 30 : 23;

  return <div style={{ ...column, justifyContent: 'space-between', width: '100%', height: '100%',
    backgroundColor: '#0b1330', color: 'white', padding: square ? '66px' : '32px 54px', fontFamily: 'Geist', fontWeight: 500 }}>
    <div style={{ ...row, fontSize, fontWeight: 800, color: muted }}>
      <span style={{ color: accent }}>Lamine Yamal · {t.title}</span>
      <span>yamalverse.com</span>
    </div>
    <div style={{ ...column, alignItems: 'flex-start' }}>
      <span style={{ fontSize: square ? 60 : 42, fontWeight: 800, letterSpacing: '-0.04em' }}>{t[key]}</span>
      <span style={{ fontSize, color: muted }}>{context(report, lang)}</span>
    </div>
    <div style={{ ...row, justifyContent: 'flex-start', fontSize }}>
      {before.played > 0 && <div style={{ ...column, marginRight: 76, color: muted }}>
        <span>{t.previous} {before.played} {t.games}</span>
        <span style={{ fontWeight: 800, fontSize: square ? 92 : 55 }}>{display(before)}</span>
      </div>}
      <div style={{ ...column, color: accent }}>
        <span>{t.recent} {now.played} {t.games}</span>
        <div style={{ display: 'flex', alignItems: 'center', fontWeight: 800, fontSize: square ? 92 : 55 }}>
          <span>{display(now)}</span>
          {change !== null && <span style={{ marginLeft: 28, color: '#ffe291', fontSize: square ? 48 : 34 }}>{signed(change)}</span>}
        </div>
      </div>
    </div>
    <div style={column}>
      <div style={{ display: 'flex', height: barHeight + 50, alignItems: 'flex-end', borderBottom: border }}>
        {sample.map((game, index) => {
          const value = game.values[key];
          return <div key={game.id} style={{ ...column, alignItems: 'center', width: (100 / sample.length) + '%' }}>
            <span style={{ fontSize: sample.length > 10 ? 22 : fontSize, fontWeight: 800, marginBottom: 6 }}>{value ?? '–'}</span>
            <div style={{ backgroundColor: index < before.played ? '#768eb4' : accent, width: '66%', maxWidth: 90,
              height: value === null ? 0 : Math.max(2, Math.round(value / ceiling * barHeight)), borderRadius: '6px 6px 0 0' }} />
          </div>;
        })}
      </div>
      <div style={{ ...row, color: muted, fontSize, paddingTop: 10 }}>
        <span>{first}</span>{sample.length > 1 && <span>{last}</span>}
      </div>
    </div>
    <div style={{ ...row, color: muted, fontSize, borderTop: border, paddingTop: square ? 26 : 12 }}>
      <span>{sourceLabel(key, report.thirdSources.sample)}</span>
      <span>{t.coverage}: {now.covered + before.covered}/{sample.length}</span>
    </div>
  </div>;
}
