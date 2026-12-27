import Details, { detailMetadata, type GameProps } from '../../../localizedGames/Details';
import { matchParams } from '../../../lib/matchStatic';

export const revalidate = 300;
export const dynamic = 'force-static';

export function generateStaticParams() {
  return matchParams();
}

export function generateMetadata(props: GameProps) {
  return detailMetadata('ca', props);
}

export default function Page({ params }: GameProps) {
  return <Details lang="ca" params={params} />;
}
