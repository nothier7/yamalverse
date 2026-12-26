import RacePage, { type RacePageProps } from '../../comparison/RacePage';
import { raceMetadata } from '../../comparison/raceMetadata';

const title = 'Lamine Yamal vs Messi: mesma idade ou mesmo número de jogos';
const description = 'Compare os gols, as assistências e os minutos de Lamine Yamal e Lionel Messi na mesma idade ou após o mesmo número de jogos por clubes e seleções.';

export function generateMetadata({ searchParams }: RacePageProps) {
  return raceMetadata({ locale: 'pt', rival: 'messi', title, description }, searchParams);
}

export default function Page({ searchParams }: RacePageProps) {
  return <RacePage rival="messi" searchParams={searchParams} locale="pt" />;
}
