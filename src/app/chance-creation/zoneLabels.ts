import type { SiteLanguage } from '../lib/siteLanguages';

const en = {
  delivery: 'Yamal’s pass', reception: 'First touch', shots: 'Teammate shots', assists: 'Assists',
  left: 'Left', middle: 'Centre', right: 'Right', columns: ['Wide left', 'Inside left', 'Centre', 'Inside right', 'Wide right'],
  tip: 'Select a lane or a shot zone to see the plays.',
  method: 'Each lane counts only assists where a match report identifies that side. First touch means where the teammate met the ball, not where they shot. Near and far posts are relative to the cross.',
  estimate: 'Approximate locations', noLanes: 'No documented lanes for this selection.',
  goalLine: 'From goal line', more: 'Show more', reports: 'Match reports',
};

export const zoneLabels = {
  en,
  es: {
    delivery: 'Pase de Yamal', reception: 'Primer toque', shots: 'Remates de compañeros', assists: 'Asistencias',
    left: 'Izquierda', middle: 'Centro', right: 'Derecha', columns: ['Banda izquierda', 'Interior izquierdo', 'Centro', 'Interior derecho', 'Banda derecha'],
    tip: 'Elige un carril o una zona de remate para ver las jugadas.',
    method: 'Cada carril solo cuenta asistencias en las que una crónica identifica ese lado. El primer toque indica dónde recibió el compañero, no dónde remató. El primer y el segundo palo dependen del lado del centro.',
    estimate: 'Ubicaciones aproximadas', noLanes: 'No hay carriles documentados para esta selección.',
    goalLine: 'Desde la línea de gol', more: 'Ver más', reports: 'Crónicas',
  },
  fr: {
    delivery: 'Passe de Yamal', reception: 'Premier contact', shots: 'Tirs des coéquipiers', assists: 'Passes décisives',
    left: 'Gauche', middle: 'Axe', right: 'Droite', columns: ['Aile gauche', 'Demi-espace gauche', 'Axe', 'Demi-espace droit', 'Aile droite'],
    tip: 'Sélectionnez un couloir ou une zone de tir pour voir les actions.',
    method: 'Chaque couloir ne compte que les passes décisives dont le côté figure dans un compte rendu. Le premier contact situe la réception, pas le tir. Le premier et le second poteau dépendent du côté du centre.',
    estimate: 'Positions approximatives', noLanes: 'Aucun couloir documenté pour cette sélection.',
    goalLine: 'Depuis la ligne de but', more: 'Voir plus', reports: 'Comptes rendus',
  },
  pt: {
    delivery: 'Passe de Yamal', reception: 'Primeiro toque', shots: 'Chutes dos colegas', assists: 'Assistências',
    left: 'Esquerda', middle: 'Centro', right: 'Direita', columns: ['Ponta esquerda', 'Meia-esquerda', 'Centro', 'Meia-direita', 'Ponta direita'],
    tip: 'Selecione um corredor ou uma zona de chute para ver os lances.',
    method: 'Cada corredor conta apenas assistências em que o relato da partida identifica esse lado. O primeiro toque mostra onde o jogador recebeu a bola, não onde chutou. A primeira e a segunda trave dependem do lado do cruzamento.',
    estimate: 'Posições aproximadas', noLanes: 'Nenhum corredor documentado nesta seleção.',
    goalLine: 'Da linha do gol', more: 'Ver mais', reports: 'Relatos dos jogos',
  },
  ca: {
    delivery: 'Passada de Yamal', reception: 'Primer toc', shots: 'Xuts dels companys', assists: 'Assistències',
    left: 'Esquerra', middle: 'Centre', right: 'Dreta', columns: ['Banda esquerra', 'Interior esquerre', 'Centre', 'Interior dret', 'Banda dreta'],
    tip: 'Tria un carril o una zona de xut per veure les jugades.',
    method: 'Cada carril només compta assistències en què una crònica identifica aquell costat. El primer toc indica on el company ha rebut la pilota, no on ha xutat. El primer i el segon pal depenen del costat de la centrada.',
    estimate: 'Posicions aproximades', noLanes: 'No hi ha carrils documentats per a aquesta selecció.',
    goalLine: 'Des de la línia de gol', more: 'Mostra’n més', reports: 'Cròniques',
  },
} satisfies Record<SiteLanguage, typeof en>;
