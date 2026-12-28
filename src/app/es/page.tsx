import HomeFeatures from '../components/HomeFeatures';
import FeaturedComparison from '../components/FeaturedComparison';
import MatchdayHeader from '../components/MatchdayHeader';
import { getMatchday } from '../lib/queries/getMatchday';
import Link from 'next/link';
import { MatchRow } from '../components/RecentFormSection';
import TeamCrest from '../components/TeamCrest';
import { getTeamTitleCount } from '../honours/honoursData';
import { teamEs } from '../lib/locale';
import { getMatchLog } from '../lib/queries/getMatchLog';
import { buildSnapshots } from '../lib/seasonSnapshot';
import { summarizeTeamMatches } from '../lib/teamStats';
import { spanishMetadata } from './metadata';

export const revalidate = 300;

export const metadata = spanishMetadata('/', 'Estadísticas de Lamine Yamal: goles, asistencias y partidos',
  'Consulta los goles y las asistencias de Lamine Yamal con el Barcelona y España, sus últimos partidos, su palmarés y sus cifras por temporada.');

const link = 'inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-indigo-200 transition-colors hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-indigo-300';

function Numbers({ stats }: { stats: ReturnType<typeof summarizeTeamMatches> }) {
  const items = [
    ['Partidos', stats.appearances], ['Goles', stats.goals], ['Asistencias', stats.assists],
    ['G+A', stats.contributions], ['G+A/90', stats.per90?.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })],
  ];
  return (
    <dl className="grid grid-cols-5 divide-x divide-white/10 border-y border-white/10 py-4 text-center">
      {items.map(([label, value]) => (
        <div key={label} className="flex flex-col-reverse items-center gap-1">
          <dt className="text-[10px] text-slate-300 min-[370px]:text-xs sm:text-sm">{label}</dt>
          <dd className="text-xl font-semibold tabular-nums text-white sm:text-3xl">{value ?? '–'}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function HomeEs() {
  const [rows, matchday] = await Promise.all([getMatchLog(), getMatchday()]);
  const latest = rows?.at(-1);
  if (!rows || !latest) throw new Error('No se ha podido cargar el historial de partidos');
  const season = buildSnapshots(rows).find(period => period.axis === 'season');
  const comparison = season?.teams.all.comparison;
  const totals = summarizeTeamMatches(rows);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-7 text-white sm:px-6 sm:pt-11">
      <MatchdayHeader data={matchday} matches={rows} lang="es" />
      <FeaturedComparison matches={rows} lang="es" />

      <div className="mt-3 grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
        <div className="min-w-0">
          <section aria-labelledby="carrera">
            <h2 id="carrera" className="mb-3 text-xl font-semibold tracking-tight">Estadísticas de su carrera</h2>
            <Numbers stats={totals} />
            <ul className="divide-y divide-white/10">
              {['Barcelona', 'Spain'].map(team => {
                const stats = summarizeTeamMatches(rows.filter(row => row.team === team));
                return (
                  <li key={team} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <div className="flex items-center gap-2">
                      <TeamCrest team={team} size={24} />
                      <div>
                        <Link className="font-semibold hover:underline" href={'/es/partidos?team=' + (team === 'Spain' ? 'international' : 'club')}>
                          {teamEs(team)}
                        </Link>
                        <p className="mt-0.5 text-xs text-slate-300">{stats.appearances} partidos · {getTeamTitleCount(team)} títulos</p>
                      </div>
                    </div>
                    <div className="text-end text-xs leading-5 text-slate-300 tabular-nums sm:text-sm">
                      <p><strong className="text-white">{stats.goals ?? '–'}</strong> goles</p>
                      <p><strong className="text-white">{stats.assists ?? '–'}</strong> asistencias</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
          {season && (
            <section aria-labelledby="temporada" className="mt-7">
              <h2 id="temporada" className="text-xl font-semibold tracking-tight">Temporada {season.label}</h2>
              <p className="mb-3 mt-1 text-sm text-slate-300">Barcelona y España · Todas las competiciones</p>
              <Numbers stats={season.teams.all.totals} />
              {comparison && (
                <p className="mt-3 text-sm leading-relaxed text-slate-200">
                  En sus primeros {comparison.count} partidos: <strong>{comparison.currentGA} goles y asistencias</strong> frente a {comparison.previousGA} en {comparison.previousLabel}.
                </p>
              )}
              <p className="mt-2 text-xs text-slate-300">G+A: goles y asistencias. G+A/90: media por 90 minutos.</p>
              <Link className={link} href="/es/temporadas">Ver las cifras por equipo y temporada →</Link>
            </section>
          )}
        </div>
        <section aria-labelledby="ultimos" className="min-w-0">
          <div className="flex items-center justify-between gap-3">
            <h2 id="ultimos" className="text-xl font-semibold tracking-tight">Partidos anteriores</h2>
            <Link href="/es/partidos" className={link}>Ver todos →</Link>
          </div>
          <ul className="mt-1 divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10 bg-slate-950/50">
            {rows.slice(-5, -1).reverse().map(match => <MatchRow key={match.id} match={match} locale="es" />)}
          </ul>
        </section>
      </div>
      <div className="mt-8">
        <HomeFeatures matches={rows} lang="es">
          <Link prefetch={false} href="/es/temporadas">Temporadas</Link>
          <Link prefetch={false} href="/es/rivales">Rivales</Link>
          <Link prefetch={false} href="/es/competiciones">Competiciones</Link>
          <Link prefetch={false} href="/es/palmares">Palmarés</Link>
          <Link prefetch={false} href="/es/calendario">Calendario</Link>
          <Link prefetch={false} href="/es/tarjetas">Tarjetas de estadísticas</Link>
          <Link prefetch={false} href="/es/grandes-partidos">Grandes partidos</Link>
          <Link prefetch={false} href="/es/top-right-lamine">Lamine arriba a la derecha</Link>
          <Link prefetch={false} href="/es/creacion-de-juego">Creación de juego</Link>
          <Link prefetch={false} href="/es/creacion-de-ocasiones">Ocasiones por compañero</Link>
          <Link prefetch={false} href="/es/pases">Pases</Link>
          <Link prefetch={false} href="/es/velocidad">Velocidad y distancia</Link>
          <Link prefetch={false} href="/es/mapas-de-campo">Mapas de campo</Link>
          <Link prefetch={false} href="/es/movimiento">Sin balón</Link>
          <Link prefetch={false} href="/es/en-el-campo">Dentro y fuera del campo</Link>
          <Link prefetch={false} href="/es/disponibilidad">Disponibilidad</Link>
          <Link prefetch={false} href="/es/estadisticas">Explorar estadísticas</Link>
          <Link prefetch={false} href="/es/grandes-partidos/decisivo">Momentos decisivos</Link>
          <Link prefetch={false} href="/es/quimica">Química</Link>
          <Link prefetch={false} href="/es/companeros">Compañeros</Link>
          <Link prefetch={false} href="/es/amenaza-ofensiva">Amenaza ofensiva</Link>
          <Link prefetch={false} href="/es/remates/mapa">Mapa de remates</Link>
          <Link prefetch={false} href="/es/remates/porteros">Duelos con porteros</Link>
          <Link prefetch={false} href="/es/quimica/combinaciones-de-gol">Combinaciones de gol</Link>
          <Link prefetch={false} href="/es/remates/evolucion">Evolución del remate</Link>
          <Link prefetch={false} href="/es/pases/romper-lineas">Pases que rompen líneas</Link>
          <Link prefetch={false} href="/es/definicion">Definición</Link>
          <Link prefetch={false} href="/es/defensa">Defensa</Link>
          <Link prefetch={false} href="/es/regates">Regates</Link>
          <Link prefetch={false} href="/es/cobertura">Cobertura de datos</Link>
          <Link prefetch={false} href="/es/remates">Remates</Link>
          <Link prefetch={false} href="/es/remates/xg-xa">xG y xA</Link>
          <Link prefetch={false} href="/es/faltas-recibidas">Faltas recibidas</Link>
          <Link prefetch={false} href="/es/yamal-vs-messi">Yamal vs. Messi</Link>
          <Link prefetch={false} href="/es/yamal-vs-ronaldo">Yamal vs. Ronaldo</Link>
          <Link prefetch={false} href="/es/yamal-vs-messi-vs-ronaldo">Yamal vs. Messi vs. Ronaldo</Link>
        </HomeFeatures>
      </div>
    </main>
  );
}
