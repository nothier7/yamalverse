import ShareChartDialog from '../components/ShareChartDialog';
import { chartColors as c } from '../lib/chartColors';
import type { SiteLanguage } from '../lib/siteLanguages';
import type { SeasonPresentation } from './seasonText';

const mint = '#5eead4', blue = '#a5b4fc';

export default function SeasonCard({ panel, locale, url, close }: {
  panel: SeasonPresentation; locale: SiteLanguage; url: string; close: () => void;
}) {
  const { caption, title, left, right, sample, context, rows } = panel;
  const filename = 'yamal-big-games-' + [left, right].join('-vs-').replaceAll('/', '-') + '.png';
  return <ShareChartDialog filename={filename} locale={locale} title={title} text={caption + '\n' + url}
    post={{ caption, url }} close={close}>
    <rect width={720} height={720} fill={c.sheet} />
    <rect width={720} height={119} fill={c.header} />
    <path d="M32 36l15-15h10L42 36z" fill={c.gold} />
    <path d="M48 36l15-15h10L58 36z" fill={c.focus} />
    <text x={83} y={36} fontSize={17} fontWeight={700}>{title}</text>
    <text x={688} y={36} textAnchor="end" fontSize={17} fontWeight={700}>yamalverse.com</text>
    <text x={32} y={93} fontSize={40} fontWeight={750} fill={mint}>{left}</text>
    <text x={688} y={93} fontSize={40} fontWeight={750} fill={blue} textAnchor="end">{right}</text>
    <text x={360} y={89} textAnchor="middle" fontSize={22} fill={c.muted}>vs</text>
    <text x={360} y={153} textAnchor="middle" fontSize={context.length > 54 ? 15 : 18} fill={c.muted}>{context}</text>
    {rows.map(({ label, metric, max, a, b }, i) => {
      const width = (value: number | null) => max && value ? 148 * value / max : 0;
      return <g key={metric} transform={'translate(0 ' + (202 + i * 58) + ')'}>
        {metric === 'ga' && <rect x={16} y={-29} width={688} height={58} fill={c.header} rx={6} />}
        <path d="M32 -29H688" stroke={c.grid} />
        <text x={360} y={6} textAnchor="middle" fontSize={18} fontWeight={600} fill={c.title}>{label}</text>
        {([a, b] as const).map(({ value, display, coverage }, side) => {
          const x = side ? 688 : 32;
          const color = side ? blue : mint;
          return <g key={side} fill={color} textAnchor={side ? 'end' : 'start'}>
            <text x={x} y={coverage ? 1 : 9} fontSize={26} fontWeight={750}>{display}</text>
            {coverage && <text x={x} y={20} fontSize={14} fill={c.muted}>{coverage}</text>}
            <rect x={side ? 470 : 102} y={-5} width={148} height={10} rx={3} fill={c.grid} />
            <rect x={side ? 470 : 250 - width(value)} y={-5} width={width(value)} height={10} rx={3} />
          </g>;
        })}
      </g>;
    })}
    <path d="M32 637H688" stroke={c.grid} />
    <text x={360} y={687} textAnchor="middle" fontSize={21} fontWeight={600} fill={c.muted}>{sample}</text>
  </ShareChartDialog>;
}
