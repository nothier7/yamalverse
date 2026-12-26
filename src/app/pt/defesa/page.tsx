import Defense from '../../defense/Defense';
import { defenseMetadata, type DefenseProps } from '../../defense/data';

export function generateMetadata(props: DefenseProps) {
  return defenseMetadata(props, 'pt');
}

export default function Page(props: DefenseProps) {
  return <Defense {...props} locale="pt" />;
}
