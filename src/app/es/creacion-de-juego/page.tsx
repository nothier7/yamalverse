import Playmaking from '../../playmaking/Playmaking';
import { playMetadata, type PlayProps } from '../../playmaking/data';

export function generateMetadata(props: PlayProps) {
  return playMetadata(props, 'es');
}

export default function Page(props: PlayProps) {
  return <Playmaking {...props} locale="es" />;
}
