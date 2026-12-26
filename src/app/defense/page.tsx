import Defense from './Defense';
import { defenseMetadata, type DefenseProps } from './data';

export function generateMetadata(props: DefenseProps) {
  return defenseMetadata(props, 'en');
}

export default function Page(props: DefenseProps) {
  return <Defense {...props} locale="en" />;
}
