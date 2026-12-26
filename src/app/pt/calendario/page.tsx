import Calendar, { calendarMetadata, type Props } from '../../calendar/Calendar';

export const metadata = calendarMetadata('pt');

export default function Page(props: Props) {
  return <Calendar {...props} lang="pt" />;
}
