import BigGamesPage, { type BigGamesPageProps } from '../../big-games/BigGamesPage';
import { bigGameMetadata } from '../../big-games/report';

export async function generateMetadata({ searchParams }: BigGamesPageProps) {
  return bigGameMetadata(await searchParams, 'pt',
    'Lamine Yamal em grandes jogos: gols, assistências e notas',
    'Compare os gols, as assistências e as notas de Lamine Yamal pelo Barcelona e pela Espanha no mata-mata e contra os adversários mais bem colocados nos rankings da UEFA e da FIFA.',
  );
}

export default function Page(props: BigGamesPageProps) {
  return <BigGamesPage {...props} locale="pt" />;
}
