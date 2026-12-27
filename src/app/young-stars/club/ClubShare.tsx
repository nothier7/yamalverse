import ShareChartDialog from '../../components/ShareChartDialog';
import { chartColors as c } from '../../lib/chartColors';
import { clubDate, type ClubReport, type ClubSelection } from '../../lib/youngClub';
import GoalStrip from './GoalStrip';

type Props = { report: ClubReport; selection: ClubSelection; url: string; close: () => void };

export default function ClubShare({ report, selection, url, close }: Props) {
  const { title, rows, summary, capacity } = report;
  const height = 522 / rows.length;
  const compact = rows.length > 4;
  const file = ['young-stars-club', selection.player, selection.mode, selection.at].join('-') + '.png';
  return (
    <ShareChartDialog title={summary} post={{ caption: summary, url }} text={summary + ' · ' + url} close={close} filename={file}>
      <rect width="720" height="720" fill={c.sheet} />
      <rect width="720" height="115" fill={c.header} />
      <path d="M32 36l15-15h10L42 36z" fill={c.gold} />
      <path d="M48 36l15-15h10L58 36z" fill={c.focus} />
      <text x="83" y="36" fontSize="17" fontWeight="700">YOUNG STARS</text>
      <text x="688" y="36" textAnchor="end" fontSize="17" fontWeight="700">yamalverse.com</text>
      <text x="32" y="90" fontSize="41" fontWeight="750" letterSpacing="-1">{title}</text>
      {rows.map((row, index) => (
        <g key={row.id} transform={'translate(32 ' + (120 + height * (index + 0.5)) + ')'}>
          <text y={compact ? -7 : -16} fontSize={compact ? 22 : 28} fontWeight="700" fill={row.color}>{row.name}</text>
          <text x="548" y={compact ? -7 : -16} textAnchor="end" fontSize="18" fill={c.muted}>
            {row.context} · {clubDate(row.date)}
          </text>
          <text x="656" y="17" textAnchor="end" fill={row.color} fontSize={compact ? 44 : 56} fontWeight="750">
            {row.total}
          </text>
          <svg y={compact ? 1 : 0} width="548" height={compact ? 32 : 40}>
            <GoalStrip capacity={capacity} total={row.total} color={row.color} />
          </svg>
        </g>
      ))}
      <path d="M32 650H688" stroke={c.grid} />
      <text x="32" y="678" fontSize="19">One coloured block per goal · Grouped in fives</text>
      <text x="32" y="702" fontSize="17" fill={c.muted}>Competitive first-team games · Sources at yamalverse.com/young-stars/club</text>
    </ShareChartDialog>
  );
}
