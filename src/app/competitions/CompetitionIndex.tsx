import Link from 'next/link';
import TeamCrest from '../components/TeamCrest';
import { COMPETITIONS } from '../lib/competitionRecords';
import { competitionEs, localeAlternates, teamEs, type Locale } from '../lib/locale';
import { competitionLabel } from '../lib/progression';
import { getRecordArchive } from '../lib/queries/getRecords';
import { summarizeCompetitions, teamMatchesHref } from '../lib/teamStats';

export default async function CompetitionIndex({ locale }: { locale: Locale }) {
  const es = locale === 'es';
  const archive = await getRecordArchive();
  const columns = es ? ['Competición', 'PJ', 'G', 'A', 'G+A'] : ['Competition', 'Apps', 'Goals', 'Assists', 'G+A'];
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-9 text-white sm:px-6">
      <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">{es ? 'Lamine Yamal por competición' : 'Lamine Yamal by competition'}</h1>
      <p className="mt-2 text-sm text-slate-300">{es ? 'Elige una competición para ver sus partidos o compara sus resultados en una misma ronda de distintos torneos.' : 'Choose a competition to explore his match record, or follow a round across tournaments.'}</p>
      <nav aria-label={es ? 'Comparar competiciones' : 'Across competitions'} className="mt-4 flex flex-wrap gap-x-6 text-sm font-medium text-indigo-200">
        <Link href={es ? '/es/finales' : '/finals'} className="py-2 hover:underline">{es ? 'Finales' : 'Finals'} →</Link>
        <Link href={es ? '/es/eliminatorias' : '/knockouts'} className="py-2 hover:underline">{es ? 'Eliminatorias' : 'Knockouts'} →</Link>
        <Link href={es ? '/es/grandes-partidos' : '/big-games'} className="py-2 hover:underline">{es ? 'Grandes partidos' : 'Big Games'} →</Link>
      </nav>
      {es && <p className="mt-2 text-xs text-slate-300">PJ: partidos jugados · G: goles · A: asistencias · G+A: goles y asistencias</p>}
      {(['Club', 'International'] as const).map(type => {
        const team = type === 'Club' ? 'Barcelona' : 'Spain';
        const rows = summarizeCompetitions(archive.filter(row => row.type === type));
        return (
          <section key={type} className="mt-7">
            <h2 className="mb-3 flex items-center gap-3 text-xl font-semibold"><TeamCrest team={team} size={30} />{es ? teamEs(team) : team}</h2>
            <table className="w-full text-right text-sm tabular-nums">
              <caption className="sr-only">{es ? `Partidos, goles y asistencias con ${type === 'Club' ? 'el Barcelona' : 'España'}` : `${team} appearances, goals and assists`}</caption>
              <thead className="text-xs text-slate-300"><tr>
                {columns.map(label =>
                  <th key={label} scope="col" className="px-1 py-2 font-medium first:text-left">{label}</th>)}
              </tr></thead>
              <tbody className="divide-y divide-white/10 border-y border-white/15">
                {rows.map(row => {
                  const profile = COMPETITIONS.find(item => item.key === row.competition && item.type === type);
                  const path = profile ? '/' + profile.slug : teamMatchesHref(type, null, row.competition ?? undefined);
                  const href = localeAlternates(path, locale).canonical;
                  const label = es ? row.competition ? competitionEs(row.competition) : 'Sin especificar'
                    : profile?.name ?? competitionLabel(row.competition ?? 'Unspecified');
                  return (
                    <tr key={row.competition} className="relative hover:bg-white/5">
                      <th scope="row" className="px-1 py-4 text-left font-medium">
                        <Link href={href} className="text-indigo-200 after:absolute after:inset-0 hover:underline">
                          {label} ↗
                        </Link>
                      </th>
                      {[row.appearances, row.goals, row.assists, row.contributions].map((value, index) =>
                        <td className="px-1 last:font-semibold" key={index}>{value ?? '–'}</td>)}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        );
      })}
      <p className="mt-6 text-sm text-slate-300">
        {es ? 'Las fases de clasificación y los amistosos se abren en el registro de partidos.' : 'G+A is goals plus assists. Qualifiers and friendlies open in the match log.'}{' '}
        <Link href={es ? '/es/metodologia' : '/methodology'} className="text-indigo-200 hover:underline">{es ? 'Fuentes y cobertura' : 'Sources & coverage'} →</Link>
      </p>
    </main>
  );
}
