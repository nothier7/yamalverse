import PitchMaps from './PitchMaps';
import { pitchMetadata, type PitchProps } from './data';

export function generateMetadata(props: PitchProps) {
  return pitchMetadata(props, 'en');
}

export default function Page(props: PitchProps) {
  return <PitchMaps {...props} locale="en" />;
}
