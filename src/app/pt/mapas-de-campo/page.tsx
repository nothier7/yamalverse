import PitchMaps from '../../pitch-maps/PitchMaps';
import { pitchMetadata, type PitchProps } from '../../pitch-maps/data';

export function generateMetadata(props: PitchProps) {
  return pitchMetadata(props, 'pt');
}

export default function Page(props: PitchProps) {
  return <PitchMaps {...props} locale="pt" />;
}
