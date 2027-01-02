import type { CSSProperties } from 'react';
import { getTeamInitials } from '../../components/teamCrests';
import type { matchCard } from '../../lib/matchCard';
import { FORMATS, type CardFormat } from '../../lib/matchCardFormat';

type Card = ReturnType<typeof matchCard>;
export type Art = { logo: string | null; team: string | null; opponent: string | null };

const muted = '#c3d1e9';
const line = '2px solid #344465';
const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const center: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'center' };
const heavy: CSSProperties = { display: 'flex', fontWeight: 800, lineHeight: 1, letterSpacing: '-0.03em' };

export function badge({ rating, grade, ratingLabel }: Card, size: number) {
  const color = rating === null ? '#344465' : rating >= 9 ? '#374df5' : rating >= 8 ? '#23d2e5'
    : rating >= 7 ? '#52e599' : rating >= 6.5 ? '#ffd557' : rating >= 6 ? '#ff9848' : '#ff696c';
  const shine = rating !== null && rating >= 9;
  return <div style={{ ...center, flexDirection: 'column', width: size * 1.26, height: size, backgroundColor: color,
    borderRadius: size * 0.17, color: rating === null || shine ? 'white' : '#071123',
    ...(shine && { backgroundImage: 'linear-gradient(125deg, #263bdc 15%, #667dff 42%, #364df4 49%, #1930cf 90%)' }) }}>
    <div style={{ ...heavy, fontSize: size * .51 }}>{grade}</div>
    <div style={{ display: 'flex', fontSize: size * .204 }}>{ratingLabel}</div>
  </div>;
}

export function crest(src: string | null, name: string, size: number) {
  return src
    // ImageResponse embeds the original PNG bytes, never a browser URL.
    // eslint-disable-next-line @next/next/no-img-element
    ? <img alt="" width={size} height={size} style={{ objectFit: 'contain' }} src={src} />
    : <div style={{ ...center, ...heavy, width: size, height: size, fontSize: size * 0.43 }}>{getTeamInitials(name)}</div>;
}

function pitch(width: number, height: number) {
  return <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: 'absolute', left: 0, top: 0 }}>
    <g transform={`translate(${width - 180} 0) rotate(32)`} fill="none" stroke="#7c9fef" opacity=".16" strokeWidth="3">
      <rect x="-420" y="-160" width="860" height="1420" />
      <path d="M-210 -160v320h440v-320M-75 -160v240H95v-240M-420 550h860" />
      <circle cx="10" cy="550" r="121" />
      <path d="M-89 160a131 131 0 0 0 198 0" />
    </g>
  </svg>;
}

function strip(metrics: Card['headline'], size: number) {
  if (!metrics.length) return null;
  const longest = Math.max(...metrics.map(metric => metric.label.length));
  const labelSize = Math.min(size * .46, 510 / longest);
  return <div style={{ ...row, width: '100%', borderTop: line, borderBottom: line, padding: `${size * .42}px 0` }}>
    {metrics.map(({ label, value }, i) => <div key={label} style={{
      ...center, flexDirection: 'column', width: 100 / metrics.length + '%', ...(i && { borderLeft: line }),
    }}>
      <div style={{ ...heavy, fontSize: size }}>{value}</div>
      <div style={{ display: 'flex', marginTop: 8, fontSize: labelSize, color: muted }}>{label}</div>
    </div>)}
  </div>;
}

export function matchPoster(card: Card, format: CardFormat, art: Art) {
  const { width, height } = FORMATS[format];
  const wide = format === 'preview';
  const square = format === 'square';
  const story = format === 'story';
  const crestSize = wide ? 94 : square ? 126 : 154;
  const side = (name: string, src: string | null) => <div style={{ ...center, flexDirection: 'column', width: '34%' }}>
    {crest(src, name, crestSize)}
    <div style={{ ...heavy, marginTop: 16, textAlign: 'center', fontSize: Math.min(wide ? 35 : 43, Math.floor(580 / name.length)) }}>{name}</div>
  </div>;
  const stats = card.details.slice(0, square ? 3 : story ? 6 : 4);

  return <div style={{ display: 'flex', width, height, flexDirection: 'column', justifyContent: 'space-between',
    backgroundColor: '#081329', backgroundImage: 'linear-gradient(150deg, #18336a 0%, #0a1832 47%, #070f21 100%)',
    padding: wide ? '37px 57px' : story ? '190px 68px 230px' : '50px 60px',
    fontFamily: 'Geist', fontWeight: 500, color: '#fafcff' }}>
    {pitch(width, height)}
    <div style={{ ...row, fontSize: wide ? 27 : 31 }}>
      <div style={{ ...row, ...heavy, fontSize: wide ? 34 : 39, marginLeft: -12 }}>
        {art.logo && crest(art.logo, 'Yamalverse', wide ? 62 : 74)}
        Yamalverse
      </div>
      <div style={{ display: 'flex', alignItems: 'center', fontSize: card.competition.length > 23 ? 26 : wide ? 27 : 31 }}>
        {card.competition}
        <div style={{ width: 8, height: 8, margin: '0 18px', borderRadius: 8, backgroundColor: '#ff6888' }} />
        <div style={{ display: 'flex', color: muted }}>{card.date}</div>
      </div>
    </div>
    <div style={{ ...row, justifyContent: 'center' }}>
      {side(card.team, art.team)}
      <div style={{ ...center, ...heavy, width: '32%', fontSize: card.result.length > 3 ? 112 : wide ? 132 : 150 }}>{card.result}</div>
      {side(card.opponent, art.opponent)}
    </div>
    <div style={{ ...row, justifyContent: card.showRating ? 'space-between' : 'center', padding: wide ? '0 24px' : '0 4px' }}>
      <div style={{ ...heavy, fontSize: wide ? 82 : square ? 91 : 99 }}>Lamine Yamal</div>
      {card.showRating ? badge(card, wide ? 99 : 126) : null}
    </div>
    {strip(wide ? card.preview : card.headline, wide ? 54 : square ? 65 : 78)}
    {!wide && stats.length > 0 && <div style={{ display: 'flex', flexDirection: 'column' }}>
      {stats.map(({ label, value }, i) => <div key={label} style={{ ...row, height: square ? 61 : 78,
        ...(i + 1 !== stats.length && { borderBottom: '1px solid #263652' }) }}>
        <div style={{ display: 'flex', color: muted, fontSize: square ? 35 : 40 }}>{label}</div>
        <div style={{ ...heavy, fontSize: square ? 40 : 47 }}>{String(value)}</div>
      </div>)}
    </div>}
    {!wide && <div style={{ ...row, fontSize: 31 }}>
      <div style={{ display: 'flex', width: 105, height: 9, transform: 'skewX(-24deg)', backgroundColor: '#608eff' }}>
        <div style={{ display: 'flex', width: 47, height: 9, backgroundColor: '#ff6888' }} />
      </div>
      <div style={{ ...heavy }}>yamalverse.com</div>
    </div>}
  </div>;
}
