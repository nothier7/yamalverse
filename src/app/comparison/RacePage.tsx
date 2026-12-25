import Link from 'next/link';
import { getMatchLog } from '../lib/queries/getMatchLog';
import { messiArchive } from '../lib/messiArchive';
import { ronaldoArchive } from '../lib/ronaldoArchive';
import { rivals } from '../lib/careerRaceLabels';
import { readSelection, type Game, type Matchup } from '../lib/careerRace';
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

export default async function RacePage({searchParams,locale,rival}: RacePageProps & {locale: Locale; rival: Matchup}) {
  const matchup = rival === 'both'
    ? { rival, archive: { messi: messiArchive, ronaldo: ronaldoArchive } } as const
    : { rival, archive: rival === 'ronaldo' ? ronaldoArchive : messiArchive };
  const title = rival === 'both' ? 'Lionel Messi vs Cristiano Ronaldo' : rivals[rival].first + ' ' + rivals[rival].name;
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
      <Comparison locale={locale} yamal={games} {...matchup} initial={readSelection(params)} key={rival+':'+params.toString()}/> :
      <div><h1 className="text-3xl font-semibold">Lamine Yamal vs {title}</h1>
        <p role="alert" className="my-4">{es ? 'No se han podido cargar los partidos. Vuelve a intentarlo en unos minutos.' : 'The match archive is unavailable. Please try again shortly.'}</p></div>}
    <Methodology locale={locale} rival={rival} />
  </main>;
}

function Methodology({ locale, rival }: { locale: Locale; rival: Matchup }) {
  const es = locale === 'es';
  const messi = rival !== 'ronaldo';
  const ronaldo = rival !== 'messi';
  const clubs = ronaldo ? (es ? 'Barcelona, Sporting CP y Manchester United' : 'Barcelona, Sporting CP and Manchester United') : 'Barcelona';
  const countries = rival === 'both'
    ? (es ? 'España, Argentina y Portugal' : 'Spain, Argentina and Portugal')
    : (es ? 'España y ' : 'Spain and ') + (messi ? 'Argentina' : 'Portugal');
  return (
    <section className="mt-10 max-w-3xl space-y-3 text-sm leading-6 text-slate-300">
      <h2 className="text-xl font-semibold text-white">{es ? 'Cómo se comparan los jugadores' : 'How the comparison works'}</h2>
      {es ? <>
        <p>«Misma edad» cuenta los partidos hasta la fecha elegida, incluida esa fecha. Comparamos los años cumplidos y los días desde el último cumpleaños. El punto de referencia es el último partido de Yamal, no la fecha de hoy.</p>
        <p>«Mismos partidos» cuenta las primeras apariciones de cada jugador tras aplicar el filtro de equipo. El gráfico se limita al tramo con datos de todos los jugadores. Las cifras por 90 se calculan con los minutos jugados. Una raya indica que faltan datos.</p>
        <p>Incluimos los partidos oficiales del primer equipo de cada club ({clubs}) y los de las selecciones absolutas ({countries}), incluidos los amistosos internacionales. Salir desde el banquillo cuenta como un partido. Se excluyen los amistosos de club, las categorías inferiores, los Juegos Olímpicos y los filiales.</p>
        <p id="asistencias" className="scroll-mt-20">Seguimos la <Link className="underline" href="/methodology#assists">definición de asistencia de Opta (en inglés)</Link>. Cuenta el último toque de un compañero que prepara el gol. No cuentan los penaltis o faltas provocados, los rechaces de un tiro, los autogoles forzados ni el pase previo a la asistencia.</p>
      </> : <>
        <p>Same age includes games played on the selected date. We match completed years and days since each birthday. The reference point is Yamal’s last recorded game, not today.</p>
        <p>Same games takes each player’s first appearances after filtering by team. The chart stops at the last point covered by every archive. Per 90 uses actual minutes played. A dash means there isn’t enough data.</p>
        <p>We count competitive first-team games for {clubs} and senior appearances for {countries}, including international friendlies. Coming on as a substitute counts as one game. We exclude club friendlies, youth, Olympic and reserve matches.</p>
        <p>We use <Link className="underline" href="/methodology#assists">Opta’s Goal Assist definition</Link> for every player. Winning a penalty or free kick, a rebound from a shot, a forced own goal or the pass before an assist does not count.</p>
      </>}
      <h3 className="pt-2 font-semibold text-white">{es ? 'Fuentes y cobertura' : 'Sources and coverage'}</h3>
      <ul className="space-y-3 [&_a]:underline">
        <li>
          <a href={sources.yamal}>Lamine Yamal</a> ({es ? '13 de julio de 2007' : '13 July 2007'}) ·{' '}
          <Link href={es ? '/es/partidos' : '/matches'}>{es ? 'Registro de Yamalverse' : 'Yamalverse match log'}</Link>.{' '}
          {es ? 'Contrastamos los totales oficiales hasta el 2 de diciembre de 2026 con Opta Analyst: ' : 'We checked competitive totals through 2 December 2026 against Opta Analyst: '}
          <a href={sources.barcelona}>Barcelona</a> {es ? 'y' : 'and'} <a href={sources.spain}>{es ? 'España' : 'Spain'}</a>.
        </li>
        {messi && <li>
          <a href={sources.messi}>Lionel Messi</a> ({es ? '24 de junio de 1987' : '24 June 1987'}) ·{' '}
          {es ? 'Primeros ' : 'First '}{messiArchive.length} {es ? 'partidos del archivo de' : 'games from'} <a href={sources.archive}>Raul Coelho</a> (<a href={sources.license}>{es ? 'licencia' : 'license'}</a>).{' '}
          {es ? 'Fechas de Argentina contrastadas con' : 'Argentina dates checked against'} <a href={sources.rsssf}>RSSSF</a>.{' '}
          <a href={sources.assists}>{es ? 'Asistencias según el criterio de Opta' : 'Opta-definition assist list'}</a>.
        </li>}
        {ronaldo && <li>
          <a href={sources.ronaldo}>Cristiano Ronaldo</a> ({es ? '5 de febrero de 1985' : '5 February 1985'}) ·{' '}
          {es ? 'Primeros ' : 'First '}{ronaldoArchive.length} {es ? 'partidos hasta el 30 de diciembre de 2006 según' : 'games through 30 December 2006 from'} <a href={sources.history}>Messi vs Ronaldo</a>.{' '}
          {es ? 'Este archivo independiente aplica el' : 'This independent archive uses'} <a href={sources.criteria}>{es ? 'criterio de Opta' : 'Opta’s criteria'}</a>.{' '}
          {es ? 'Fechas y goles de Portugal contrastados con' : 'Portugal dates and goals checked against'} <a href={sources.portugal}>RSSSF</a>.
        </li>}
      </ul>
      <p>{es ? 'El redondeo de los minutos en las sustituciones puede variar.' : 'Sources may round substitution minutes differently.'}</p>
      <Link className="inline-block font-medium text-indigo-200 hover:underline" href={es ? '/es/temporadas' : '/progression'}>
        {es ? 'Ver las temporadas de Yamal →' : 'Explore Yamal’s progression →'}
      </Link>
    </section>
  );
}
