import type { CSSProperties } from 'react';
import type { ComboReport } from '../../../lib/goalCombinations';
import { analysis } from '../../../lib/reportLinks';
import { teamName } from '../../../lib/footballNames';
import { languageTag, type SiteLanguage } from '../../../lib/siteLanguages';
import { context, labels } from '../../../shooting/labels';
import { names, heading } from '../labels';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const col: CSSProperties = { display: 'flex', flexDirection: 'column' };
const gold = '#ffce7a';
const blue = '#8edcff';
const dim = '#c8d8e9';

export function poster(report: ComboReport, locale: SiteLanguage, square: boolean) {
  const { filters, ranked, goals, credited, total } = report;
  const t = names[locale];
  const limit = square ? 9 : 5;
  const leader = ranked[0]?.count ?? 0;
  const date = new Intl.DateTimeFormat(languageTag[locale], {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
  const recent = { en: 'Latest', es: 'Últimos', fr: 'Derniers', pt: 'Últimos', ca: 'Últims' };
  const range = goals.length > limit ? ' · ' + recent[locale] + ': ' + limit : '';
  const stats = filters.partner
    ? labels[locale].goals + ': ' + goals.length + range + ' · ' + t.score
    : t.provided + ': ' + credited + '/' + total;
  return <div style={{
    ...col, backgroundColor: '#0b1330', width: '100%', height: '100%', padding: square ? '48px 60px' : '32px 50px',
    fontFamily: 'Geist, GeistExt', fontWeight: 500, color: 'white', justifyContent: 'space-between',
  }}>
    <div style={{ ...row, fontSize: square ? 33 : 26, fontWeight: 800 }}>
      <span style={{ color: blue }}>Lamine Yamal · {analysis.pairs[locale]}</span>
      <span>yamalverse.com</span>
    </div>
    <div style={{ ...col }}>
      <span style={{ fontSize: square ? 51 : 46, fontWeight: 800, letterSpacing: '-0.035em' }}>{heading(report, locale)}</span>
      <span style={{ fontSize: square ? 26 : 23, marginTop: 6, color: gold }}>{stats}</span>
    </div>
    <div style={{ ...col, fontSize: square ? 34 : 29 }}>
      {filters.partner ? goals.slice(0, limit).map(g =>
        <div key={g.event} style={{ ...row, height: square ? 80 : 61, borderTop: '1px solid #314163' }}>
          <span style={{ width: 310, color: dim }}>{date.format(new Date(g.date))}</span>
          <span style={{ width: 490, fontWeight: 800 }}>{teamName(g.opponent, locale)}</span>
          <span style={{ color: gold, width: 125, textAlign: 'right' }}>{g.minute}</span>
          <span style={{ width: 100, textAlign: 'right' }}>{g.score}</span>
        </div>) : ranked.slice(0, limit).map(player =>
        <div key={player.id} style={{ ...row, height: square ? 80 : 61, fontWeight: 800, borderTop: '1px solid #314163' }}>
          <span style={{ width: 415 }}>{player.name}</span>
          <div style={{ ...row, width: 515 }}>
            {Array.from({ length: leader }, (_, i) =>
              <div key={i} style={{ ...row, width: 26, justifyContent: 'center' }}>
                <div style={{ width: i < player.count ? 24 : 9, height: i < player.count ? 24 : 9,
                  borderRadius: 24, backgroundColor: i >= player.count ? '#405078' : player.count === leader ? gold : blue }} />
              </div>)}
          </div>
          <span style={{ width: 52, textAlign: 'right' }}>{player.count}</span>
        </div>)}
    </div>
    <div style={{ ...row, color: dim, fontSize: square ? 27 : 23, paddingTop: 12, borderTop: '1px solid #314163' }}>
      <span>FotMob</span><span>{context(report, locale)}</span>
    </div>
  </div>;
}
