import Calendar, { calendarMetadata, type Props } from '../../calendar/Calendar';

export const metadata = calendarMetadata('fr');

export default function Page(props: Props) {
  return <Calendar {...props} lang="fr" />;
}
