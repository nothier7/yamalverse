import PeriodRaceButton from '../components/PeriodRaceButton';
import type { Locale } from '../lib/locale';
import type { ArchiveSeason } from '../lib/seasonArchive';
import { archiveRace } from '../lib/seasonRace';

export default function ArchiveRace({ periods, locale = 'en' }: { periods: ArchiveSeason[]; locale?: Locale }) {
  const scope = periods[0]?.scope;
  if (!scope) return null;
  const race = archiveRace(periods.flatMap(period => period.matches), scope, locale);
  if (!race) return null;
  return <PeriodRaceButton race={race} slug={['yamal', scope.toLowerCase(), 'ga-by-month', locale].join('-')}
    label={locale === 'es' ? 'G+A mes a mes' : 'G+A month by month'}
    className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-teal-200 hover:bg-teal-200/10" />;
}
