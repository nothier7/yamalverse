import type { SiteLanguage } from '../lib/siteLanguages';

const en = {
  minimum: 'Minimum shots', players: 'Teammates', reset: 'Show from one shot',
  empty: 'No teammate meets this minimum.', below: 'Below the minimum for this model.',
  method: 'Each provider has its own chart. Hollow dots mark fewer than 10 shots.',
  explore: 'Select a dot or use the arrow keys to compare players.',
  previous: 'Previous teammate', next: 'Next teammate', pin: 'Highlight for sharing',
  ranking: 'Ranked by goals minus xG',
};

export const scatterLabels = {
  en,
  es: {
    minimum: 'Mínimo de tiros', players: 'Compañeros', reset: 'Mostrar desde un tiro',
    empty: 'Ningún compañero alcanza este mínimo.', below: 'Por debajo del mínimo en este modelo.',
    method: 'Cada proveedor tiene su gráfico. Los puntos huecos indican menos de 10 tiros.',
    explore: 'Elige un punto o usa las flechas para comparar jugadores.',
    previous: 'Compañero anterior', next: 'Compañero siguiente', pin: 'Destacar para compartir',
    ranking: 'Ordenados por goles menos xG',
  },
  fr: {
    minimum: 'Minimum de tirs', players: 'Coéquipiers', reset: 'Afficher dès un tir',
    empty: 'Aucun coéquipier n’atteint ce minimum.', below: 'Sous le minimum pour ce modèle.',
    method: 'Un graphique par fournisseur. Les points creux indiquent moins de 10 tirs.',
    explore: 'Sélectionnez un point ou utilisez les flèches pour comparer les joueurs.',
    previous: 'Coéquipier précédent', next: 'Coéquipier suivant', pin: 'Mettre en avant pour le partage',
    ranking: 'Classement par buts moins xG',
  },
  pt: {
    minimum: 'Mínimo de chutes', players: 'Companheiros', reset: 'Mostrar a partir de um chute',
    empty: 'Nenhum companheiro atingiu o mínimo.', below: 'Abaixo do mínimo neste modelo.',
    method: 'Cada provedor tem seu gráfico. Pontos vazados indicam menos de 10 chutes.',
    explore: 'Selecione um ponto ou use as setas para comparar jogadores.',
    previous: 'Companheiro anterior', next: 'Próximo companheiro', pin: 'Destacar para compartilhar',
    ranking: 'Por gols menos xG',
  },
  ca: {
    minimum: 'Mínim de xuts', players: 'Companys', reset: 'Mostra des d’un xut',
    empty: 'Cap company arriba al mínim.', below: 'Per sota del mínim en aquest model.',
    method: 'Cada proveïdor té un gràfic propi. Els punts buits indiquen menys de 10 xuts.',
    explore: 'Tria un punt o fes servir les fletxes per comparar jugadors.',
    previous: 'Company anterior', next: 'Company següent', pin: 'Destaca per compartir',
    ranking: 'Ordenats per gols menys xG',
  },
} satisfies Record<SiteLanguage, typeof en>;
