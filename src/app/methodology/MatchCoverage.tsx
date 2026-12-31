import { archiveCoverage, type CoverageRow } from '../lib/archiveCoverage';
import { dateEs, teamEs, type Locale } from '../lib/locale';
import { formatMatchDate, matchHref } from '../lib/matchSummary';
import { getCoverageLog } from '../lib/queries/getMatchLog';
import CoverageTable from './CoverageTable';

function summarize(rows: CoverageRow[], locale: Locale) {
  const latest = rows[0];
  const es = locale === 'es';
  const match = latest && {
    href: es ? '/es/partidos/' + latest.id : matchHref(latest.id),
    label: es ? teamEs(latest.team ?? '') + ' vs. ' + teamEs(latest.opponent ?? '') + ' · ' + dateEs(latest.date, 'full')
      : latest.team + ' vs ' + latest.opponent + ' · ' + formatMatchDate(latest.date, 'full'),
  };
  return { data: archiveCoverage(rows), match };
}

export default async function MatchCoverage({ locale }: { locale: Locale }) {
  const log = await getCoverageLog();
  if (!log) throw new Error('Match coverage unavailable');
  const rows = log.toReversed();
  const latest = rows[0];
  const es = locale === 'es';
  return (
    <section id="coverage" className="my-7 scroll-mt-20 rounded-xl border border-white/15 bg-slate-950/60 px-4 pt-5 pb-2 sm:px-6">
      <h2 className="text-xl font-semibold text-white">{es ? 'Cobertura por estadística' : 'Coverage by stat'}</h2>
      {latest ? <>
        <CoverageTable locale={locale} counts={{
          all: summarize(rows, locale),
          club: summarize(rows.filter(row => row.team === 'Barcelona'), locale),
          spain: summarize(rows.filter(row => row.team === 'Spain'), locale),
        }} />
      </> : <p>{es ? 'Aún no hay partidos registrados.' : 'There are no logged appearances yet.'}</p>}
    </section>
  );
}
