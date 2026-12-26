import Link from 'next/link';
import corrections from '../../../scripts/backfills/reviewed-corrections-001.json';
import recovered from '../../../scripts/backfills/reviewed-corrections-002.json';
import touches from '../../../scripts/backfills/reviewed-corrections-003.json';
import progression from '../../../scripts/backfills/reviewed-corrections-004.json';
import { advancedEvidence, supplementalEvidence } from '../lib/advancedEvidence';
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
const reviewed = [...corrections, ...recovered, ...touches, ...progression];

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
  const supplements = supplementalEvidence(match);
  const labels = {
    big_chances_created: es ? 'Grandes ocasiones creadas' : 'Big chances created',
    key_passes: es ? 'Pases clave' : 'Key passes',
    duels_attempted: es ? 'Duelos' : 'Duels',
    fouls_drawn: es ? 'Faltas recibidas' : 'Fouls drawn',
    crosses_attempted: es ? 'Centros' : 'Crosses',
    penalties_won: es ? 'Penaltis provocados' : 'Penalties won',
  };
  const pairingOnly = report?.source.includes('/football/match/') && !report.source.includes('#id:');
  const reviewedSources = reviewed.filter(row => row.id === match.id && row.date === match.date &&
    row.team === match.team && row.opponent === match.opponent && row.competition === match.competition &&
    row.score === match.result_score?.replace('–', '-')).flatMap(row => row.sources);
  const fields = [
    ['touches', es ? 'toques' : 'touches'], ['xg', 'xG'],
    ['npxg', es ? 'xG sin penaltis' : 'non-penalty xG'], ['xa', 'xA'],
  ] as const;
  const pending = fields.filter(([key]) => match[key] === 0 && stats[key] === null).map(([, name]) => name);
  const measures = ['key_passes', 'big_chances_created', 'duels_won', 'fouls_drawn', 'penalties_won', 'crosses_completed'] as const;
  const count = advanced.kind === 'recorded' ? measures.filter(key => advanced.stats[key] !== null).length : 0;
  const coverage = new Intl.NumberFormat(locale, { style: 'percent' }).format(count / measures.length);

  return (
    <footer id="match-sources" className="mt-6 scroll-mt-20 space-y-2 border-t border-white/10 pt-4 text-sm leading-6 text-slate-300">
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
      {match.pitchapi_match_id && <p>
        <a href="https://pitchapi.dev/docs/metrics" className={link}>PitchAPI ↗</a>
        {es ? ' y el archivo definen la progresión de forma distinta.' : ' and the archive define progression differently.'}
      </p>}
      {rating && <Sources label={es ? 'Fuente de la nota' : 'Rating source'} items={[
        { name: es ? rating.label.replace(' via ', ' vía ') : rating.label, url: rating.href },
      ]} />}
      {advanced.kind === 'recorded' && <Sources label={es ? 'Fuentes de estadísticas avanzadas' : 'Advanced stat sources'} items={[
        ...(report?.quotedBy ?? []).filter(item => !supplements.some(group => group.sources.some(source => source.url === item.url))),
        ...(pairingOnly ? [] : [{ name: 'Sofascore', url: advanced.stats.advanced_stats_source_url }]),
      ]} />}
      {supplements.map(group => <Sources key={group.fields.join(',')}
        label={group.fields.map(field => labels[field]).join(' · ')}
        items={group.sources.map(source => {
          if (source.name === 'StatMuse (Att.)') return { ...source, name: es ? 'StatMuse (intentos)' : 'StatMuse (attempted)' };
          if (source.name === 'StatMuse (Comp.)') return { ...source, name: es ? 'StatMuse (aciertos)' : 'StatMuse (completed)' };
          return source;
        })} />)}
      {report && pairingOnly && <Sources label={es ? 'Historial entre equipos' : 'Head-to-head history'}
        items={[{ name: 'Sofascore', url: report.source }]} />}
      {reviewedSources.length > 0 && <Sources label={es ? 'Revisión del partido' : 'Match review'} items={reviewedSources.map(url => ({
        name: url.includes('/fbref.com/') ? 'FBref' : new URL(url).hostname.replace(/^www\./, '') + (url.includes('/news/') ? (es ? ' (crónica)' : ' (report)') : ''), url,
      }))} />}
      <p>{es ? 'Las asistencias siguen el criterio de Opta.' : 'Assists follow Opta’s definition.'}</p>
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <Link className={link} href={es ? '/es/pases' : '/passing'}>
          {es ? 'Pases y progresión del balón' : 'Passing & ball progression'} →
        </Link>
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
