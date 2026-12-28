import { foulMapChart, foulMapHref, type FoulSelection } from '../lib/foulShare';
import type { SiteLanguage } from '../lib/siteLanguages';
import PlayActions from '../playmaking/PlayActions';

export function MapShare({ locale, mapVersion, ...selection }: FoulSelection & { locale: SiteLanguage; mapVersion: string }) {
  const url = foulMapHref(locale, selection, true);
  const image = foulMapChart(locale, selection) + '&v=' + mapVersion;
  return <PlayActions key={url} locale={locale} url={url} image={image} filename="lamine-yamal-foul-map.png" />;
}
