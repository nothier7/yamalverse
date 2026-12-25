import Link from 'next/link';
import MatchArchive from '../../matches/MatchArchive';
import { readView, type MatchIndexProps } from '../../matches/readView';
import { spanishMetadata } from '../metadata';

export async function generateMetadata({ searchParams }: MatchIndexProps) {
  const view = await readView(searchParams, 'es');
  const path = view?.canonical ?? '/matches';
  const title = view && path !== '/matches' ? `Partidos de Lamine Yamal · Página ${view.archive.page}` : 'Partidos de Lamine Yamal: goles, asistencias y notas';
  return spanishMetadata(path, title, 'Consulta todos los partidos de Lamine Yamal con el Barcelona y España. Filtra por rival, competición y temporada para ver resultados, minutos y valoraciones.');
}

export default async function Partidos({ searchParams }: MatchIndexProps) {
  const view = await readView(searchParams, 'es');
  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-16 pt-7 sm:px-6 sm:pt-11">
      <header className="mb-5 sm:mb-7">
        <h1 className="text-balance text-3xl font-semibold tracking-tight text-white sm:text-4xl">Partidos de Lamine Yamal</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">Sus partidos con el Barcelona y España, del más reciente al más antiguo.</p>
        <nav aria-label="Más estadísticas" className="mt-2 flex flex-wrap gap-x-5 text-sm font-medium text-indigo-200">
          <Link href="/es/temporadas" className="py-2 hover:underline">Por temporada →</Link>
          <Link href="/es/rivales" className="py-2 hover:underline">Por rival →</Link>
          <Link href="/es/metodologia#coverage" className="py-2 hover:underline">Cobertura de datos →</Link>
        </nav>
      </header>
      {view === null ? (
        <p role="alert" className="rounded-xl border border-white/10 bg-slate-950/55 p-5 text-sm text-slate-300">
          No se ha podido cargar el historial. Vuelve a cargar la página.
        </p>
      ) : <MatchArchive view={view} locale="es" />}
    </main>
  );
}
