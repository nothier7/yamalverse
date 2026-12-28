import { canShareChances, chanceImage, chanceShareUrl } from '../lib/chanceShare';
import type { ChanceCreationReport } from '../lib/chanceCreation';
import { versionedChart } from '../lib/chartCache';
import type { SiteLanguage } from '../lib/siteLanguages';
import PlayActions from '../playmaking/PlayActions';
import Link from 'next/link';
import { Palette } from 'lucide-react';
import { graphicPath } from '../lib/chanceStudio';

const edit = { en: 'Edit in Studio', es: 'Editar en Studio', fr: 'Modifier dans Studio', pt: 'Editar no Studio', ca: 'Edita a Studio' };

export default function ChanceShare({ locale, report }: { locale: SiteLanguage; report: ChanceCreationReport }) {
  if (!canShareChances(report)) return null;
  const url = chanceShareUrl(locale, report.filters);
  const studio = graphicPath(locale, report.filters);
  return <div className="flex min-w-0 flex-wrap items-center gap-2">
    <PlayActions key={url} url={url} image={versionedChart(chanceImage(locale, report.filters, true), report)}
      locale={locale} filename={'lamine-yamal-' + (report.filters.player || 'chances') +
        (report.filters.view === 'partners' ? '' : '-' + report.filters.view) + '.png'} />
    {studio && <Link href={studio} prefetch={false} rel="nofollow"
      className="inline-flex min-h-10 items-center gap-2 rounded-md bg-teal-200 px-3 text-sm font-semibold text-slate-950 hover:bg-teal-100">
      <Palette size={16} aria-hidden />{edit[locale]}
    </Link>}
  </div>;
}
