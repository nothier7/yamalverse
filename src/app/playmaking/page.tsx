import Playmaking from './Playmaking';
import { playMetadata, type PlayProps } from './data';

export function generateMetadata(props: PlayProps) {
  return playMetadata(props, 'en');
}

export default function Page(props: PlayProps) {
  return <Playmaking {...props} locale="en" />;
}
