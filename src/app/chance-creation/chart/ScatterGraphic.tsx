import type { CSSProperties } from 'react';
import type { ChanceCreationReport } from '../../lib/chanceCreation';
import { finishingSampleMinimum } from '../../lib/recipientFinishing';
import { recipientScatterCard, scatterAxes, scatterCaptions } from '../../lib/recipientScatter';
import { languageTag, type SiteLanguage } from '../../lib/siteLanguages';
import { chanceLabels } from '../labels';
import { finishingLabels, metric } from '../recipientFinishingLabels';
import { scatterLabels } from '../scatterLabels';

type Props = { report: ChanceCreationReport; locale: SiteLanguage; square: boolean };
const line: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const stack: CSSProperties = { display: 'flex', flexDirection: 'column', justifyContent: 'space-between' };
const white = '#f8fbff', muted = '#bac9e0', mint = '#5eead4', pink = '#fda4af', navy = '#09142d';
const tone = (n: number) => n < 0 ? pink : n > 0 ? mint : white;
const rule = '1px solid #32415e';
const precise = (n: number) => Number(n.toFixed(1));

export default function ScatterGraphic({ report, locale, square }: Props) {
  const card = recipientScatterCard(report);
  if (!card) throw new Error('Missing qualifying shot sample');
  const { rows, model, minimum, focus, excludedShots, omitted } = card;
  const t = scatterLabels[locale], f = finishingLabels[locale], c = chanceLabels[locale];
  const selected = rows.findIndex(r => r.slug === focus?.slug);
  const featured = focus ?? rows[0];
  const width = square ? 968 : 708, height = square ? 460 : 186;
  const font = square ? 27 : 18, radius = square ? 11 : 7;
  const { xTicks, yTicks, zero, points } = scatterAxes(rows);
  const captions = scatterCaptions(rows, selected, width, height, font);
  const notes = [
    omitted && f.omitted + ': ' + omitted,
    excludedShots > 0 && f.excluded + ': ' + excludedShots,
  ].filter(Boolean).join('  ·  ');
  const legend = rows.some(r => r.smallSample) ? '< ' + finishingSampleMinimum + ' ' + f.shots.toLowerCase() : '';
  const caption = c.goals + ' − xG';
  const plotted = <div style={{ ...stack, width: width + 88, height: height + (square ? 125 : 76) }}>
    <div style={{ ...line, color: muted, fontSize: square ? 26 : 19 }}>
      <span>{caption + ' ↑'}</span>
      <span style={{ color: mint }}>{'+ ' + f.over}</span>
      <span style={{ color: pink }}>{'− ' + f.under}</span>
      <span>{f.shots + ' →'}</span>
    </div>
    <div style={{ display: 'flex', position: 'relative', width: width + 88, height: height + (square ? 91 : 54) }}>
      <svg width={width + 88} height={height + 36} viewBox={'-64 -18 ' + (width + 88) + ' ' + (height + 36)}>
        <rect width={width} height={precise(zero * height)} fill="#0d263d" />
        <rect y={precise(zero * height)} width={width} height={precise((1 - zero) * height)} fill="#201e38" />
        {xTicks.map(p => <path key={p.value} stroke="#32415e" strokeWidth="1" d={'M' + precise(p.x * width) + ' 0v' + height} />)}
        {yTicks.map(p => <path key={p.value} stroke={p.value ? '#32415e' : '#899fbb'}
          strokeWidth={p.value ? 1 : 2} d={'M0 ' + precise(p.y * height) + 'h' + width} />)}
        {points.map((p, i) => <circle key={i} cx={precise(p.x * width)} cy={precise(p.y * height)} r={radius}
          stroke={rows[i].smallSample ? tone(rows[i].difference) : navy} strokeWidth={rows[i].smallSample ? 3 : 1.5}
          fill={rows[i].smallSample ? navy : tone(rows[i].difference)} />)}
        {points.map((p, i) => i === Math.max(0, selected) &&
          <circle key={'focus' + i} cx={precise(p.x * width)} cy={precise(p.y * height)} r={radius + 5}
            fill="none" stroke={white} strokeWidth="2" />)}
      </svg>
      {yTicks.map(p => <span key={p.value} style={{ position: 'absolute', right: width + 38,
        top: 18 + p.y * height - font * 0.57, color: muted, fontSize: font }}>
        {p.value.toLocaleString(languageTag[locale], { signDisplay: 'exceptZero' })}
      </span>)}
      {xTicks.map(p => <span key={p.value} style={{ position: 'absolute', left: 64 + p.x * width - 24,
        width: 48, justifyContent: 'center', top: height + (square ? 36 : 28), color: muted, fontSize: font }}>
        {p.value}
      </span>)}
      {captions.map(p => <span key={p.index} style={{ position: 'absolute', left: 64 + p.x * width - width / 2,
        width, justifyContent: 'center', top: 18 + p.y * height - font * 0.57,
        fontSize: font, color: white, fontWeight: p.index === Math.max(0, selected) ? 800 : 500 }}>
        {p.label}
      </span>)}
    </div>
  </div>;
  const metrics = [[f.shots, String(featured.shots)], [c.goals, String(featured.goals)], ['xG', metric(featured.xg, locale)]];
  return <div style={{ ...stack, width: 1080, height: square ? 885 : 350, color: white }}>
    <div style={{ ...line, height: square ? 76 : 42, fontSize: square ? 28 : 21, borderBottom: rule }}>
      <span style={{ fontWeight: 800 }}>{model}</span>
      <span>{t.minimum + ': ' + minimum}</span>
      <span>{t.players + ': ' + rows.length + '/' + card.eligible}</span>
      {legend && <div style={line}>
        <svg width="26" height="20" viewBox="0 0 26 20"><circle cx="9" cy="10" r="7" stroke={muted} strokeWidth="3" fill="none" /></svg>
        <span>{legend}</span>
      </div>}
    </div>
    <div style={{ ...line, flexDirection: square ? 'column' : 'row' }}>
      {plotted}
      <div style={{ ...stack, width: square ? 1080 : 260, height: square ? 144 : 253,
        ...(square ? { borderTop: rule, paddingTop: 16 } : { borderLeft: rule, paddingLeft: 20 }) }}>
        <div style={{ ...line, alignItems: square ? 'center' : 'flex-start', flexDirection: square ? 'row' : 'column' }}>
          <span style={{ fontWeight: 800, fontSize: square ? 43 : featured.name.length > 15 ? 22 : 27, letterSpacing: '-0.03em' }}>
            {featured.name}
          </span>
          <div style={{ ...line, color: tone(featured.difference) }}>
            <span style={{ fontSize: square ? 51 : 38, fontWeight: 800 }}>{metric(featured.difference, locale, true)}</span>
            <span style={{ fontSize: square ? 27 : 19, marginLeft: 10 }}>{caption}</span>
          </div>
        </div>
        <div style={{ ...line, flexDirection: square ? 'row' : 'column' }}>
          {metrics.map(([label, value]) => <div key={label} style={{ ...line, width: square ? 284 : 240,
            fontSize: square ? 28 : 22, height: square ? 57 : 45, ...(!square && { borderTop: rule }) }}>
            <span style={{ color: muted }}>{label}</span><span style={{ fontWeight: 800 }}>{value}</span>
          </div>)}
        </div>
      </div>
    </div>
    {!!notes && <span style={{ fontSize: square ? 24 : 17, color: muted }}>{notes}</span>}
  </div>;
}
