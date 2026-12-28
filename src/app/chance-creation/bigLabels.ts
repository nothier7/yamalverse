import type { SiteLanguage } from '../lib/siteLanguages';

const en = {
  missed: 'Big chances missed', created: 'Big chances created', covered: 'Matches included',
  certain: 'Minimum', possible: 'Possible total', range: 'How to read the range', exact: 'Exact counts',
  method: 'A big chance is a provider’s judgement, not an xG cutoff. We count shots that did not score, including saves and blocks. Opportunities without a shot are outside this report.',
  rule: 'We match the game total to documented shots. The minimum counts misses that must have happened. The upper end includes every miss that could fit. Only a source or a unique match can identify an individual shot. Do not add player ranges.',
  peers: 'By teammate', events: 'Match evidence', omitted: 'Excluded matches', uncertain: 'Possible',
  inferred: 'From match total', verified: 'Matched', zero: 'No unconverted big chances in these matches.',
  unavailable: 'No complete big-chance records for this selection.', selected: 'Only matches with a shot by this teammate.',
  unknown: 'Missing or conflicting data', outcome: 'Result', example: 'Example: with two big chances, one goal and two other shots, at least one and at most two went unconverted.',
};

export const bigLabels = {
  en,
  es: {
    missed: 'Ocasiones claras falladas', created: 'Ocasiones claras creadas', covered: 'Partidos incluidos',
    certain: 'Mínimo', possible: 'Total posible', range: 'Cómo leer el intervalo', exact: 'Recuentos exactos',
    method: 'El proveedor clasifica las ocasiones claras, no un umbral de xG. Contamos los remates sin gol, incluidas paradas y bloqueos. Se excluyen las jugadas sin remate.',
    rule: 'Cruzamos el total del partido con los remates. El mínimo refleja los fallos seguros; el máximo, todos los compatibles con el total. Solo una fuente o una coincidencia única identifican un remate. No sumes los intervalos de los jugadores.',
    peers: 'Por compañero', events: 'Detalle por partido', omitted: 'Partidos excluidos', uncertain: 'Posible',
    inferred: 'Por el total del partido', verified: 'Verificada', zero: 'No hubo ocasiones claras falladas en estos partidos.',
    unavailable: 'No hay registros completos para esta selección.', selected: 'Solo partidos con un remate de este compañero.',
    unknown: 'Datos incompletos o contradictorios', outcome: 'Resultado', example: 'Ejemplo: con dos ocasiones claras, un gol y dos remates más, se fallaron entre una y dos ocasiones claras.',
  },
  fr: {
    missed: 'Grosses occasions ratées', created: 'Grosses occasions créées', covered: 'Matchs retenus',
    certain: 'Minimum', possible: 'Total possible', range: 'Lire la fourchette', exact: 'Comptes exacts',
    method: 'Le fournisseur classe les grosses occasions, sans seuil de xG. On compte les tirs sans but, arrêts et contres compris. Les actions sans tir sont exclues.',
    rule: 'On recoupe le total du match avec les tirs. La borne basse indique les échecs certains, la borne haute tous les échecs possibles. Seule une source ou une correspondance unique identifie un tir. Ne pas additionner les fourchettes individuelles.',
    peers: 'Par coéquipier', events: 'Détail par match', omitted: 'Matchs exclus', uncertain: 'Possible',
    inferred: 'Selon le total du match', verified: 'Recoupée', zero: 'Aucune grosse occasion ratée dans ces matchs.',
    unavailable: 'Pas de données complètes pour cette sélection.', selected: 'Matchs avec au moins un tir de ce coéquipier.',
    unknown: 'Données manquantes ou contradictoires', outcome: 'Résultat', example: 'Exemple : avec deux grosses occasions, un but et deux autres tirs, une ou deux grosses occasions ont été ratées.',
  },
  pt: {
    missed: 'Grandes chances perdidas', created: 'Grandes chances criadas', covered: 'Jogos incluídos',
    certain: 'Mínimo', possible: 'Total possível', range: 'Entenda o intervalo', exact: 'Contagens exatas',
    method: 'A classificação de grande chance vem do provedor, sem corte por xG. Contamos os chutes sem gol, incluindo defesas e bloqueios. Jogadas sem finalização ficam de fora.',
    rule: 'Cruzamos o total do jogo com as finalizações. O mínimo indica as perdas certas, o máximo inclui todas as possíveis. Só uma fonte ou um cruzamento único identifica um chute. Não some os intervalos individuais.',
    peers: 'Por companheiro', events: 'Detalhes por jogo', omitted: 'Jogos excluídos', uncertain: 'Possível',
    inferred: 'Pelo total do jogo', verified: 'Conferida', zero: 'Nenhuma grande chance perdida nesses jogos.',
    unavailable: 'Não há registros completos para esta seleção.', selected: 'Apenas jogos com finalização deste companheiro.',
    unknown: 'Dados ausentes ou conflitantes', outcome: 'Resultado', example: 'Exemplo: com duas grandes chances, um gol e mais dois chutes, entre uma e duas grandes chances foram perdidas.',
  },
  ca: {
    missed: 'Ocasions clares fallades', created: 'Ocasions clares creades', covered: 'Partits inclosos',
    certain: 'Mínim', possible: 'Total possible', range: 'Com llegir l’interval', exact: 'Recomptes exactes',
    method: 'El proveïdor classifica les ocasions clares, no un llindar de xG. Comptem els xuts sense gol, incloses les aturades i els bloquejos. Les jugades sense xut en queden fora.',
    rule: 'Creuem el total del partit amb els xuts documentats. El mínim indica les errades segures i el màxim totes les possibles. Només una font o una coincidència única identifica un xut. No sumis els intervals individuals.',
    peers: 'Per company', events: 'Detall per partit', omitted: 'Partits exclosos', uncertain: 'Possible',
    inferred: 'Pel total del partit', verified: 'Contrastada', zero: 'Cap ocasió clara fallada en aquests partits.',
    unavailable: 'No hi ha registres complets per a aquesta selecció.', selected: 'Només partits amb un xut d’aquest company.',
    unknown: 'Dades absents o contradictòries', outcome: 'Resultat', example: 'Exemple: amb dues ocasions clares, un gol i dos xuts més, es van fallar entre una i dues ocasions clares.',
  },
} satisfies Record<SiteLanguage, typeof en>;
