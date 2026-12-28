import type { SiteLanguage } from '../lib/siteLanguages';

const en = {
  title: 'Where is Yamal fouled?', all: 'All zones', right: 'Right wing', left: 'Left wing',
  attacking: 'Attacking half', defensive: 'Own half', penalty: 'Penalty area',
  attack: 'Direction of attack', plotted: 'Locations shown', foul: 'Foul', by: 'Foul by',
  prev: 'Previous foul', next: 'Next foul', unavailable: 'No reliable position',
  empty: 'No verified fouls to show for this selection.',
  note: 'Tap a dot or use the arrows to explore. Positions are approximate. The arrows also include fouls with no reliable position.',
  source: 'Zones from match commentary. Only games with matching foul totals are included.',
};

export const mapText = {
  en,
  es: {
    title: '¿Dónde le hacen faltas a Yamal?', all: 'Todas las zonas', right: 'Banda derecha', left: 'Banda izquierda',
    attacking: 'Campo rival', defensive: 'Campo propio', penalty: 'Área rival',
    attack: 'Sentido del ataque', plotted: 'Ubicaciones mostradas', foul: 'Falta', by: 'Falta de',
    prev: 'Falta anterior', next: 'Falta siguiente', unavailable: 'Ubicación sin confirmar',
    empty: 'No hay faltas verificadas para esta selección.',
    note: 'Toca un punto o usa las flechas. Las posiciones son aproximadas. Con las flechas también puedes ver faltas sin ubicación fiable.',
    source: 'Zonas según la narración del partido. Solo se incluyen partidos con totales de faltas coincidentes.',
  },
  fr: {
    title: 'Où Yamal subit-il des fautes ?', all: 'Toutes les zones', right: 'Aile droite', left: 'Aile gauche',
    attacking: 'Camp adverse', defensive: 'Son camp', penalty: 'Surface adverse',
    attack: 'Sens de l’attaque', plotted: 'Positions affichées', foul: 'Faute', by: 'Faute de',
    prev: 'Faute précédente', next: 'Faute suivante', unavailable: 'Position incertaine',
    empty: 'Aucune faute vérifiée pour cette sélection.',
    note: 'Touchez un point ou utilisez les flèches. Les positions sont approximatives. Les flèches incluent aussi les fautes sans position fiable.',
    source: 'Zones issues du direct écrit. Seuls les matchs dont les totaux de fautes concordent sont inclus.',
  },
  pt: {
    title: 'Onde Yamal sofre faltas?', all: 'Todas as zonas', right: 'Ponta direita', left: 'Ponta esquerda',
    attacking: 'Campo adversário', defensive: 'Campo próprio', penalty: 'Área adversária',
    attack: 'Sentido do ataque', plotted: 'Posições exibidas', foul: 'Falta', by: 'Falta de',
    prev: 'Falta anterior', next: 'Próxima falta', unavailable: 'Posição incerta',
    empty: 'Nenhuma falta verificada para esta seleção.',
    note: 'Toque em um ponto ou use as setas. As posições são aproximadas. As setas também mostram faltas sem posição confiável.',
    source: 'Zonas segundo o lance a lance. Só entram jogos em que os totais de faltas coincidem.',
  },
  ca: {
    title: 'On li fan faltes a Yamal?', all: 'Totes les zones', right: 'Banda dreta', left: 'Banda esquerra',
    attacking: 'Camp rival', defensive: 'Camp propi', penalty: 'Àrea rival',
    attack: 'Sentit de l’atac', plotted: 'Ubicacions mostrades', foul: 'Falta', by: 'Falta de',
    prev: 'Falta anterior', next: 'Falta següent', unavailable: 'Ubicació sense confirmar',
    empty: 'No hi ha faltes verificades per a aquesta selecció.',
    note: 'Toca un punt o fes servir les fletxes. Les posicions són aproximades. Les fletxes també mostren faltes sense ubicació fiable.',
    source: 'Zones segons la narració del partit. Només es compten els partits en què coincideix el total de faltes.',
  },
} satisfies Record<SiteLanguage, typeof en>;
