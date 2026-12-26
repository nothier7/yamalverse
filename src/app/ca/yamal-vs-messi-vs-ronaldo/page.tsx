import RacePage, { type RacePageProps } from '../../comparison/RacePage';
import { raceMetadata } from '../../comparison/raceMetadata';

const title = 'Yamal vs Messi vs Ronaldo: a la mateixa edat o amb els mateixos partits';
const description = 'Compara els gols, les assistències i els minuts de Lamine Yamal, Lionel Messi i Cristiano Ronaldo a la mateixa edat o després del mateix nombre de partits amb els clubs i les seleccions.';

export function generateMetadata({ searchParams }: RacePageProps) {
  return raceMetadata({ locale: 'ca', rival: 'both', title, description }, searchParams);
}

export default function Page({ searchParams }: RacePageProps) {
  return <RacePage rival="both" searchParams={searchParams} locale="ca" />;
}
