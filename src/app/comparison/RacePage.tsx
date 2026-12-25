import Link from 'next/link';
import { getMatchLog } from '../lib/queries/getMatchLog';
import { messiArchive } from '../lib/messiArchive';
import { ronaldoArchive } from '../lib/ronaldoArchive';
import { rivals } from '../lib/careerRaceLabels';
import { readSelection, type Game, type Rival } from '../lib/careerRace';
import Comparison from './Comparison';
import type { Locale } from '../lib/locale';

const sources = {
  ronaldo:'https://www.fpf.pt/Portals/0/Documentos/Noticias/Sele%C3%A7%C3%B5es/Sele%C3%A7%C3%A3o%20A/Mundial%202014/Media%20Guide/MediaGuide%20v1306.pdf#page=16',
  history:'https://www.messivsronaldo.app/match-histories/ronaldo-match-history/',
  criteria:'https://www.messivsronaldo.app/assist-faqs/',
  portugal:'https://www.rsssf.org/miscellaneous/cronaldo-intlg.html',
  archive: 'https://github.com/raulpcoelho/messi-stats/blob/745b0c919c4c9ebbfab1a7b4a0cb05de23c5be82/src/database/seeds/1732340454118-Matches.ts',
  license: '/licenses/messi-stats.txt',
  rsssf: 'https://www.rsssf.org/miscellaneous/messi-intlg.html',
  assists: 'https://www.messivsronaldo.app/messi-all-assists/',
  barcelona: 'https://theanalyst.com/players/1403/lamine-yamal/career',
  spain: 'https://theanalyst.com/players/1403/lamine-yamal/national/career',
  yamal: 'https://www.fcbarcelona.com/en/football/first-team/players/129404',
  messi: 'https://players.fcbarcelona.com/en/player/548-messi-lionel-andres-messi-cuccitini',
};

export type RacePageProps = {
  searchParams: Promise<Record<string,string | string[] | undefined>>;
};

