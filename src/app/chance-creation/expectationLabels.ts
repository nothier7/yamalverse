import type { Expectation, ExpectationGroup } from '../lib/assistExpectation.ts';
import { competitionName } from '../lib/footballNames.ts';
import { languageTag, type SiteLanguage } from '../lib/siteLanguages.ts';
import { text } from '../shooting/xg-xa/labels.ts';
import { chanceLabels } from './labels.ts';
import { finishingLabels, metric } from './recipientFinishingLabels.ts';

const en = {
  month: 'Month', leaders: 'Largest gaps', timeline: 'Yamal’s full xA timeline',
  scope: 'Both totals use only matches with FotMob xA. Assists follow Opta’s definition.',
  guide: 'Open a row to see the matches. The largest gaps appear first.',
  player: 'A teammate’s shots have xG, not an individual share of Yamal’s xA.',
};

export const expectationLabels = {
  en,
  es: {
    month: 'Mes', leaders: 'Mayores diferencias', timeline: 'Historial completo de xA de Yamal',
    scope: 'Ambos totales incluyen solo partidos con xA de FotMob. Las asistencias siguen el criterio de Opta.',
    guide: 'Abre una fila para ver los partidos. Las mayores diferencias aparecen primero.',
    player: 'Los remates del compañero tienen xG, no una parte de las xA de Yamal.',
  },
  fr: {
    month: 'Mois', leaders: 'Plus grands écarts', timeline: 'Historique complet des xA de Yamal',
    scope: 'Seuls les matchs avec des xA FotMob comptent pour les deux totaux. Les passes décisives suivent le critère d’Opta.',
    guide: 'Ouvrez une ligne pour voir les matchs. Les plus grands écarts apparaissent en premier.',
    player: 'Les tirs du coéquipier sont évalués en xG, sans lui attribuer une part des xA de Yamal.',
  },
  pt: {
    month: 'Mês', leaders: 'Maiores diferenças', timeline: 'Histórico completo de xA de Yamal',
    scope: 'Ambos os totais incluem apenas jogos com xA do FotMob. As assistências seguem o critério da Opta.',
    guide: 'Abra uma linha para ver os jogos. As maiores diferenças aparecem primeiro.',
    player: 'Os chutes do companheiro têm xG, não uma parcela do xA de Yamal.',
  },
  ca: {
    month: 'Mes', leaders: 'Diferències més grans', timeline: 'Historial complet de xA de Yamal',
    scope: 'Tots dos totals només inclouen partits amb xA de FotMob. Les assistències segueixen el criteri d’Opta.',
    guide: 'Obre una fila per veure els partits. Les diferències més grans surten primer.',
    player: 'Els xuts del company tenen xG, no una part de les xA de Yamal.',
  },
} satisfies Record<SiteLanguage, typeof en>;

export function seriesLabels(group: ExpectationGroup, locale: SiteLanguage) {
  const t = text[locale], c = chanceLabels[locale];
  const actual = group.kind === 'xa' ? t.assists : c.goals;
  const estimate = group.kind === 'xa' ? 'xA' : 'xG';
  const dimension = group.dimension === 'competition' ? c.competition : group.dimension === 'period' ? t.period :
    expectationLabels[locale].month;
  const label = (value: string) => group.dimension === 'competition' ? competitionName(value, locale) :
    group.dimension === 'period' ? value : new Date(value + '-01').toLocaleDateString(languageTag[locale], {
      timeZone: 'UTC', month: 'short', year: 'numeric',
    });
  return { actual, estimate, dimension, label, difference: t.difference };
}

export function expectationAlt(group: Expectation, locale: SiteLanguage) {
  const { actual, estimate, difference } = seriesLabels(group, locale);
  return [group.model, group.kind === 'xg' && finishingLabels[locale].shots + ': ' + group.shots,
    actual + ': ' + group.actual, estimate + ': ' + metric(group.estimate, locale),
    difference + ': ' + metric(group.difference, locale, true)].filter(Boolean).join(' · ');
}
