import Details, { detailMetadata, type GameProps } from '../../../localizedGames/Details';

export function generateMetadata(props: GameProps) {
  return detailMetadata('pt', props);
}

export default function Page({ params }: GameProps) {
  return <Details lang="pt" params={params} />;
}
