import type { CSSProperties } from 'react';
import type { SpeedReport } from '../../lib/speed';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { teamName } from '../../lib/footballNames';
import { gameDate } from '../../localizedGames/matchText';
import labels, { context, measure } from '../labels';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const col: CSSProperties = { display: 'flex', flexDirection: 'column' };
const bold: CSSProperties = { display: 'flex', fontWeight: 800, lineHeight: 1.08, letterSpacing: '-0.04em' };
const rule = '1px solid #334366';

export function speedPoster(report: SpeedReport, locale: SiteLanguage, square: boolean, crest: string | null) {
  const { filters, ranked, count, games } = report;
  const t = labels[locale];
  const metric = filters.metric;
  const peak = ranked[0];
  const series = games.map(g => g[metric]);
  const floor = metric === 'speed' ? Math.floor(Math.min(...series)) - 1 : 0;
  const range = Math.max(1, peak[metric] - floor);
  const barWidth = Math.min(70, 880 / games.length);
  const height = square ? 226 : 148;
  return <div style={{ ...col, fontFamily: 'Geist', backgroundColor: '#0b1333', color: 'white',
    width: '100%', height: '100%', padding: '42px 60px', fontWeight: 500 }}>
    <div style={{ ...row, fontSize: 30, paddingBottom: 22, borderBottom: rule }}>
      <span style={{ ...bold, color: '#88ddff' }}>Lamine Yamal</span>
      <span style={bold}>yamalverse.com</span>
    </div>
    <div style={{ ...row, marginTop: square ? 42 : 28, fontSize: 28, color: '#c3d5ea' }}>
      <div style={bold}>{t[metric]} · {context(report, locale)}</div>
      <div style={{ display: 'flex' }}>{t.matches}: {count}</div>
    </div>
    <div style={{ ...row, marginTop: 12, marginBottom: square ? 48 : 22 }}>
      <div style={{ ...bold, fontSize: square ? 106 : 88, color: '#ffda78' }}>
        {measure(peak[metric], metric, locale)}
      </div>
      <div style={{ ...row }}>
        {crest &&
          // eslint-disable-next-line @next/next/no-img-element -- PNG data embedded for ImageResponse
          <img src={crest} alt="" width={72} height={72} style={{ objectFit: 'contain', marginRight: 22 }} />}
        <div style={{ ...col }}>
          <div style={{ ...bold, fontSize: 36 }}>vs {teamName(peak.opponent, locale)}</div>
          <div style={{ display: 'flex', fontSize: 24, color: '#c3d5ea', marginTop: 6 }}>{gameDate(peak.date, locale, true)}</div>
        </div>
      </div>
    </div>
    <div style={{ ...row, alignItems: 'flex-end', height, borderBottom: rule, justifyContent: 'space-around' }}>
      {series.map((v,i) => <div key={i} style={{ display: 'flex', height: Math.max(2, (v - floor) * height / range),
        backgroundColor: v === peak[metric] ? '#ffda78' : '#7dd7ff', width: barWidth, borderRadius: '4px 4px 0 0' }} />)}
    </div>
    <div style={{ ...row, marginTop: 12, fontSize: 23, color: '#c3d5ea' }}>
      <span>{gameDate(games[0].date, locale, true)}</span>
      <span>{metric === 'speed' ? floor + '–' + Math.ceil(peak.speed) + ' km/h' : t.trend}</span>
      <span>{gameDate(games[games.length - 1].date, locale, true)}</span>
    </div>
    {square && <div style={{ ...col, flex: 1, marginTop: 32 }}>
      {ranked.slice(0, 5).map((g, i) => <div key={g.id} style={{ ...row, flex: 1, borderTop: rule, fontSize: 30 }}>
        <div style={{ ...bold, width: 64, color: '#97abc9' }}>{i+1}</div>
        <div style={{ ...bold, flex: 1 }}>{teamName(g.opponent, locale)}</div>
        <div style={{ display: 'flex', color: '#c3d5ea', fontSize: 26 }}>{gameDate(g.date, locale, true)}</div>
        <div style={{ ...bold, justifyContent: 'flex-end', width: 260, color: '#a1e6ff' }}>{measure(g[metric], metric, locale)}</div>
      </div>)}
    </div>}
    <div style={{ ...row, marginTop: 'auto', paddingTop: 18, borderTop: rule, fontSize: 24, color: '#c3d5ea' }}>
      <span>{t.source}: {filters.source.toUpperCase()}</span>
      <span>yamalverse.com/speed</span>
    </div>
  </div>;
}
