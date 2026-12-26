import Details, { detailMetadata, type GameProps } from '../../../localizedGames/Details';

export function generateMetadata(props: GameProps) {
  return detailMetadata('fr', props);
}

export default function Page({ params }: GameProps) {
  return <Details lang="fr" params={params} />;
}
