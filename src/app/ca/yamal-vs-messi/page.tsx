import RacePage, { type RacePageProps } from '../../comparison/RacePage';
import { raceMetadata } from '../../comparison/raceMetadata';

const title = 'Lamine Yamal vs Messi: a la mateixa edat o amb els mateixos partits';
const description = 'Compara els gols, les assistències i els minuts de Lamine Yamal i Lionel Messi a la mateixa edat o després del mateix nombre de partits amb els clubs i les seleccions.';

export function generateMetadata({ searchParams }: RacePageProps) {
  return raceMetadata({ locale: 'ca', rival: 'messi', title, description }, searchParams);
}

export default function Page({ searchParams }: RacePageProps) {
  return <RacePage rival="messi" searchParams={searchParams} locale="ca" />;
}
