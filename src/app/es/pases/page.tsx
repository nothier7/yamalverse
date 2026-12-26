import Passing from '../../passing/Passing';
import { passingMetadata, type PassingProps } from '../../passing/data';

export function generateMetadata(props: PassingProps) {
  return passingMetadata(props, 'es');
}

export default function Page(props: PassingProps) {
  return <Passing {...props} locale="es" />;
}
