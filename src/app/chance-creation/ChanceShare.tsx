import { canShareChances, chanceImage, chanceShareUrl } from '../lib/chanceShare';
import type { ChanceCreationReport } from '../lib/chanceCreation';
import { versionedChart } from '../lib/chartCache';
import type { SiteLanguage } from '../lib/siteLanguages';
import PlayActions from '../playmaking/PlayActions';

export default function ChanceShare({ locale, report }: { locale: SiteLanguage; report: ChanceCreationReport }) {
  if (!canShareChances(report)) return null;
  const url = chanceShareUrl(locale, report.filters);
  return <PlayActions key={url} url={url} image={versionedChart(chanceImage(locale, report.filters, true), report)}
    locale={locale} filename={'lamine-yamal-' + (report.filters.player || 'chances') +
      (report.filters.view === 'partners' ? '' : '-' + report.filters.view) + '.png'} />;
}
