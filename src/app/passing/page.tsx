import Passing from './Passing';
import { passingMetadata, type PassingProps } from './data';

export function generateMetadata(props: PassingProps) {
  return passingMetadata(props, 'en');
}

export default function Page(props: PassingProps) {
  return <Passing {...props} locale="en" />;
}
