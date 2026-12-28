import ShareChartDialog from '../components/ShareChartDialog';
import { chartColors as c } from '../lib/chartColors';
import type { SiteLanguage } from '../lib/siteLanguages';
import { teammateCard, type TeammateSelection } from '../lib/teammateCard';

type Props = { selection: TeammateSelection; locale: SiteLanguage };

export function TeammateGraphic({ card }: { card: ReturnType<typeof teammateCard> }) {
  const titleSize = Math.min(41, 1060 / card.title.length);
  return <>
    <rect width="720" height="720" fill={c.sheet}/>
    <rect width="720" height="144" fill={c.header}/>
    <path d="M32 39l15-15h10L42 39z" fill={c.gold}/>
    <path d="M48 39l15-15h10L58 39z" fill={c.focus}/>
    <text x="83" y="39" fontSize="17" fontWeight="700">{card.mode}</text>
    <text x="688" y="39" textAnchor="end" fontSize="17" fontWeight="700">yamalverse.com</text>
    <text x="30" y="92" fontSize={titleSize} fontWeight="750" letterSpacing="-0.8">{card.title}</text>
    <text x="32" y="124" fontSize="18" fill={c.muted}>{card.context}</text>

    <g stroke={c.grid} strokeWidth="2" fill="none">
      <path d="M360 144v180M0 170h56v128H0M0 204h19v60H0M720 170h-56v128h56M720 204h-19v60h19"/>
      <circle cx="360" cy="234" r="69"/>
    </g>
    <rect x="283" y="212" width="154" height="44" fill={c.sheet}/>
    <text x="360" y="242" textAnchor="middle" fill={c.title} fontSize="23" fontWeight="700">{card.metric}</text>
    {[card.left, card.right].map(({ label, rate }, i) =>
      <g key={label} textAnchor="middle" fill={i ? c.gold : c.focus}>
        <text x={i ? 551 : 169} y="206" fontSize="22" fontWeight="650">{label}</text>
        <text x={i ? 551 : 169} y="277" fontSize={rate.length > 4 ? 61 : 78} fontWeight="750" letterSpacing="-2">{rate}</text>
      </g>
    )}

    {card.rows.map(({ label, left, right }, i) =>
      <g key={label} transform={'translate(0 ' + (357 + 66 * i) + ')'}>
        <path d="M32 -33H688" stroke={c.grid}/>
        <text x="360" y="7" textAnchor="middle" fontSize="19" fontWeight="550" fill={c.title}>{label}</text>
        {[left, right].map(({ value, fraction }, side) => {
          const width = 130 * fraction;
          return <g key={side} fill={side ? c.gold : c.focus}>
            <text x={side ? 688 : 32} y="10" textAnchor={side ? 'end' : 'start'}
              fontSize={value.length > 5 ? 25 : 29} fontWeight="700">{value}</text>
            <rect x={side ? 462 : 128} y="-6" width="130" height="12" rx="3" fill={c.grid}/>
            <rect x={side ? 462 : 258 - width} y="-6" width={width} height="12" rx="3"/>
          </g>;
        })}
      </g>
    )}

    <path d="M32 588H688" stroke={c.grid}/>
    <g fill={c.muted} textAnchor="middle">
      <text x="360" y="635" fontSize="17">{card.method}</text>
      <text x="360" y="674" fontSize="16" fontWeight="600">ESPN · Yamalverse · {card.minimum}</text>
    </g>
  </>;
}

export default function TeammateCard({ close, ...props }: Props & { close: () => void }) {
  const card = teammateCard(props.locale, props.selection);
  return <ShareChartDialog close={close} locale={props.locale} title={card.alt}
    filename={card.filename} post={card.post} text={card.post.caption + '\n' + card.post.url}>
    <TeammateGraphic card={card}/>
  </ShareChartDialog>;
}
