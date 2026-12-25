import Link from 'next/link';
import RecordOverview from '../../../components/RecordOverview';
import { MatchRow } from '../../../components/RecentFormSection';
import TeamCrest from '../../../components/TeamCrest';
import { scoringLineEs } from '../../../lib/archiveEs';
import { recordSummary, stageLabel } from '../../../lib/competitionRecords';
import { competitionEs, dateEs, roundEs, spanishPath, teamEs } from '../../../lib/locale';
import { summarizeCompetitions, teamMatchesHref } from '../../../lib/teamStats';
import SeasonTable, { textLink } from '../../../seasons/SeasonTable';
import { getSeason, seasonParams, type SeasonProps } from '../../../seasons/readSeason';
import { spanishMetadata } from '../../metadata';

export const revalidate = 300;

export async function generateStaticParams() {
  return seasonParams();
}

export async function generateMetadata({ params }: SeasonProps) {
  const { season: { slug, team, label, totals } } = await getSeason((await params).slug);
  return spanishMetadata(`/seasons/${slug}`, `Lamine Yamal con ${team === 'Barcelona' ? 'el Barcelona' : 'España'} en ${label}: goles y asistencias`,
    `Lamine Yamal: ${scoringLineEs(totals)} con ${team === 'Barcelona' ? 'el Barcelona' : 'España'} en ${label}. Consulta sus minutos, notas y resultados por competición y partido.`);
}

export default async function Temporada({ params }: SeasonProps) {
  const { season, periods } = await getSeason((await params).slug);
  const { matches, team, label, scope, totals } = season;
  const chronological = matches.slice().reverse();
  const firsts = [
    { title: 'Primer partido', match: chronological[0] },
    { title: 'Primer gol', match: chronological.find(m => m.goals) },
    { title: 'Primera asistencia', match: chronological.find(m => m.assists) },
  ];
  const matchesHref = (competition?: string) => spanishPath(teamMatchesHref(scope, label, competition)) ?? '/es/partidos';

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-6 sm:px-6 sm:pt-9">
      <nav aria-label={`Periodos de ${teamEs(team)}`} className="mb-5 flex flex-wrap items-center gap-x-5 text-sm">
        <Link href="/es/temporadas" className={`py-2 sm:me-auto ${textLink}`}>← Todas las temporadas</Link>
        {periods.map(period => (
          <Link key={period.slug} href={`/es/temporadas/${period.slug}`} aria-current={period === season ? 'page' : undefined}
            className={`${textLink} border-b-2 border-transparent py-2 aria-[current=page]:border-teal-300 aria-[current=page]:text-white`}>
            {period.label}
          </Link>
        ))}
      </nav>
      <header>
        <div className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-200">
          <TeamCrest team={team} size={24} /> {teamEs(team)} · {scope === 'Club' ? 'Temporada' : 'Año natural'}
        </div>
        <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
          Lamine Yamal en <span className="text-teal-200">{label}</span>
        </h1>
        <p className="mt-2 text-lg text-slate-100">{scoringLineEs(totals)}.</p>
      </header>
      <RecordOverview locale="es" {...recordSummary(matches)} />
      <section>
        <h2 className="text-lg font-semibold">Por competición</h2>
        <SeasonTable locale="es" heading="Competición" rows={summarizeCompetitions(matches).map(({ competition, ...summary }) => ({
          label: competitionEs(competition), href: competition ? matchesHref(competition) : null, totals: summary,
        }))} />
        <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
          {firsts.map(({ title, match }) => match && (
            <div key={title}>
              <dt className="text-xs text-slate-300">{title}</dt>
              <dd>
                <Link href={`/es/partidos/${match.id}`} prefetch={false} className={`inline-block py-1 text-sm ${textLink}`}>
                  {dateEs(match.date, 'full')} · {teamEs(match.opponent)} →
                </Link>
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <section aria-labelledby="match-history" className="mt-7">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4">
          <h2 id="match-history" className="text-lg font-semibold">Historial de partidos</h2>
          <Link href={matchesHref()} className={`py-2 text-sm ${textLink}`}>Filtrar partidos →</Link>
        </div>
        <ol className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#0d1332]">
          {matches.map(match => <MatchRow key={match.id} match={match} archive locale="es"
            stage={match.round ? roundEs(stageLabel(match)) : undefined} />)}
        </ol>
      </section>
      <footer className="mt-6 flex flex-wrap justify-between gap-3 text-sm text-slate-300">
        <Link href="/es/temporadas" className={textLink}>← Todas las temporadas</Link>
        <p>G+A: goles y asistencias según el criterio de Opta. La nota media excluye los partidos sin valoración.</p>
      </footer>
    </main>
  );
}
