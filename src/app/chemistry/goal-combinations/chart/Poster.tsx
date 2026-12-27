import type { CSSProperties } from 'react';
import type { ComboReport } from '../../../lib/goalCombinations';
import { analysis } from '../../../lib/reportLinks';
import { teamName } from '../../../lib/footballNames';
import { languageTag, type SiteLanguage } from '../../../lib/siteLanguages';
import { context } from '../../../shooting/labels';
import { names, heading, directionLabels } from '../labels';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const col: CSSProperties = { display: 'flex', flexDirection: 'column' };
const gold = '#ffce7a';
const blue = '#8edcff';
const dim = '#c8d8e9';

function arrow(out: boolean) {
  return <svg width="38" height="22" viewBox="0 0 38 22">
    <path d={out ? 'M2 11H35M26 2L35 11L26 20' : 'M36 11H3M12 2L3 11L12 20'}
      stroke={out ? blue : gold} strokeWidth="3" fill="none"/>
  </svg>;
}

export function poster(report: ComboReport, locale: SiteLanguage, square: boolean) {
  const { filters, ranked, goals } = report;
  const t = names[locale];
  const limit = square ? 9 : 5;
  const leader = ranked[0]?.count ?? 0;
  const date = new Intl.DateTimeFormat(languageTag[locale], {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
  const range = filters.partner && goals.length > limit ? ' · ' + t.latest + ': ' + limit : '';
  const title = report.selected ? 'Lamine Yamal + ' + report.selected.name : heading(report, locale);
  const modes = directionLabels(locale);
  return <div style={{
    ...col, backgroundColor: '#0b1330', width: '100%', height: '100%', padding: square ? '48px 60px' : '32px 50px',
    fontFamily: 'Geist, GeistExt', fontWeight: 500, color: 'white', justifyContent: 'space-between',
  }}>
    <div style={{ ...row, fontSize: square ? 33 : 26, fontWeight: 800 }}>
      <span style={{ color: blue }}>Lamine Yamal · {analysis.pairs[locale]}</span>
      <span>yamalverse.com</span>
    </div>
    <div style={{ ...col }}>
      <span style={{ fontSize: square ? 45 : 39, fontWeight: 800, letterSpacing: '-0.035em' }}>{title}</span>
      <div style={{ ...row, justifyContent: 'flex-start', fontSize: square ? 28 : 24, color: dim, marginTop: 8 }}>
        {filters.partner === 'none' ? String(report.unknown) : <>
          {filters.direction !== 'to-yamal' && <div style={{ ...row, color: blue, gap: 10, marginRight: 36 }}>
            {arrow(true)}{modes['from-yamal']}: {report.selected?.sent ?? report.sent}
          </div>}
          {filters.direction !== 'from-yamal' && <div style={{ ...row, color: gold, gap: 10 }}>
            {arrow(false)}{modes['to-yamal']}: {report.selected?.received ?? report.credited}
          </div>}
        </>}
        {range}
      </div>
    </div>
    <div style={{ ...col, fontSize: square ? 34 : 29 }}>
      {filters.partner ? goals.slice(0, limit).map(g =>
        <div key={g.event} style={{ ...row, height: square ? 78 : 58, borderTop: '1px solid #314163' }}>
          <span style={{ width: 310, color: dim }}>{date.format(new Date(g.date))}</span>
          <span style={{ width: 490, fontWeight: 800 }}>{teamName(g.opponent, locale)}</span>
          <span style={{ color: gold, width: 125, textAlign: 'right' }}>{g.minute}</span>
          <div style={{ display: 'flex', width: 100, justifyContent: 'flex-end' }}>{g.direction === 'from-yamal' ? arrow(true) : g.name ? arrow(false) : g.score}</div>
        </div>) : ranked.slice(0, limit).map(player =>
        <div key={player.id} style={{ ...row, height: square ? 78 : 58, fontWeight: 800, borderTop: '1px solid #314163' }}>
          <span style={{ width: 384 }}>{player.name}</span>
          <div style={{ ...row, width: 88, color: blue }}>{filters.direction !== 'to-yamal' && <div style={{ ...row, gap: 10 }}>{arrow(true)}{player.sent}</div>}</div>
          <div style={{ display: 'flex', width: 320 }}>
            <div style={{ display: 'flex', width: 320 * player.count / leader, height: 14, borderRadius: 4, overflow: 'hidden' }}>
              {filters.direction !== 'to-yamal' && <div style={{ backgroundColor: blue, flex: player.sent }}/>}
              {filters.direction !== 'from-yamal' && <div style={{ backgroundColor: gold, flex: player.received }}/>}
            </div>
          </div>
          <div style={{ ...row, width: 88, color: gold }}>{filters.direction !== 'from-yamal' && <div style={{ ...row, gap: 10 }}>{arrow(false)}{player.received}</div>}</div>
          <span style={{ width: 60 }}>{player.count}</span>
        </div>)}
    </div>
    <div style={{ ...row, color: dim, fontSize: square ? 27 : 23, paddingTop: 12, borderTop: '1px solid #314163' }}>
      <span>ESPN · FotMob</span><span>{context(report, locale)}</span>
    </div>
  </div>;
}
