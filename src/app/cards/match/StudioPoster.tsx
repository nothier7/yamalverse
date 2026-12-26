import type { CSSProperties } from 'react';
import type { matchCard } from '../../lib/matchCard';
import { FORMATS, type CardFormat } from '../../lib/matchCardFormat';
import { languageTag, type SiteLanguage } from '../../lib/siteLanguages';
import type { Metric, Selection } from '../../lib/studio';
import { badge, crest, type Art } from './MatchPoster';

const palettes = {
  paper: { bg: '#f6f8fc', text: '#101c36', secondary: '#475976', line: '#cfdaeb', accent: '#1559d6', dot: '#f33864' },
  ink: { bg: '#0e1729', text: '#ffffff', secondary: '#c1cde2', line: '#33435e', accent: '#50e2c4', dot: '#ffbe55' },
  club: { bg: '#142778', text: '#ffffff', secondary: '#d2dcff', line: '#4557a1', accent: '#ffd35e', dot: '#ff417a' },
};
const formLabel = {
  en: 'Match ratings', es: 'Notas por partido', ca: 'Notes per partit', pt: 'Notas por jogo', fr: 'Notes par match',
};
const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const heavy: CSSProperties = { display: 'flex', fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1 };
type Palette = typeof palettes.paper;

function trend(ratings: (number | null)[], p: Palette, width: number, height: number) {
  const points = ratings.map((r, i) => {
    if (r == null) return null;
    const x = (i + 0.5) * width / ratings.length;
    const y = 22 + (10 - r) / 7 * (height - 44);
    return { x, y };
  });
  return <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
    {[0, 1, 2].map(n => <line key={n} x1="0" x2={width} y1={22 + n * (height - 44) / 2}
      y2={22 + n * (height - 44) / 2} stroke={p.line} strokeWidth="2" strokeDasharray="6 8"/>)}
    {points.map((pt, i) => {
      const prev = points[i - 1];
      return pt && prev && <line key={i} x1={prev.x} x2={pt.x} y1={prev.y} y2={pt.y}
        stroke={p.accent} strokeWidth="6" strokeLinecap="round" />;
    })}
    {points.map((pt, i) => pt && <circle key={i} cx={pt.x} cy={pt.y} r={i === points.length - 1 ? 16 : 10}
      fill={i === points.length - 1 ? p.dot : p.accent} stroke={p.bg} strokeWidth="4"/>)}
  </svg>;
}

export function studioPoster(card: ReturnType<typeof matchCard>, format: CardFormat, art: Art, locale: SiteLanguage,
  style: Selection['style'], metrics: Metric[], ratings: (number | null)[]) {
  const { width, height } = FORMATS[format];
  const p = palettes[style];
  const wide = format === 'preview';
  const tall = height >= 1350;
  const story = format === 'story';
  const size = wide ? 68 : tall ? 120 : 96;
  const rule = '2px solid ' + p.line;
  const labelSize = wide ? 26 : tall ? 34 : 30;
  const showTrend = !wide && ratings.filter(n => n !== null).length > 1;
  const number = new Intl.NumberFormat(languageTag[locale], { maximumFractionDigits: 1 });
  const side = (name: string, src: string | null, left: boolean) => <div style={{
    ...row, width: '39%', justifyContent: 'flex-end', flexDirection: left ? 'row' : 'row-reverse',
  }}>
    <div style={{ ...heavy, margin: '0 22px', fontSize: Math.min(39, 402 / Math.max(...name.split(' ').map(word => word.length))), maxWidth: 214, textAlign: 'center' }}>{name}</div>
    {crest(src, name, size)}
  </div>;

  return <div style={{ width, height, display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
    fontFamily: 'Geist', fontWeight: 500, color: p.text, backgroundColor: p.bg, fontSize: labelSize,
    padding: wide ? '36px 56px' : story ? '204px 64px 224px' : '56px 64px' }}>
    <div style={{ ...row, color: p.secondary }}>
      <div style={{ ...row, fontSize: card.competition.length > 26 ? 25 : labelSize }}>
        <div style={{ display: 'flex', width: 28, height: 28, backgroundColor: p.accent, marginRight: 16 }}>
          <div style={{ display: 'flex', width: 11, height: 28, backgroundColor: p.dot }} />
        </div>
        {card.competition}
      </div>
      {card.date}
    </div>
    <div style={row}>
      <div style={{ ...heavy, fontSize: wide ? 96 : tall ? 111 : 102 }}>Lamine Yamal</div>
      {badge(card, wide ? 100 : 126)}
    </div>
    <div style={{ ...row, borderTop: rule, borderBottom: rule, padding: wide ? '25px 0' : tall ? '52px 0' : '36px 0' }}>
      {side(card.team, art.team, true)}
      <div style={{ ...heavy, fontSize: card.result.length > 3 ? 62 : 86 }}>{card.result}</div>
      {side(card.opponent, art.opponent, false)}
    </div>
    <div style={{ ...row, flexWrap: 'wrap' }}>
      {metrics.map(({ key, label, value }, i) => <div key={key} style={{
        display: 'flex', flexDirection: 'column', width: tall ? '50%' : 100 / metrics.length + '%',
        ...((tall ? i % 2 : i) && { borderLeft: rule }), alignItems: 'center', marginTop: tall && i > 1 ? 48 : 0,
      }}>
        <div style={{ ...heavy, color: p.accent, fontSize: tall ? 102 : metrics.some(m => m.value.length > 4) ? 61 : wide ? 76 : 81 }}>{value}</div>
        <div style={{ display: 'flex', textAlign: 'center', marginTop: 14, color: p.secondary,
          fontSize: tall ? 34 : Math.min(labelSize, 360 / Math.max(...label.split(' ').map(s => s.length))),
          height: tall ? 88 : 74, maxWidth: '95%' }}>{label}</div>
      </div>)}
    </div>
    {showTrend && <div style={{ display: 'flex', flexDirection: 'column', borderTop: rule, paddingTop: 30 }}>
      <div style={{ ...row, color: p.secondary }}>
        {formLabel[locale]}
        <div style={{ ...heavy, color: p.accent }}>{card.grade + ' / 10'}</div>
      </div>
      {trend(ratings, p, width - 128, story ? 188 : 127)}
      <div style={{ ...row, fontSize: 27 }}>
        {ratings.map((r, i) => <div key={i} style={{ display: 'flex', justifyContent: 'center',
          width: 100 / ratings.length + '%', color: i === ratings.length - 1 ? p.accent : p.secondary }}>
          {r === null ? '–' : number.format(r)}
        </div>)}
      </div>
    </div>}
    <div style={{ ...row, borderTop: rule, paddingTop: wide ? 10 : 20 }}>
      <div style={{ ...row, ...heavy, fontSize: labelSize + 5, marginLeft: -10 }}>
        {art.logo && crest(art.logo, 'Yamalverse', wide ? 53 : 64)}Yamalverse
      </div>
      <div style={{ display: 'flex', color: p.secondary }}>yamalverse.com</div>
    </div>
  </div>;
}
