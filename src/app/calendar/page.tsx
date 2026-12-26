import Calendar, { calendarMetadata, type Props } from './Calendar';

export const metadata = calendarMetadata('en');

export default function Page(props: Props) {
  return <Calendar {...props} lang="en" />;
}
