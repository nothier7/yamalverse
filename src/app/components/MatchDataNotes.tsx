import Link from 'next/link';
import corrections from '../../../scripts/backfills/reviewed-corrections-001.json';
import recovered from '../../../scripts/backfills/reviewed-corrections-002.json';
import { advancedEvidence } from '../lib/advancedEvidence';
import type { Locale } from '../lib/locale';
import type { readMatchAdvancedStats } from '../lib/matchAdvancedStats';
import type { presentMatchStats } from '../lib/matchConfidence';
import type { MatchDetail } from '../lib/queries/getMatchDetail';
import { ratingEvidence } from '../lib/ratingEvidence';

type Props = {
  locale: Locale;
  match: MatchDetail;
  stats: ReturnType<typeof presentMatchStats>;
  advanced: ReturnType<typeof readMatchAdvancedStats>;
};

const link = 'rounded-sm font-medium text-indigo-200 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2';
const reviewed = [...corrections, ...recovered];

function Sources({ label, items }: { label: string; items: { name: string; url: string }[] }) {
  return (
    <p>
      {label}:{' '}
      {items.map(({ name, url }, index) => (
        <span key={url}>
          {index > 0 && ' · '}
          <a href={url} target="_blank" rel="noreferrer" className={link}>{name} ↗</a>
        </span>
      ))}
    </p>
  );
}

export default function MatchDataNotes({ locale, match, stats, advanced }: Props) {
  const es = locale === 'es';
  const rating = ratingEvidence(match);
  const report = advancedEvidence(match);
  const correction = reviewed.find(row => row.id === match.id && row.date === match.date &&
    row.team === match.team && row.opponent === match.opponent && row.competition === match.competition &&
    row.score === match.result_score?.replace('–', '-'));
  const fields = [
    ['touches', es ? 'toques' : 'touches'], ['xg', 'xG'],
    ['npxg', es ? 'xG sin penaltis' : 'non-penalty xG'], ['xa', 'xA'],
  ] as const;
  const pending = fields.filter(([key]) => match[key] === 0 && stats[key] === null).map(([, name]) => name);
  const measures = ['key_passes', 'big_chances_created', 'duels_won', 'fouls_drawn', 'penalties_won', 'crosses_completed'] as const;
  const count = advanced.kind === 'recorded' ? measures.filter(key => advanced.stats[key] !== null).length : 0;
  const coverage = new Intl.NumberFormat(locale, { style: 'percent' }).format(count / measures.length);

  return (
    <footer className="mt-6 space-y-2 border-t border-white/10 pt-4 text-sm leading-6 text-slate-300">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="font-semibold text-white">{es ? 'Datos y fuentes' : 'Data and sources'}</h2>
        <p className="tabular-nums">
          {es ? 'Estadísticas avanzadas disponibles' : 'Available advanced stats'}: {count}/{measures.length} ({coverage})
        </p>
      </div>
      <p>
        {es ? 'Un guion (–) indica que el dato no está disponible.' : 'A dash (–) means the stat is unavailable.'}
        {pending.length > 0 && <span className="text-slate-100">
          {es ? ' Sin confirmar: ' : ' Unconfirmed: '}{new Intl.ListFormat(locale).format(pending)}.
        </span>}
      </p>
      {rating && <Sources label={es ? 'Fuente de la nota' : 'Rating source'} items={[
        { name: es ? rating.label.replace(' via ', ' vía ') : rating.label, url: rating.href },
      ]} />}
      {advanced.kind === 'recorded' && <Sources label={es ? 'Fuentes de estadísticas avanzadas' : 'Advanced stat sources'} items={[
        { name: 'Sofascore', url: advanced.stats.advanced_stats_source_url }, ...(report?.quotedBy ?? []),
      ]} />}
      {correction && <Sources label={es ? 'Revisión del partido' : 'Match review'} items={correction.sources.map(url => ({
        name: new URL(url).hostname.replace(/^www\./, '') + (url.includes('/news/') ? (es ? ' (crónica)' : ' (report)') : ''), url,
      }))} />}
      <p>{es ? 'Las asistencias siguen el criterio de Opta.' : 'Assists follow Opta’s definition.'}</p>
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <Link className={`py-2 ${link}`} href={es ? '/es/metodologia#coverage' : '/methodology#coverage'}>
          {es ? 'Cobertura del archivo' : 'Archive coverage'} →
        </Link>
        <Link className={`py-2 ${link}`} href={`/feedback?type=correction&match=${match.id}`}>
          {es ? 'Notificar un error (en inglés)' : 'Report a correction'} →
        </Link>
      </div>
    </footer>
  );
}
