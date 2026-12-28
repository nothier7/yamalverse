import { copy } from '../teammates/labels.ts';
import { labels, decimal } from '../shooting/labels.ts';
import { statsText } from './bigGamesText.ts';
import { shareUrl } from './engagement.ts';
import { languageTag, localizedPath, type SiteLanguage } from './siteLanguages.ts';
import { partnershipParams } from './partnership.ts';
import { teammateCompetitions, type Filters, type TeammateReport } from './teammates.ts';
import { competitionName } from './footballNames.ts';

type Sample = Pick<TeammateReport['withPlayer'], 'minutes' | 'count' | 'per90' | 'goals' | 'assists'>;
export type TeammateSelection = Pick<Filters, 'team' | 'period' | 'competition'> & {
  name: string; mode: 'starts' | 'pitch'; query: string;
  withPlayer: Sample; withoutPlayer: Sample;
};

const details = {
  en: {
    starts: 'Starting XI', pitch: 'On the pitch', minimum: '90 min required for rates',
    byStart: 'Yamal’s full appearances, grouped by the starting XI.',
    byMinute: 'Clock minutes, excluding added time. A match can count on both sides.',
  },
  es: {
    starts: 'Once inicial', pitch: 'En el campo', minimum: 'Media a partir de 90 min',
    byStart: 'Toda la actuación de Yamal, según el once inicial.',
    byMinute: 'Minutos sin descuento. Un partido puede contar en ambos grupos.',
  },
  fr: {
    starts: 'Onze de départ', pitch: 'Sur le terrain', minimum: 'Ratio à partir de 90 min',
    byStart: 'Toute la prestation de Yamal, selon le onze de départ.',
    byMinute: 'Hors temps additionnel. Un match peut figurer des deux côtés.',
  },
  pt: {
    starts: 'Time titular', pitch: 'Em campo', minimum: 'Média a partir de 90 min',
    byStart: 'Atuação completa de Yamal, conforme a escalação inicial.',
    byMinute: 'Minutos sem acréscimos. Um jogo pode contar nos dois grupos.',
  },
  ca: {
    starts: 'Onze inicial', pitch: 'Al camp', minimum: 'Mitjana a partir de 90 min',
    byStart: 'Tota l’actuació de Yamal, segons l’onze inicial.',
    byMinute: 'Minuts sense afegit. Un partit pot comptar als dos grups.',
  },
};

export function teammateUrl(locale: SiteLanguage, selection: TeammateSelection) {
  const { mode, team, period, competition, query } = selection;
  const partner = new URLSearchParams(query).get('partner') ?? '';
  const params = partnershipParams({ team, period, competition, partner }, mode);
  return shareUrl(localizedPath('/teammates', locale) ?? '/teammates', params);
}

export function teammateCard(locale: SiteLanguage, selection: TeammateSelection) {
  const { name, mode, team, period, competition, withPlayer, withoutPlayer } = selection;
  const t = copy[locale], stats = statsText[locale], l = labels[locale], d = details[locale];
  const pitch = mode === 'pitch';
  const scope = period ? (period.includes('/') ? l.Club : l.International)
    : team === 'club' ? l.Club : team === 'international' ? l.International : competition ? '' : l.all;
  const tournament = competition ? competitionName(teammateCompetitions[competition], locale) : stats.all;
  const context = [scope, period, tournament].filter(Boolean).join(' · ');
  const title = 'Lamine Yamal × ' + name;
  const format = (n: number | null) => n === null ? '–' : n.toLocaleString(languageTag[locale]);
  const rate = (s: Sample) => s.per90 === null ? '–' : decimal(s.per90, locale);
  const rows = ([
    [pitch ? stats.matches : t.starts, 'count'],
    [stats.minutes, 'minutes'],
    [stats.goals, 'goals'],
    [stats.assists, 'assists'],
  ] as const).map(([label, field]) => {
    const value = (s: Sample) => field === 'count' || s.count ? s[field] : null;
    const a = value(withPlayer), b = value(withoutPlayer);
    const max = Math.max(a ?? 0, b ?? 0);
    const side = (n: number | null) => ({
      value: format(n), fraction: n !== null && max > 0 ? n / max : 0,
    });
    return { label, left: side(a), right: side(b) };
  });
  const result = (label: string, s: Sample) => label + ': ' + rate(s) + ' (' + format(s.count ? s.minutes : null) + ' min)';
  const caption = [title + ' · ' + d[mode], context, stats.per90 + ' · ' +
    result(t.with, withPlayer) + ' / ' + result(t.without, withoutPlayer)].join('\n');
  const slug = name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const filename = ['yamal', slug, mode, team, period.replace('/', '-'), competition, locale].filter(Boolean).join('-') + '.png';
  return {
    title, context, rows, filename, mode: d[mode], method: pitch ? d.byMinute : d.byStart, minimum: d.minimum,
    alt: [caption, ...rows.map(r => r.label + ': ' + r.left.value + ' / ' + r.right.value)].join(' · '),
    left: { label: t.with, rate: rate(withPlayer) }, right: { label: t.without, rate: rate(withoutPlayer) },
    metric: stats.ga + ' / 90', post: { caption, url: teammateUrl(locale, selection) },
  };
}
