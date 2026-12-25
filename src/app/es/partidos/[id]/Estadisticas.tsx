import { advancedEvidence } from '../../../lib/advancedEvidence';
import { readMatchAdvancedStats, type MatchAdvancedStats } from '../../../lib/matchAdvancedStats';
import type { MatchDetail } from '../../../lib/queries/getMatchDetail';
import { ratingEvidence } from '../../../lib/ratingEvidence';
import { textLink } from '../../../seasons/SeasonTable';

const decimal = new Intl.NumberFormat('es', { maximumFractionDigits: 2 });
type Stat = [string, number | string | null];

function completed(success: number | null, attempts: number | null) {
  if (attempts === null && success === null) return null;
  return `${success ?? '–'} / ${attempts ?? '–'}`;
}

function Stats({ title, rows }: { title: string; rows: Stat[] }) {
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-white/10 bg-slate-950/50">
      <h2 className="border-b border-white/10 bg-white/[0.035] px-4 py-3 text-sm font-semibold">{title}</h2>
      <dl className="divide-y divide-white/10">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-3 px-4 py-2.5 text-sm">
            <dt className="text-slate-300">{label}</dt>
            <dd className="shrink-0 font-semibold tabular-nums">
              {value === null ? <><span aria-hidden="true">–</span><span className="sr-only">Sin datos</span></> :
                typeof value === 'number' ? decimal.format(value) : value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function advancedStats(stats: MatchAdvancedStats) {
  const rows: Stat[] = [
    ['Pases clave', stats.key_passes], ['Grandes ocasiones creadas', stats.big_chances_created],
    stats.duels_attempted === null ? ['Duelos ganados', stats.duels_won]
      : ['Duelos ganados / disputados', completed(stats.duels_won, stats.duels_attempted)],
    ['Faltas recibidas', stats.fouls_drawn], ['Penaltis provocados', stats.penalties_won],
    stats.crosses_attempted === null ? ['Centros acertados', stats.crosses_completed]
      : ['Centros acertados / intentados', completed(stats.crosses_completed, stats.crosses_attempted)],
  ];
  return rows.filter(([, value]) => value !== null);
}

export default function Estadisticas({ match }: { match: MatchDetail }) {
  const evidence = ratingEvidence(match);
  const advanced = readMatchAdvancedStats(match, match.advanced_stats_source_url);
  const report = advancedEvidence(match);
  return (
    <>
      <div className="mt-4 grid items-start gap-4 sm:grid-cols-2">
        {advanced.kind === 'recorded' && <Stats title="Estadísticas avanzadas" rows={advancedStats(advanced.stats)} />}
        <Stats title="Remates" rows={[
          ['Remates totales', match.shots_total], ['A puerta', match.shots_on_target],
          ['Goles esperados (xG)', match.xg], ['xG sin penaltis', match.npxg],
          ['Penaltis marcados', match.penalty_goals], ['Penaltis lanzados', match.penalty_attempts],
        ]} />
        <Stats title="Con balón" rows={[
          ['Toques', match.touches], ['Pases acertados / intentados', completed(match.passes_completed, match.passes_attempted)],
          ['Precisión de pase', match.pass_completion_pct === null ? null : decimal.format(match.pass_completion_pct) + ' %'],
          ['Asistencias esperadas (xA)', match.xa], ['Regates completados / intentados', completed(match.take_ons_successful, match.take_ons_attempted)],
          ['Pases progresivos', match.progressive_passes], ['Conducciones progresivas', match.progressive_carries],
        ]} />
        <Stats title="Defensa y disciplina" rows={[
          ['Entradas', match.tackles], ['Intercepciones', match.interceptions], ['Bloqueos', match.blocks],
          ['Tarjetas amarillas', match.yellow_cards], ['Tarjetas rojas', match.red_cards],
        ]} />
      </div>
      <div className="mt-5 space-y-2 text-sm text-slate-300">
        {match.xg === 0 && (match.shots_total ?? 0) > 0 && (
          <p>Se registraron remates pero el xG figura como 0. No se ha podido confirmar si se redondeó el valor o si faltaba el dato.</p>
        )}
        {evidence && <p>Fuente de la nota: <a href={evidence.href} target="_blank" rel="noreferrer" className={textLink}>{evidence.label.replace(' via ', ' vía ')} ↗</a></p>}
        {advanced.kind === 'recorded' && (
          <p>Estadísticas avanzadas: <a href={advanced.stats.advanced_stats_source_url} target="_blank" rel="noreferrer" className={textLink}>Sofascore ↗</a>
            {report?.quotedBy.map(({ name, url }, i) => (
              <span key={url}>{i === 0 ? ' · Crónica: ' : ' y '}<a href={url} target="_blank" rel="noreferrer" className={textLink}>{name} ↗</a></span>
            ))}
          </p>
        )}
      </div>
    </>
  );
}
