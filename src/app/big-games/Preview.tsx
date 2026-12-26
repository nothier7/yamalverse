import type { CSSProperties } from 'react';
import { performanceText, type BigGameReport } from '../lib/bigGameReport';
import type { SiteLanguage } from '../lib/siteLanguages';
import { statsText } from '../lib/bigGamesText';
import { cardKinds } from '../lib/bigGameCard';
import { gameDate } from '../localizedGames/matchText';

const muted = '#c2cfea';
const rule = '2px solid #344568';
const mint = '#5eead4';
const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const strong: CSSProperties = { display: 'flex', fontWeight: 800, lineHeight: 1, letterSpacing: '-0.035em' };

export function bigGamePoster(report: BigGameReport, context: string, locale: SiteLanguage) {
  const text = statsText[locale];
  const definition = {
    en: 'Assists follow Opta’s definition', es: 'Asistencias según el criterio de Opta',
    fr: 'Passes décisives selon les critères d’Opta', pt: 'Assistências segundo os critérios da Opta',
    ca: 'Assistències segons el criteri d’Opta',
  };
  const { selected, other, totals, ratings, card } = report;
  const date = report.qualifying[0].match.date;
  const max = Math.max(selected.ga.value ?? 0, other.ga.value ?? 0);
  const lines = [
    { label: text.selected, ga: selected.ga, color: mint },
    { label: text.otherMatches, ga: other.ga, color: '#a5b4fc' },
  ];
  const stats = [
    [text.matches, totals.appearances],
    [text.goals, totals.goals],
    [text.assists, totals.assists],
    [text.rating, performanceText('rating', ratings.average, locale)],
  ] as const;
  return <div style={{ ...row, width: 1200, height: 630, padding: '34px 54px 30px', flexDirection: 'column',
    alignItems: 'stretch', backgroundColor: '#0e1431', fontFamily: 'Geist', color: 'white', fontWeight: 500 }}>
    <div style={row}>
      <div style={{ ...strong, color: mint, fontSize: 26 }}>{cardKinds[locale]['Big games']}</div>
      <div style={{ ...strong, fontSize: 29 }}>yamalverse.com</div>
    </div>
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ ...strong, fontSize: 61 }}>Lamine Yamal</div>
      <div style={{ display: 'flex', fontSize: 22, marginTop: 12, flexWrap: 'wrap', color: muted }}>{context} · {card?.criteria}</div>
    </div>
    <div style={{ ...row, padding: '17px 0 20px', borderTop: rule, borderBottom: rule }}>
      {stats.map(([label, value]) => <div key={label} style={{ display: 'flex', width: '25%', flexDirection: 'column' }}>
        <div style={{ display: 'flex', fontSize: 23, color: muted }}>{label}</div>
        <div style={{ ...strong, fontSize: 64, marginTop: 7 }}>{value ?? '–'}</div>
      </div>)}
    </div>
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ ...strong, fontSize: 26, marginBottom: 9 }}>
        {text.per90Long}
      </div>
      {lines.map(({ label, ga, color }) => <div key={label} style={{ ...row, height: 54 }}>
        <div style={{ display: 'flex', fontSize: 22, width: 285, color }}>{label} ({ga.count})</div>
        <div style={{ display: 'flex', backgroundColor: '#273758', width: 679, height: 17, borderRadius: 4 }}>
          {ga.value !== null && max > 0 && <div style={{ width: ga.value * 679 / max, height: 17, borderRadius: 4, backgroundColor: color }} />}
        </div>
        <div style={{ ...strong, fontSize: 38, width: 128, color, justifyContent: 'flex-end' }}>
          {performanceText('ga', ga.value, locale)}
        </div>
      </div>)}
    </div>
    <div style={{ ...row, borderTop: rule, paddingTop: 15, color: muted, fontSize: 21 }}>
      <div style={{ display: 'flex' }}>{text.through + ' ' + gameDate(date, locale, true)}</div>
      <div style={{ display: 'flex' }}>{definition[locale]}</div>
    </div>
  </div>;
}
