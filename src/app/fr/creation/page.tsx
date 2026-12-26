import Playmaking from '../../playmaking/Playmaking';
import { playMetadata, type PlayProps } from '../../playmaking/data';

export function generateMetadata(props: PlayProps) {
  return playMetadata(props, 'fr');
}

export default function Page(props: PlayProps) {
  return <Playmaking {...props} locale="fr" />;
}