export default async function RacePage({searchParams,locale,rival}: RacePageProps & {locale: Locale; rival: Rival}) {
  const cr7=rival==='ronaldo';
  const archive=cr7?ronaldoArchive:messiArchive;
  const {first,name}=rivals[rival];
  const es = locale === 'es';
  const [rows,query]=await Promise.all([getMatchLog(),searchParams]);
  const params=new URLSearchParams();
  for(const [key,value] of Object.entries(query)) if(typeof value==='string') params.set(key,value);
  const games:Game[]=[];
  for(const {type,id,date,opponent,goals,assists,minutes} of rows??[]) {
    if(!type || !Number.isFinite(Date.parse(date))) break;
    games.push({type,id,date,opponent,goals,assists,minutes});
  }
  return <main lang={locale} className="mx-auto max-w-6xl px-4 pb-14 pt-7 text-white sm:px-6 sm:pt-10">
    {games.length && games.length===rows?.length ?
      <Comparison locale={locale} yamal={games} rival={rival} archive={archive} initial={readSelection(params)} key={rival+':'+params.toString()}/> :
      <div><h1 className="text-3xl font-semibold">Lamine Yamal vs {first} {name}</h1>
        <p role="alert" className="my-4">{es ? 'No se han podido cargar los partidos. Vuelve a intentarlo en unos minutos.' : 'The match archive is unavailable. Please try again shortly.'}</p></div>}
    <section className="mt-10 max-w-3xl space-y-3 text-sm leading-6 text-slate-300">
      {es ? <>
      <h2 className="text-xl font-semibold text-white">Cómo se comparan los jugadores</h2>
      <p>En «Misma edad» se cuentan todos los partidos hasta la edad seleccionada, incluida esa fecha. Se comparan los años cumplidos y los días transcurridos desde el último cumpleaños. El límite es la edad de Yamal en su último partido registrado, no su edad actual. En «Mismos partidos» se toma el mismo número de encuentros para cada jugador, desde su debut y tras aplicar el filtro de equipo.</p>
      <p>Se incluyen los partidos oficiales {cr7?'del Barça, el Sporting CP y el Manchester United':'del primer equipo del Barça'} y los encuentros con las selecciones absolutas de España y {cr7?'Portugal':'Argentina'}, incluidos los amistosos. Se excluyen los amistosos de club, las categorías inferiores, los Juegos Olímpicos y los filiales. Salir desde el banquillo cuenta como un partido. Las cifras por 90 minutos se calculan con el total de minutos jugados. Una raya indica que faltan datos.</p>
      <p>Los datos de Yamal proceden del <Link className="underline" href="/es/partidos">registro de partidos de Yamalverse</Link>. {cr7 ? <>Los primeros {archive.length} partidos de Ronaldo, hasta el 30 de diciembre de 2006, proceden de <a className="underline" href={sources.history}>Messi vs Ronaldo</a>. Contrastamos las fechas y los goles de Portugal con <a className="underline" href={sources.portugal}>RSSSF</a>.</> : <>Los primeros 362 partidos de Messi proceden del <a className="underline" href={sources.archive}>archivo de Raul Coelho</a> (<a className="underline" href={sources.license}>licencia</a>). Las fechas de los partidos de Argentina se contrastaron con <a className="underline" href={sources.rsssf}>RSSSF</a>.</>} El redondeo de los minutos en las sustituciones puede variar.</p>
      <p id="asistencias" className="scroll-mt-20">Para ambos jugadores se usa la <Link className="underline" href="/methodology#assists">definición de asistencia de gol de Opta (en inglés)</Link>. Se acredita el último toque de un compañero que prepara el gol. Si un rival desvía el balón, solo cuenta si ya iba dirigido al goleador. No se cuentan los rechaces de un tiro, los penaltis o las faltas provocadas, los autogoles forzados ni el pase previo a la asistencia.</p>
      <p>{cr7 ? <>El archivo independiente de Ronaldo <a className="underline" href={sources.criteria}>aplica el criterio de Opta</a>.</> : <>Las asistencias de Messi se contrastaron con el <a className="underline" href={sources.assists}>listado que aplica el criterio de Opta</a>.</>} Contrastamos los totales de Yamal en competición oficial con los registros de Opta Analyst para el <a className="underline" href={sources.barcelona}>Barcelona</a> y <a className="underline" href={sources.spain}>España</a> hasta el 2 de diciembre de 2026. La comparación también incluye los amistosos internacionales.</p>
      <p>Fechas de nacimiento: <a className="underline" href={sources.yamal}>Yamal, 13 de julio de 2007</a> y <a className="underline" href={sources[rival]}>{cr7?'Ronaldo, 5 de febrero de 1985':'Messi, 24 de junio de 1987'}</a>.</p>
      <Link className="inline-block font-medium text-indigo-200 hover:underline" href="/es/temporadas">Ver las temporadas de Yamal →</Link>
    </> : <>
      <h2 className="text-xl font-semibold text-white">How the comparison works</h2>
      <p>Same age counts every game up to and including the selected age, measured in full years and days since each player’s birthday. The latest cutoff is Yamal’s last recorded appearance, not today. Same games takes the first N appearances for each player after filtering by team.</p>
      <p>We count competitive first-team games for {cr7?'Barcelona, Sporting CP and Manchester United':'Barcelona'} and senior caps for Spain and {cr7?'Portugal':'Argentina'}, including international friendlies. Club friendlies, youth, Olympic and reserve matches are excluded. Substitute appearances count once. Per 90 uses total minutes. A dash means there isn’t enough data.</p>
      <p>Yamal’s numbers come from the <Link href="/matches" className="underline">Yamalverse match log</Link>. {cr7 ? <>Ronaldo’s first {archive.length} appearances through 30 December 2006 come from <a className="underline" href={sources.history}>Messi vs Ronaldo</a>. We checked dates and goals for Portugal against <a className="underline" href={sources.portugal}>RSSSF</a>.</> : <>Messi’s first 362 appearances come from <a className="underline" href={sources.archive}>Raul Coelho’s match archive</a> (<a className="underline" href={sources.license}>license</a>), with Argentina dates checked against <a className="underline" href={sources.rsssf}>RSSSF</a>.</>} Substitution minutes may be rounded differently.</p>
      <p>We use <Link className="underline" href="/methodology#assists">Opta’s Goal Assist definition</Link> for both players. {cr7 ? <>Ronaldo’s assists come from an independent archive that <a className="underline" href={sources.criteria}>applies Opta’s criteria</a>.</> : <>We checked Messi’s credits against the <a className="underline" href={sources.assists}>Opta-labeled assist list</a>.</>} We checked Yamal’s competitive totals against Opta Analyst’s <a className="underline" href={sources.barcelona}>Barcelona</a> and <a className="underline" href={sources.spain}>Spain</a> records through 2 December 2026. International friendlies count too.</p>
      <p>Birth dates: <a className="underline" href={sources.yamal}>Yamal, 13 July 2007</a> and <a className="underline" href={sources[rival]}>{cr7?'Ronaldo, 5 February 1985':'Messi, 24 June 1987'}</a>.</p>
      <Link className="inline-block font-medium text-indigo-200 hover:underline" href="/progression">Explore Yamal’s progression →</Link>
      </>}
    </section>
  </main>;
}
