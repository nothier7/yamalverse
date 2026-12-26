import Details, { detailMetadata, type GameProps } from '../../../localizedGames/Details';

export function generateMetadata(props: GameProps) {
  return detailMetadata('ca', props);
}

export default function Page({ params }: GameProps) {
  return <Details lang="ca" params={params} />;
}
