import Link from 'next/link';
import { spanishMetadata } from '../metadata';
import MatchCoverage from '../../methodology/MatchCoverage';

export const revalidate = 300;
export const metadata = spanishMetadata(
  '/methodology',
  'Estadísticas de Lamine Yamal: fuentes y cobertura',
  'Consulta cuántos partidos de Lamine Yamal tienen datos de goles, regates, pases y valoraciones, cómo se cuentan las asistencias y de dónde salen las cifras.',
);

const notes = [
  ['Partidos y resultados', 'Incluimos los partidos oficiales del primer equipo del Barcelona y los de la selección absoluta de España, incluidos los amistosos internacionales. Entrar desde el banquillo cuenta como un partido. Mostramos primero el marcador del equipo de Yamal. Una tanda de penaltis puede decidir el ganador sin cambiar el resultado del partido.', '/es/partidos', 'Ver partidos'],
  ['Goles y asistencias', 'G+A suma los goles y las asistencias. La media por partido divide el total entre las apariciones. Para calcular la media por 90 minutos, dividimos el total entre los minutos jugados y lo multiplicamos por 90.', '/es/temporadas', 'Comparar temporadas'],
  ['Valoraciones y datos avanzados', 'Las valoraciones proceden de Sofascore, también cuando las cita una crónica. La media solo incluye partidos con nota. En cada ficha enlazamos las fuentes disponibles.', '/es/partidos', 'Ver fichas de partidos'],
  ['Pases clave y ocasiones creadas', 'Seguimos la definición de Opta: un pase clave precede a un remate sin gol y una asistencia precede a un gol. Juntos suman las ocasiones creadas. Contrastamos las jugadas de ESPN y LaLiga con los totales de FotMob. Si no coinciden, mostramos los remates confirmados por compañero, pero excluimos el partido de los totales y medias de pases clave.', '/es/creacion-de-ocasiones', 'Ver ocasiones por compañero'],
  ['Recuperaciones y bloqueos', 'FotMob registra los balones sueltos que recupera Yamal. No sumamos entradas e intercepciones para estimar las recuperaciones. FBref cuenta tanto los tiros como los pases bloqueados. Si solo conocemos los tiros bloqueados, mostramos un guion en lugar del total.', '/es/defensa', 'Comparar estadísticas defensivas'],
  ['Grandes partidos', 'Incluimos las eliminatorias y los partidos contra rivales que cumplen el criterio de clasificación elegido. Si un partido cumple los dos requisitos, solo cuenta una vez. Las fichas indican la clasificación de la UEFA o la FIFA utilizada.', '/es/grandes-partidos', 'Ver grandes partidos'],
  ['Títulos', 'Contamos los títulos colectivos, no los premios individuales. Para el club usamos el año en que termina la temporada y para la selección el año natural.', '/es/palmares', 'Títulos y fuentes'],
] as const;

export default function Metodologia() {
  return (
    <main lang="es" className="mx-auto max-w-3xl px-4 py-10 text-slate-200">
      <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Cómo contamos las estadísticas de Yamal</h1>
      <p className="mt-3 leading-relaxed">Yamalverse es un archivo independiente creado por aficionados. Añadimos los partidos después de revisar los datos, no en directo.</p>
      <MatchCoverage locale="es" />
      <section className="mb-2">
        <h2 className="text-lg font-semibold text-white">¿Qué significa un guion?</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300 sm:text-base">
          Un cero confirmado cuenta para la cobertura. Un guion indica que el dato no está disponible o sigue en revisión.
          Algunos informes antiguos redondeaban los goles esperados a un decimal. Si no sabemos si un cero se debe al redondeo o a la falta de datos, lo excluimos.
          Un partido con algún dato avanzado no tiene por qué incluir los seis.
        </p>
        <p className="mt-2 text-sm leading-6 text-slate-300 sm:text-base">
          Contrastamos los pases y los toques con informes individuales como los de <a className="text-indigo-200 underline" href="https://statsroom.com/player/lamine-yamal-37656179/950023189">Stats Room</a>.
          En cada partido puedes ver las fuentes disponibles y avisarnos de un error.
        </p>
      </section>
      <div className="divide-y divide-white/15">
        <section id="assists" className="scroll-mt-16 py-5">
          <h2 className="text-lg font-semibold text-white">¿Qué cuenta como asistencia?</h2>
          <p className="my-2 text-sm leading-6 text-slate-300 sm:text-base">
            Seguimos la <a className="text-indigo-200 underline" href="https://www.statsperform.com/opta-event-definitions/">definición de asistencia de Opta</a> para todos los jugadores.
            Cuenta el último toque de un compañero que prepara el gol. Si el balón se desvía en un defensa, solo cuenta si ya iba dirigido al goleador.
          </p>
          <p className="text-sm leading-6 text-slate-300 sm:text-base">
            No cuentan las faltas o penaltis provocados, los rechaces de un tiro, los autogoles forzados ni el pase previo a la asistencia.
            Los goles directos de falta, córner o penalti no tienen asistencia. Un penalti jugado en corto sí puede tenerla.
            Usamos el criterio de Opta, pero los datos no siempre proceden de Opta.
          </p>
        </section>
        {notes.map(([heading, body, href, label]) => (
          <section className="py-5" key={heading}>
            <h2 className="text-lg font-semibold text-white">{heading}</h2>
            <p className="my-2 text-sm leading-6 text-slate-300 sm:text-base">{body}</p>
            <Link href={href} className="text-sm font-medium text-indigo-200 hover:underline">{label} →</Link>
          </section>
        ))}
        <section className="pt-5">
          <h2 className="text-lg font-semibold text-white">¿Has visto un error?</h2>
          <p className="mt-2 text-sm leading-6">Envíanos la fecha, el rival, el dato y un enlace a la fuente. Antes de corregirlo, revisamos el partido y el informe.</p>
          <Link href="/feedback?type=correction" className="mt-3 inline-block text-indigo-200 hover:underline">Notificar un error (en inglés) →</Link>
        </section>
      </div>
    </main>
  );
}
