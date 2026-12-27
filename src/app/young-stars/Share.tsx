import ShareChartDialog from '../components/ShareChartDialog';
import { chartColors as c } from '../lib/chartColors';
import type { StarReport, StarSelection } from '../lib/youngStars';
import CapStrip from './CapStrip';

type ShareProps = {
  selection: StarSelection;
  report: StarReport;
  url: string;
  close: () => void;
};

export default function Share({ selection, report, url, close }: ShareProps) {
  const { rows, title, summary } = report;
  const headToHead = rows.length === 2;
  const dense = rows.length === 5;
  const sources = selection.player === 'all' ? 'RFEF · RSSSF · FBref'
    : selection.player === 'vinicius' ? 'RFEF · FBref' : 'RFEF · RSSSF';

  return (
    <ShareChartDialog title={summary} post={{ caption: summary, url }} text={summary + ' · ' + url} close={close}
      filename={'young-stars-' + selection.player + '-' + selection.caps + '-caps.png'}>
      <rect width="720" height="720" fill={c.sheet} />
      <rect width="720" height="134" fill={c.header} />
      <path d="M32 36l15-15h10L42 36z" fill={c.gold} />
      <path d="M48 36l15-15h10L58 36z" fill={c.focus} />
      <text x="83" y="36" fontSize="17" fontWeight="700">YOUNG STARS</text>
      <text x="688" y="36" textAnchor="end" fontSize="17" fontWeight="700">yamalverse.com</text>
      <text x="32" y="84" fontSize="38" fontWeight="750" letterSpacing="-1">{title}</text>
      <text x="32" y="114" fill={c.muted} fontSize="18">Senior internationals · Age at cap {selection.caps}</text>
      {rows.map((row, index) => (
        <g key={row.name} transform={'translate(32 ' + (headToHead ? 226 + 211 * index : 172 + (dense ? 100 : 122) * index) + ')'}>
          <text fontSize={headToHead ? 34 : 24} fontWeight="700" fill={row.color}>{row.name}</text>
          <text x={dense ? 240 : 0} y={dense ? 0 : 24} fontSize="16" fill={c.muted}>{row.team} · {row.dateLabel} · {row.age}</text>
          <text x="656" y={dense ? 0 : 19} textAnchor="end" fill={row.color} fontSize={headToHead ? 68 : dense ? 36 : 48} fontWeight="750">
            {row.total}
          </text>
          <svg y={headToHead ? 52 : dense ? 12 : 29} width="656" height="50">
            <CapStrip goals={row.goals} color={row.color} />
          </svg>
        </g>
      ))}
      <path d="M32 650H688" stroke={c.grid} />
      <text x="32" y="679" fontSize="16">One slot per cap · One dot per goal · Includes friendlies</text>
      <text x="32" y="703" fontSize="15" fill={c.muted}>Match logs: {sources}</text>
    </ShareChartDialog>
  );
}
