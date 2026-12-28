import { finishingSampleMinimum as min } from '../lib/recipientFinishing.ts';
import { languageTag, type SiteLanguage } from '../lib/siteLanguages.ts';
import { decimal } from '../shooting/labels.ts';

export function metric(value: number, locale: SiteLanguage, signed = false) {
  if (value === 0 || Math.abs(value) >= 0.005) return decimal(value, locale, signed);
  // A narrow miss either side of the baseline must not read as an exact zero.
  return value.toLocaleString(languageTag[locale], { maximumSignificantDigits: 1, signDisplay: signed ? 'always' : 'auto' });
}

const en = {
  shots: 'Shots', under: 'Below xG', over: 'Above xG',
  method: 'Goals minus expected goals (xG) on shots from Yamal’s final passes. This measures his teammates’ finishing, not Yamal’s xA.',
  models: 'Each provider uses a different xG model. Compare players within each table.',
  small: `Fewer than ${min} shots with xG. One goal can swing the result.`,
  excluded: 'Excluded without xG', missing: 'No shots with xG for this selection.',
  highlight: 'Highlight', clear: 'Clear highlight', omitted: 'Not shown',
};

export const finishingLabels = {
  en,
  es: {
    shots: 'Tiros', under: 'Por debajo del xG', over: 'Por encima del xG',
    method: 'Goles menos goles esperados (xG) en remates tras el último pase de Yamal. Mide la definición de sus compañeros, no las asistencias esperadas (xA) de Yamal.',
    models: 'Cada proveedor usa un modelo de xG distinto. Compara a los jugadores dentro de cada tabla.',
    small: `Menos de ${min} remates con xG. Un solo gol puede cambiar el resultado.`,
    excluded: 'Excluidos por falta de xG', missing: 'No hay remates con xG para esta selección.',
    highlight: 'Destacar', clear: 'Quitar el resaltado', omitted: 'No se muestra',
  },
  fr: {
    shots: 'Tirs', under: 'Sous les xG', over: 'Au-dessus des xG',
    method: 'Buts moins buts attendus (xG) sur les tirs après une dernière passe de Yamal. Cet écart mesure la finition de ses coéquipiers, pas les passes décisives attendues (xA) de Yamal.',
    models: 'Chaque fournisseur utilise son propre modèle de xG. Comparez les joueurs au sein de chaque tableau.',
    small: `Moins de ${min} tirs avec xG. Un seul but peut faire basculer le résultat.`,
    excluded: 'Exclus faute de xG', missing: 'Aucun tir avec xG pour cette sélection.',
    highlight: 'Mettre en évidence', clear: 'Retirer la mise en évidence', omitted: 'Non affiché',
  },
  pt: {
    shots: 'Chutes', under: 'Abaixo do xG', over: 'Acima do xG',
    method: 'Gols menos gols esperados (xG) nos chutes após o último passe de Yamal. A diferença mede a finalização dos colegas, não as assistências esperadas (xA) de Yamal.',
    models: 'Cada provedor usa um modelo de xG diferente. Compare os jogadores dentro de cada tabela.',
    small: `Menos de ${min} chutes com xG. Um único gol pode mudar o resultado.`,
    excluded: 'Excluídos por falta de xG', missing: 'Não há chutes com xG nesta seleção.',
    highlight: 'Destacar', clear: 'Remover destaque', omitted: 'Fora do gráfico',
  },
  ca: {
    shots: 'Xuts', under: 'Per sota de l’xG', over: 'Per sobre de l’xG',
    method: 'Gols menys gols esperats (xG) en els xuts després de l’última passada de Yamal. Mesura la definició dels companys, no les assistències esperades (xA) de Yamal.',
    models: 'Cada proveïdor fa servir un model d’xG diferent. Compara els jugadors dins de cada taula.',
    small: `Menys de ${min} xuts amb xG. Un sol gol pot canviar el resultat.`,
    excluded: 'Exclosos per manca d’xG', missing: 'No hi ha xuts amb xG per a aquesta selecció.',
    highlight: 'Destaca', clear: 'Treu el ressaltat', omitted: 'No es mostra',
  },
} satisfies Record<SiteLanguage, typeof en>;
