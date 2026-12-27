import type { Metadata } from 'next';
import { compareStars, readStarSelection, starQuery } from '../lib/youngStars';
import Comparison from './Comparison';
import StarHeader from './StarHeader';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const selection = readStarSelection(await searchParams);
  const { rows, summary } = compareStars(selection);
  const title = selection.player === 'all'
    ? 'Lamine Yamal vs Mbappé, Neymar and Vinícius Jr | Young Stars'
    : selection.player === 'legends' ? 'Lamine Yamal vs Messi, Ronaldo, Pelé & Maradona | ' + (selection.caps === 1 ? 'Debut' : 'First ' + selection.caps + ' caps')
    : rows.map(row => row.name).join(' vs ') + ' | Young Stars';
  const description = 'Senior international goals and age by appearance. ' + summary + '.';
  const query = starQuery(selection);
  const url = '/young-stars?' + query;
  const images = [{
    url: '/young-stars/preview?' + query, width: 1200, height: 630, type: 'image/png', alt: description,
  }];
  return {
    title, description, alternates: { canonical: '/young-stars' },
    openGraph: { type: 'website', siteName: 'Yamalverse', title, description, url, images },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

export default async function Page({ searchParams }: Props) {
  const initial = readStarSelection(await searchParams);
  return (
    <main className="mx-auto max-w-5xl px-4 pt-7 pb-16 font-[family-name:var(--font-geist-sans)] text-white sm:px-6 sm:pt-10">
      <StarHeader scope="international">
        Compare Lamine Yamal’s first 20 caps with today’s stars or with Messi, Ronaldo, Pelé and Maradona.
      </StarHeader>
      <Comparison key={starQuery(initial).toString()} initial={initial} />

      <section className="mt-9 grid gap-6 text-sm leading-6 text-slate-300 md:grid-cols-2 md:gap-12">
        <div>
          <h2 className="mb-2 text-xl font-semibold tracking-tight text-white">What counts?</h2>
          <p>
            A cap is one senior national team appearance, whether as a starter or substitute. Friendlies and
            competitive games count. Club, youth and Olympic matches do not. Goals include extra time but
            exclude penalty shootouts.
          </p>
          <p className="mt-3">
            We exclude Argentina’s <a className="underline" href="https://old.ole.clarin.com/maradona/maradona-goles-seleccion_0_0-a6do0XA.html">1979 exhibition against a FIFA World XI</a>.
            Maradona’s 20th game against a national side was against the USSR in December 1980.
          </p>
          <p className="mt-3">
            Age is measured in years and days on the date of the selected cap. The players reached it at
            different ages and played different minutes. These are goal totals, not scoring rates.
          </p>
        </div>
        <div>
          <h2 className="mb-2 text-xl font-semibold tracking-tight text-white">Match logs and birth dates</h2>
          <ul className="divide-y divide-white/10 [&_a]:text-[#bcdcff] [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-white [&_li]:py-2">
            <li>Lamine Yamal · <a href="https://rfef.es/es/selecciones/jugadores/lamine-yamal-absoluta">RFEF</a></li>
            <li>Lionel Messi · <a href="https://www.rsssf.org/miscellaneous/messi-intlg.html">RSSSF</a></li>
            <li>Cristiano Ronaldo · <a href="https://www.rsssf.org/miscellaneous/cronaldo-intlg.html">RSSSF</a></li>
            <li>Pelé · <a href="https://www.rsssf.org/miscellaneous/pele-intlg.html">RSSSF</a> ·{' '}
              <a href="https://worldfootballhalloffame.com/legends/pele/">World Football Hall of Fame</a></li>
            <li>Diego Maradona · <a href="https://www.rsssf.org/miscellaneous/maradona-intl.html">RSSSF</a> ·{' '}
              <a href="https://www.11v11.com/matches/argentina-v-ussr-04-december-1980-236302/">11v11</a></li>
            <li>Kylian Mbappé · <a href="https://rsssf.org/miscellaneous/fran-mbappe-intlg.html">RSSSF</a> ·{' '}
              <a href="https://www.fff.fr/equipe-nationale/joueur/8566-mbappe-kylian/fiche.html">FFF</a></li>
            <li>Neymar · <a href="https://www.rsssf.org/miscellaneous/neymar-intlg.html">RSSSF</a> ·{' '}
              <a href="https://www.cbf.com.br/futebol-brasileiro/atletas/campeonato-brasileiro/serie-a/2026/292791">CBF</a></li>
            <li>Vinícius Jr · <a href="https://fbref.com/en/players/7111d552/matchlogs/nat_tm/Vinicius-Junior-Match-Logs">FBref</a> ·{' '}
              <a href="https://www.realmadrid.com/en-US/football/first-team/players/vinicius-paixao-de-oliveira-junior/">Real Madrid</a></li>
          </ul>
        </div>
      </section>
    </main>
  );
}
