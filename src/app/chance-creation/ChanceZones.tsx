import type { ChanceCreationReport } from '../lib/chanceCreation';
import type { SiteLanguage } from '../lib/siteLanguages';
import { chanceLabels } from './labels';
import ZoneExplorer from './ZoneExplorer';

export default function ChanceZones({ report, locale }: { report: ChanceCreationReport; locale: SiteLanguage }) {
  const { zones, shots, filters } = report;
  if (!zones) return null;
  if (!shots.length) return <p role="status" className="mt-6 text-sm text-slate-300">{chanceLabels[locale].empty}</p>;
  const events = shots.map(({ key, match, date, opponent, name, minute, model, modelUrl, outcome }) =>
    ({ key, match, date, opponent, name, minute, model, modelUrl, outcome }));
  return <ZoneExplorer key={[filters.team, filters.competition, filters.period, filters.player].join(':')}
    zones={zones} events={events} locale={locale} />;
}
