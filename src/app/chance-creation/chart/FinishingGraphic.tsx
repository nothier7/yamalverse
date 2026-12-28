import type { CSSProperties } from 'react';
import type { ChanceCreationReport } from '../../lib/chanceCreation';
import { finishingCardRows, finishingSampleMinimum, recipientFinishingCard } from '../../lib/recipientFinishing';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { chanceLabels } from '../labels';
import { finishingLabels, metric } from '../recipientFinishingLabels';

const line: CSSProperties = { display: 'flex', alignItems: 'center' };
const rule = '1px solid #32415e';
const light = '#f8fbff', muted = '#bac9e0', over = '#59f0ca', under = '#fda4af';
const tone = (delta: number) => delta < 0 ? under : delta > 0 ? over : light;
const number = (width: number): CSSProperties => ({ ...line, width, justifyContent: 'flex-end' });

function bar(delta: number, limit: number, height: number, size = 340) {
  const middle = size / 2, width = Math.max(2, middle * Math.abs(delta) / limit);
  return <svg width={size} height={height + 16} viewBox={'0 0 ' + size + ' ' + (height + 16)}>
    <rect y="8" width={size} height={height} rx="3" fill="#182748" />
    <rect x={middle - 1} width="2" height={height + 16} fill="#8c9dba" />
    {delta === 0 ? <circle cx={middle} cy={8 + height / 2} r="6" fill={light} /> :
      <rect x={delta < 0 ? middle - width : middle} y="8" width={width} height={height} fill={tone(delta)} />}
  </svg>;
}

type Props = { report: ChanceCreationReport; locale: SiteLanguage; square: boolean };

export default function FinishingGraphic({ report, locale, square }: Props) {
  const card = recipientFinishingCard(report);
  if (!card) throw Error('Missing recipient xG sample');
  const { group, focus, omitted, excludedShots, excludedGoals } = card;
  const rows = finishingCardRows(group, focus, square);
  const stats = focus ?? group;
  const limit = Math.max(0.5, Math.ceil(Math.max(...rows.map(row => Math.abs(row.difference))) * 2) / 2);
  const t = finishingLabels[locale], c = chanceLabels[locale];
  const format = (value: number, signed = false) => metric(value, locale, signed);
  const rowHeight = Math.min(square ? 118 : 78, (square ? 680 : 230) / rows.length);
  const single = rows.length === 1;
  const notes = [
    omitted && t.omitted + ': ' + omitted,
    excludedShots > 0 && t.excluded + ': ' + excludedShots + (excludedGoals ? ' (' + c.goals + ': ' + excludedGoals + ')' : ''),
    rows.some(r => r.smallSample) && '* < ' + finishingSampleMinimum + ' ' + t.shots.toLowerCase(),
  ].filter(Boolean);

  return <div style={{ display: 'flex', flexDirection: 'column', width: 1080, height: square ? 885 : 350,
    color: light, whiteSpace: 'nowrap', justifyContent: 'space-between', fontWeight: 500 }}>
    <div style={{ ...line, justifyContent: 'space-between', height: square ? 96 : 49, borderBottom: rule }}>
      <span style={{ fontSize: square ? 32 : 26, fontWeight: 800, letterSpacing: '-0.025em' }}>{group.model}</span>
      <span style={{ fontSize: square ? 25 : 21, color: muted }}>
        {t.shots + ': ' + stats.shots + '    ·    ' + c.goals + ': ' + stats.goals + '    ·    xG: ' + format(stats.xg)}
      </span>
      <div style={{ ...line, color: tone(stats.difference) }}>
        <span style={{ fontSize: square ? 24 : 20 }}>{c.goals + ' − xG'}</span>
        <span style={{ marginLeft: 15, fontWeight: 800, fontSize: square ? 56 : 34, letterSpacing: '-0.04em' }}>
          {format(stats.difference, true)}
        </span>
      </div>
    </div>
    {rows.length <= (square ? 3 : 1) ? <div style={{ display: 'flex', flexDirection: 'column' }}>
      {rows.map(row => <div key={row.player} style={{ display: 'flex', flexDirection: 'column',
        justifyContent: 'space-around', height: square ? Math.min(490, 710 / rows.length) : 229 }}>
        <div style={{ ...line, justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: square && single ? 62 : 43, fontWeight: 800, letterSpacing: '-0.03em',
              color: row.slug === focus?.slug ? over : light }}>{row.name + (row.smallSample ? '*' : '')}</span>
            {!single && <span style={{ fontSize: 25, color: muted }}>
              {t.shots + ': ' + row.shots + ' · ' + c.goals + ': ' + row.goals + ' · xG: ' + format(row.xg)}
            </span>}
          </div>
          <span style={{ fontSize: square && single ? 106 : 64, fontWeight: 800, color: tone(row.difference) }}>
            {format(row.difference, true)}
          </span>
        </div>
        {bar(row.difference, limit, square && single ? 84 : 38, 1080)}
      </div>)}
      <div style={{ ...line, justifyContent: 'space-between', fontSize: square ? 24 : 19, color: muted }}>
        <span style={{ color: under }}>{format(-limit) + ' · ' + t.under}</span>
        <span style={{ color: over }}>{t.over + ' · ' + format(limit, true)}</span>
      </div>
    </div> : <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ ...line, color: muted, fontSize: square ? 23 : 19, height: square ? 52 : 36 }}>
        <span style={{ width: 50 }}>#</span>
        <span style={{ width: 272 }}>{c.player}</span>
        <span style={number(90)}>{t.shots}</span>
        <span style={number(84)}>{c.goals}</span>
        <span style={number(103)}>xG</span>
        <div style={{ ...line, width: 340, marginLeft: 30, justifyContent: 'space-between' }}>
          <span style={{ color: under }}>{format(-limit)}</span><span>0</span><span style={{ color: over }}>{format(limit, true)}</span>
        </div>
        <span style={number(111)}>{c.goals[0] + ' − xG'}</span>
      </div>
      {rows.map(row => {
        const active = focus?.slug === row.slug;
        return <div key={row.player} style={{ ...line, height: rowHeight, borderTop: rule,
          fontSize: square ? 33 : 26, fontWeight: 800, ...(active && { backgroundColor: '#123a49' }) }}>
          <span style={{ width: 50, fontSize: square ? 23 : 19, color: muted }}>{row.rank}</span>
          <span style={{ width: 272, fontSize: row.name.length > 16 ? 23 : square ? 30 : 25,
            color: active ? over : light, letterSpacing: '-0.025em' }}>{row.name}</span>
          <span style={number(90)}>{row.shots + (row.smallSample ? '*' : '')}</span>
          <span style={number(84)}>{row.goals}</span>
          <span style={number(103)}>{format(row.xg)}</span>
          <div style={{ display: 'flex', marginLeft: 30 }}>{bar(row.difference, limit, square ? 21 : 14)}</div>
          <span style={{ ...number(111), color: tone(row.difference), letterSpacing: '-0.025em' }}>{format(row.difference, true)}</span>
        </div>;
      })}
    </div>}
    <div style={{ ...line, height: square ? 53 : 35, borderTop: rule, fontSize: square ? 23 : 18, color: muted }}>
      {notes.join('    ·    ')}
    </div>
  </div>;
}
