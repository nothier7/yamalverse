import type { CSSProperties } from 'react';
import type { ChanceCreationReport } from '../../lib/chanceCreation';
import { qualityPlot, recipientQualityCard } from '../../lib/recipientQuality';
import { languageTag, type SiteLanguage } from '../../lib/siteLanguages';
import { gameDate } from '../../localizedGames/matchText';
import { chanceLabels } from '../labels';
import { finishingLabels, metric } from '../recipientFinishingLabels';
import { qualityLabels } from '../recipientQualityLabels';

type Props = { report: ChanceCreationReport; locale: SiteLanguage; square: boolean };
const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const col: CSSProperties = { display: 'flex', flexDirection: 'column', justifyContent: 'space-between' };
const mint = '#5eead4', gold = '#fde68a', muted = '#bac9e0', rule = '1px solid #32415e';

export default function QualityGraphic({ report, locale, square }: Props) {
  const card = recipientQualityCard(report);
  if (!card) throw new Error('Missing complete xG matches');
  const { group, omitted, excluded } = card;
  const { series } = group, last = series.length - 1;
  const latest = series[last];
  const t = qualityLabels[locale], c = chanceLabels[locale];
  const width = 1010, height = square ? 414 : 141;
  const plot = qualityPlot(series, width, height);
  const date = (iso: string) => gameDate(iso, locale, true);
  const format = (n: number) => metric(n, locale);
  const notes = [omitted && finishingLabels[locale].omitted + ': ' + omitted,
    excluded && t.excluded + ': ' + excluded].filter(Boolean).join(' · ');
  const stats = [
    { label: t.games, value: group.games }, { label: t.shots, value: group.shots },
    { label: 'xG', value: format(group.xg) }, { label: c.goals, value: group.goals },
    { label: t.perShot, value: group.perShot === null ? '—' : format(group.perShot) },
  ];
  return <div style={{ ...col, width: 1080, height: square ? 885 : 350, color: '#f8fbff' }}>
    <div style={{ ...row, height: square ? 136 : 64, borderBottom: rule }}>
      <span style={{ fontWeight: 800, fontSize: square ? 36 : 28 }}>{group.model}</span>
      {stats.map(s => <div key={s.label} style={{ ...col, alignItems: 'flex-end' }}>
        <span style={{ fontSize: square ? 26 : 18, color: muted }}>{s.label}</span>
        <span style={{ fontSize: square ? 52 : 30, fontWeight: 800, letterSpacing: '-0.04em' }}>{s.value}</span>
      </div>)}
    </div>
    <div style={{ ...row, height: square ? 56 : 38, fontSize: square ? 29 : 23 }}>
      <span style={{ fontWeight: 800 }}>{group.window === 1 ? t.individual : t.rolling}</span>
      <div style={{ ...row, color: mint, marginLeft: 'auto' }}>
        <svg width="54" height="8"><path d="M0 4H44" stroke={mint} strokeWidth="5" /></svg>
        <span>xG</span>
      </div>
      <div style={{ ...row, color: gold, marginLeft: 32 }}>
        <svg width="54" height="8"><path d="M0 4H44" stroke={gold} strokeWidth="5" strokeDasharray="8 4" /></svg>
        <span>{c.goals}</span>
      </div>
    </div>
    <div style={col}>
      <div style={row}>
        <div style={{ ...col, color: muted, fontSize: square ? 25 : 18, height: height + 22 }}>
          {[plot.ceiling, plot.ceiling / 2, 0].map(tick =>
            <span key={tick}>{tick.toLocaleString(languageTag[locale])}</span>)}
        </div>
        <svg width={width + 22} height={height + 22} viewBox={'-11 -11 ' + (width + 22) + ' ' + (height + 22)}>
          {[0, height / 2, height].map(y => <path key={y} d={'M0 ' + y + 'h' + width} stroke="#405270" strokeWidth="2" />)}
          {last > 0 && <path d={plot.xg + 'V' + height + 'H0Z'} fill="#113749" />}
          {last > 0 && <path d={plot.goals} stroke={gold} strokeWidth="3" strokeDasharray="8 5" fill="none" />}
          {last > 0 && <path d={plot.xg} stroke={mint} strokeWidth="4" strokeLinejoin="round" fill="none" />}
          {last === 0 && <rect x="280" y={plot.y(latest.xg)} width="170" height={height - plot.y(latest.xg)} fill={mint} />}
          {last === 0 && <rect x="560" y={plot.y(latest.goals)} width="170" height={height - plot.y(latest.goals)} fill={gold} />}
          <circle cx={last ? width : 645} cy={plot.y(latest.goals)} r="9" fill={gold} />
          <circle cx={last ? width : 365} cy={plot.y(latest.xg)} r="5" fill={mint} stroke="#09142d" strokeWidth="2" />
        </svg>
      </div>
      <div style={{ ...row, color: muted, fontSize: square ? 26 : 19, marginLeft: 54, marginTop: square ? 8 : 0 }}>
        <span>{date(last ? series[0].end : series[0].start)}</span>
        {series[0].start !== latest.end && <span>{date(latest.end)}</span>}
      </div>
    </div>
    <div style={{ ...row, height: square ? 72 : 35, borderTop: rule, fontSize: square ? 28 : 20 }}>
      <span>{t.latest + ' · ' + format(latest.xg) + ' xG · ' + c.goals + ': ' + latest.goals}</span>
      {!square && <span style={{ fontSize: 17, color: muted }}>{notes}</span>}
      {square && <span style={{ fontWeight: 800 }}>
        {t.shots + ': ' + latest.shots + ' · ' + t.perShot + ': ' + (latest.perShot === null ? '—' : format(latest.perShot))}
      </span>}
    </div>
    {square && !!notes && <span style={{ color: muted, fontSize: 23 }}>{notes}</span>}
  </div>;
}
