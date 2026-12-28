import { partnershipParams, partnershipReport, type PartnershipReport } from './partnership.ts';
import { teammateReport, type TeammateReport } from './teammates.ts';
import type { teammatesArchive } from './teammatesArchive.ts';
import { teammateCard, type TeammateSelection } from './teammateCard.ts';
import { teammatePreviewUrl } from './teammatePreview.ts';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';

type Archive = ReturnType<typeof teammatesArchive>;
type Comparison = TeammateReport | PartnershipReport;
const keys = ['view', 'team', 'period', 'competition', 'partner'];

// Next exposes duplicate keys as arrays. Preserve ambiguity as an invalid
// selection without serializing arbitrary URL data into the client payload.
export function teammateSearch(query: Record<string, string | string[] | undefined>) {
  const params = new URLSearchParams();
  for (const key of keys) {
    const value = query[key];
    if (value !== undefined) params.set(key, typeof value === 'string' && value.length <= 16 ? value : '');
  }
  return params.toString();
}

export function teammateView(data: Pick<Archive, 'starts' | 'pitch' | 'players'>, params: URLSearchParams) {
  if (keys.some(key => params.getAll(key).length > 1 || params.get(key) === '')) return null;
  const mode = params.get('view') ?? 'starts';
  if (mode !== 'starts' && mode !== 'pitch') return null;
  const report = mode === 'pitch' ? partnershipReport(data, params) : teammateReport(data, params);
  if (!report) return null;
  // Filter controls may choose a new default while switching teams. A shared
  // URL must never substitute a different period or player without notice.
  for (const key of ['team', 'period', 'competition', 'partner'] as const) {
    if (params.has(key) && params.get(key) !== report.filters[key]) return null;
  }
  return report;
}

export function selectionForReport(report: Comparison): TeammateSelection {
  const { selected, withPlayer, withoutPlayer, filters: { team, period, competition } } = report;
  const mode = 'games' in report ? 'pitch' : 'starts';
  return {
    mode, team, period, competition, name: selected.name, withPlayer, withoutPlayer,
    query: partnershipParams({ team, period, competition, partner: String(selected.id) }, mode).toString(),
  };
}

export function teammateSelection(data: Archive, params: URLSearchParams): TeammateSelection | null {
  const report = teammateView(data, params);
  return report && selectionForReport(report);
}

export function teammateSocial(locale: SiteLanguage, selection: TeammateSelection) {
  const card = teammateCard(locale, selection);
  const title = card.title + ' · ' + card.mode;
  const description = card.post.caption.replaceAll('\n', ' · ');
  return {
    title, description,
    url: (localizedPath('/teammates', locale) ?? '/teammates') + '?' + selection.query,
    image: { url: teammatePreviewUrl(locale, selection), width: 1200, height: 630, type: 'image/png',
      alt: card.alt.replaceAll('\n', ' · ') },
  };
}
