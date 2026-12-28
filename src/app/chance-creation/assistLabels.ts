import type { SiteLanguage } from '../lib/siteLanguages';
import type { Delivery, Finish, Phase } from '../lib/assistAnatomy';

const en = {
  assists: 'Assists', delivery: 'Final pass', strike: 'Finish', situation: 'Goal situation', selected: 'Selected',
  cross: 'Cross', through: 'Through ball', cutback: 'Cutback', other: 'Other pass', unknown: 'Unknown',
  right: 'Right foot', left: 'Left foot', header: 'Header', unmapped: 'Unknown',
  open: 'Open play', corner: 'After a corner', 'set-piece': 'Other set piece', counter: 'Counterattack', unclassified: 'Unknown',
  note: 'Select a pass or finish to trace the goals. Wider bands mean more assists.',
  documented: 'Pass type documented', clear: 'Show all assists', empty: 'No assists in this selection.',
  context: 'A goal after a corner need not come from the corner kick itself. Unknown means the source did not describe the pass.',
  chart: 'From pass to goal', source: 'Pass evidence',
} satisfies Record<Delivery | Finish | Phase, string> & Record<string, string>;

export const assistLabels = {
  en,
  es: {
    assists: 'Asistencias', delivery: 'Último pase', strike: 'Remate', situation: 'Origen del gol', selected: 'Selección',
    cross: 'Centro', through: 'Al hueco', cutback: 'Pase atrás', other: 'Otro pase', unknown: 'Sin datos',
    right: 'Derecha', left: 'Izquierda', header: 'Cabeza', unmapped: 'Sin datos',
    open: 'Jugada', corner: 'Tras córner', 'set-piece': 'Otro balón parado', counter: 'Contraataque', unclassified: 'Sin datos',
    note: 'Elige el pase o el remate para ver los goles. Las bandas más anchas indican más asistencias.',
    documented: 'Tipo de pase documentado', clear: 'Ver todas las asistencias', empty: 'No hay asistencias en esta selección.',
    context: 'Un gol tras un córner no tiene por qué llegar directamente del saque. Sin datos significa que la fuente no describe el pase.',
    chart: 'Del pase al gol', source: 'Fuente del pase',
  },
  fr: {
    assists: 'Passes décisives', delivery: 'Dernière passe', strike: 'Finition', situation: 'Origine du but', selected: 'Sélection',
    cross: 'Centre', through: 'En profondeur', cutback: 'En retrait', other: 'Autre passe', unknown: 'Non précisé',
    right: 'Pied droit', left: 'Pied gauche', header: 'Tête', unmapped: 'Non précisé',
    open: 'Jeu ouvert', corner: 'Après un corner', 'set-piece': 'Autre coup de pied arrêté', counter: 'Contre-attaque', unclassified: 'Non précisé',
    note: 'Choisissez une passe ou une finition pour retrouver les buts. Plus la bande est large, plus les passes décisives sont nombreuses.',
    documented: 'Type de passe documenté', clear: 'Toutes les passes décisives', empty: 'Aucune passe décisive dans cette sélection.',
    context: 'Un but après un corner ne vient pas forcément du tir de coin lui-même. « Non précisé » signifie que la source ne décrit pas la passe.',
    chart: 'De la passe au but', source: 'Source de la passe',
  },
  pt: {
    assists: 'Assistências', delivery: 'Último passe', strike: 'Finalização', situation: 'Origem do gol', selected: 'Seleção',
    cross: 'Cruzamento', through: 'Em profundidade', cutback: 'Para trás', other: 'Outro passe', unknown: 'Sem dados',
    right: 'Pé direito', left: 'Pé esquerdo', header: 'Cabeça', unmapped: 'Sem dados',
    open: 'Bola rolando', corner: 'Após escanteio', 'set-piece': 'Outra bola parada', counter: 'Contra-ataque', unclassified: 'Sem dados',
    note: 'Escolha o passe ou a finalização para ver os gols. Quanto mais larga a faixa, mais assistências.',
    documented: 'Tipo de passe documentado', clear: 'Ver todas as assistências', empty: 'Nenhuma assistência nesta seleção.',
    context: 'Um gol após escanteio pode vir de outra jogada na sequência. Sem dados indica que a fonte não descreveu o passe.',
    chart: 'Do passe ao gol', source: 'Fonte do passe',
  },
  ca: {
    assists: 'Assistències', delivery: 'Última passada', strike: 'Rematada', situation: 'Origen del gol', selected: 'Selecció',
    cross: 'Centrada', through: 'A l’espai', cutback: 'Enrere', other: 'Altra passada', unknown: 'Sense dades',
    right: 'Peu dret', left: 'Peu esquerre', header: 'Cap', unmapped: 'Sense dades',
    open: 'En joc', corner: 'Després de córner', 'set-piece': 'Altra pilota aturada', counter: 'Contraatac', unclassified: 'Sense dades',
    note: 'Tria una passada o rematada per veure els gols. Com més ampla és la banda, més assistències.',
    documented: 'Tipus de passada documentat', clear: 'Totes les assistències', empty: 'Cap assistència en aquesta selecció.',
    context: 'Un gol després d’un córner no sempre ve directament del servei. Sense dades indica que la font no ha descrit la passada.',
    chart: 'De la passada al gol', source: 'Font de la passada',
  },
} satisfies Record<SiteLanguage, typeof en>;
