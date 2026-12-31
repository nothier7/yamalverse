import Link from 'next/link';
import TeamCrest from '../../components/TeamCrest';
import { teamEs } from '../../lib/locale';
import { getRecordArchive } from '../../lib/queries/getRecords';
import { buildSeasonArchive } from '../../lib/seasonArchive';
import { textLink } from '../../seasons/SeasonTable';
import SeasonIndex from '../../seasons/SeasonIndex';
import ArchiveRace from '../../seasons/ArchiveRace';
import { spanishMetadata } from '../metadata';

export const revalidate = 300;
export const metadata = spanishMetadata('/seasons', 'Lamine Yamal por temporada: Barcelona y España',
  'Compara los goles, asistencias, minutos y partidos de Lamine Yamal por temporada con el FC Barcelona y por año con la selección española.');

export default async function Temporadas() {
  const archive = buildSeasonArchive(await getRecordArchive());
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-7 sm:px-6 sm:pt-11">
      <header className="mb-7">
        <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">Lamine Yamal por temporada</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Con el Barcelona se cuentan los partidos oficiales de cada temporada. Con España se incluyen los amistosos de la selección absoluta y se agrupan los partidos por año natural.
        </p>
      </header>
      {(['Club', 'International'] as const).map(scope => {
        const periods = archive.filter(period => period.scope === scope);
        if (!periods.length) return null;
        const { team } = periods[0];
        return (
          <section key={scope} className="mb-8">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4">
              <h2 className="flex items-center gap-2.5 text-lg font-semibold tracking-tight sm:text-xl">
                <TeamCrest team={team} size={28} /> {teamEs(team)}
              </h2>
              <ArchiveRace periods={periods} locale="es" />
            </div>
            <SeasonIndex locale="es" heading={scope === 'Club' ? 'Temporada' : 'Año natural'}
              rows={periods.map(({ label, slug, totals }) => ({ label, totals, href: `/es/temporadas/${slug}` }))} />
          </section>
        );
      })}
      <footer className="flex flex-wrap justify-between gap-3 border-t border-white/15 pt-4 text-sm text-slate-300">
        <p>PJ: partidos jugados. G+A: goles y asistencias según el criterio de Opta. Un guion indica que faltan datos.</p>
        <Link className={textLink} href="/es/partidos">Todos los partidos →</Link>
      </footer>
    </main>
  );
}
