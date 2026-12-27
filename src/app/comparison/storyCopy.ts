import { ageLabel } from '../lib/careerRace.ts';
import { storyPath, type ComparisonStory } from '../lib/comparisonStories.ts';
import { labels, names, teams } from '../lib/careerRaceLabels.ts';
import { shareUrl } from '../lib/engagement.ts';
import type { StorySlug } from '../lib/comparisonStorySlugs';
import type { SiteLanguage } from '../lib/siteLanguages';

type StoryLine = ComparisonStory['entries'][number];
type StoryTemplate = (y: StoryLine, m: StoryLine, r: StoryLine, age: string) => string;

export const storyCopy = {
  en: {
    labels: {
      'age-18': 'By age 18',
      'age-19': 'By age 19',
      'first-100-games': 'First 100 games',
      'first-150-games': 'First 150 games',
      '50-goal-contributions': '50 goal contributions',
    },
    age: 'Age', open: 'Explore the full comparison',
    threshold: 'Games to reach 50 goals + assists',
    note: 'We count the full match in which each player first reached or passed 50. A brace or an assist in the same game can take the total beyond 50.',
    age18: (y, m, r) => `By his 18th birthday, Yamal had played ${y.games} senior games. Ronaldo had played ${r.games} and Messi just ${m.games}. That gap in playing time matters when comparing their totals.`,
    age19: (y, m, r) => `Yamal turned 19 with ${y.goals} goals and ${y.assists} assists. At the same age Messi had ${m.ga} direct goal contributions in ${m.games} games, and Ronaldo had ${r.ga} in ${r.games}.`,
    first100: (y, m, r) => `In their first 100 games, Messi scored ${m.goals} goals to Yamal’s ${y.goals}. The gap narrowed once assists counted: ${m.ga} goal contributions for Messi, ${y.ga} for Yamal and ${r.ga} for Ronaldo.`,
    tied: (y, m, r) => `Yamal and Messi each had ${y.ga} goal contributions. Messi scored ${m.goals - y.goals} more goals, while Yamal provided ${y.assists - m.assists} more assists. Ronaldo contributed to ${r.ga} goals in his first 150 games.`,
    first150: (y, m, r) => `After 150 games, Yamal had ${y.ga} goals and assists, Messi ${m.ga} and Ronaldo ${r.ga}. The minutes show how much time each had on the pitch.`,
    fifty: (y, m, r, age) => `Messi reached 50 goal contributions in ${m.games} games, Yamal in ${y.games} and Ronaldo in ${r.games}. Yamal was ${age} when he got there.`,
  },
  es: {
    labels: {
      'age-18': 'Al cumplir 18 años',
      'age-19': 'Al cumplir 19 años',
      'first-100-games': 'Primeros 100 partidos',
      'first-150-games': 'Primeros 150 partidos',
      '50-goal-contributions': '50 participaciones de gol',
    },
    age: 'Edad', open: 'Explorar la comparación completa',
    threshold: 'Partidos hasta sumar 50 goles y asistencias',
    note: 'Contamos el partido completo en el que cada jugador alcanzó o superó las 50 participaciones. Varios goles o asistencias en ese partido pueden elevar la cifra final.',
    age18: (y, m, r) => `Al cumplir 18 años, Yamal ya había jugado ${y.games} partidos, Ronaldo ${r.games} y Messi solo ${m.games}. Esa diferencia de minutos importa al comparar sus cifras.`,
    age19: (y, m, r) => `Yamal cumplió 19 años con ${y.goals} goles y ${y.assists} asistencias. A esa edad Messi había participado en ${m.ga} goles en ${m.games} partidos y Ronaldo en ${r.ga} en ${r.games}.`,
    first100: (y, m, r) => `En los primeros 100 partidos, Messi marcó ${m.goals} goles y Yamal ${y.goals}. Al incluir las asistencias la distancia se redujo: ${m.ga} participaciones para Messi, ${y.ga} para Yamal y ${r.ga} para Ronaldo.`,
    tied: (y, m, r) => `Empate a ${y.ga} entre goles y asistencias. Messi marcó ${m.goals - y.goals} goles más, pero Yamal dio exactamente ${m.goals - y.goals} asistencias más. Ronaldo participó en ${r.ga} goles en sus primeros 150 partidos.`,
    first150: (y, m, r) => `Tras 150 partidos, Yamal sumaba ${y.ga} goles y asistencias, Messi ${m.ga} y Ronaldo ${r.ga}. Los minutos muestran cuánto tiempo jugó cada uno.`,
    fifty: (y, m, r, age) => `Messi alcanzó las 50 participaciones de gol en ${m.games} partidos, Yamal en ${y.games} y Ronaldo en ${r.games}. Yamal tenía ${age} cuando lo consiguió.`,
  },
  fr: {
    labels: {
      'age-18': 'À 18 ans',
      'age-19': 'À 19 ans',
      'first-100-games': '100 premiers matchs',
      'first-150-games': '150 premiers matchs',
      '50-goal-contributions': '50 contributions décisives',
    },
    age: 'Âge', open: 'Voir la comparaison complète',
    threshold: 'Matchs pour atteindre 50 buts et passes décisives',
    note: 'Le match où chaque joueur atteint ou dépasse les 50 contributions est compté en entier. Plusieurs buts ou passes au cours de ce match peuvent porter le total au-delà de 50.',
    age18: (y, m, r) => `Le jour de ses 18 ans, Yamal avait déjà joué ${y.games} matchs, Ronaldo ${r.games} et Messi seulement ${m.games}. Il faut tenir compte de cet écart de temps de jeu.`,
    age19: (y, m, r) => `À ses 19 ans, Yamal comptait ${y.goals} buts et ${y.assists} passes décisives. Au même âge, Messi avait participé à ${m.ga} buts en ${m.games} matchs et Ronaldo à ${r.ga} en ${r.games}.`,
    first100: (y, m, r) => `En 100 matchs, Messi a inscrit ${m.goals} buts contre ${y.goals} pour Yamal. Avec les passes décisives, l’écart se resserre : ${m.ga} contributions pour Messi, ${y.ga} pour Yamal et ${r.ga} pour Ronaldo.`,
    tied: (y, m, r) => `Égalité à ${y.ga} buts et passes décisives. Messi a inscrit ${m.goals - y.goals} buts de plus, mais Yamal a délivré exactement ${m.goals - y.goals} passes décisives de plus. Ronaldo a participé à ${r.ga} buts sur ses 150 premiers matchs.`,
    first150: (y, m, r) => `En 150 matchs, Yamal totalisait ${y.ga} buts et passes décisives, Messi ${m.ga} et Ronaldo ${r.ga}. Les minutes indiquent le temps de jeu de chacun.`,
    fifty: (y, m, r, age) => `Messi a atteint les 50 contributions en ${m.games} matchs, Yamal en ${y.games} et Ronaldo en ${r.games}. Yamal avait ${age} en atteignant ce cap.`,
  },
  pt: {
    labels: {
      'age-18': 'Aos 18 anos',
      'age-19': 'Aos 19 anos',
      'first-100-games': 'Primeiros 100 jogos',
      'first-150-games': 'Primeiros 150 jogos',
      '50-goal-contributions': '50 participações em gols',
    },
    age: 'Idade', open: 'Explorar a comparação completa',
    threshold: 'Jogos até somar 50 gols e assistências',
    note: 'Contamos toda a partida em que cada jogador chegou a 50 participações ou mais. Vários gols ou assistências no mesmo jogo podem elevar o total acima de 50.',
    age18: (y, m, r) => `Ao completar 18 anos, Yamal já tinha disputado ${y.games} jogos, Ronaldo ${r.games} e Messi apenas ${m.games}. Essa diferença de tempo em campo é importante na comparação dos números.`,
    age19: (y, m, r) => `Yamal completou 19 anos com ${y.goals} gols e ${y.assists} assistências. Na mesma idade, Messi tinha participado de ${m.ga} gols em ${m.games} jogos e Ronaldo de ${r.ga} em ${r.games}.`,
    first100: (y, m, r) => `Nos primeiros 100 jogos, Messi marcou ${m.goals} gols contra ${y.goals} de Yamal. Com as assistências, a distância diminuiu: ${m.ga} participações para Messi, ${y.ga} para Yamal e ${r.ga} para Ronaldo.`,
    tied: (y, m, r) => `Empate em ${y.ga} gols e assistências. Messi marcou ${m.goals - y.goals} gols a mais, mas Yamal deu exatamente ${m.goals - y.goals} assistências a mais. Ronaldo participou de ${r.ga} gols nos primeiros 150 jogos.`,
    first150: (y, m, r) => `Após 150 jogos, Yamal somava ${y.ga} gols e assistências, Messi ${m.ga} e Ronaldo ${r.ga}. Os minutos mostram o tempo em campo de cada um.`,
    fifty: (y, m, r, age) => `Messi chegou a 50 participações em gols em ${m.games} jogos, Yamal em ${y.games} e Ronaldo em ${r.games}. Yamal tinha ${age} quando atingiu essa marca.`,
  },
  ca: {
    labels: {
      'age-18': 'En fer 18 anys',
      'age-19': 'En fer 19 anys',
      'first-100-games': 'Primers 100 partits',
      'first-150-games': 'Primers 150 partits',
      '50-goal-contributions': '50 participacions en gols',
    },
    age: 'Edat', open: 'Veure la comparació completa',
    threshold: 'Partits fins a sumar 50 gols i assistències',
    note: 'Comptem el partit sencer en què cada jugador va arribar a les 50 participacions o les va superar. Diversos gols o assistències en aquell partit poden fer que el total superi els 50.',
    age18: (y, m, r) => `En fer 18 anys, Yamal ja havia jugat ${y.games} partits, Ronaldo ${r.games} i Messi només ${m.games}. Aquesta diferència de minuts és important a l’hora de comparar les xifres.`,
    age19: (y, m, r) => `Yamal va fer 19 anys amb ${y.goals} gols i ${y.assists} assistències. A la mateixa edat, Messi havia participat en ${m.ga} gols en ${m.games} partits i Ronaldo en ${r.ga} en ${r.games}.`,
    first100: (y, m, r) => `En els primers 100 partits, Messi va marcar ${m.goals} gols i Yamal ${y.goals}. Amb les assistències, la distància es va reduir: ${m.ga} participacions per a Messi, ${y.ga} per a Yamal i ${r.ga} per a Ronaldo.`,
    tied: (y, m, r) => `Empat a ${y.ga} entre gols i assistències. Messi va marcar ${m.goals - y.goals} gols més, però Yamal va fer exactament ${m.goals - y.goals} assistències més. Ronaldo va participar en ${r.ga} gols en els seus primers 150 partits.`,
    first150: (y, m, r) => `Després de 150 partits, Yamal sumava ${y.ga} gols i assistències, Messi ${m.ga} i Ronaldo ${r.ga}. Els minuts mostren el temps de joc de cadascú.`,
    fifty: (y, m, r, age) => `Messi va arribar a les 50 participacions en gols en ${m.games} partits, Yamal en ${y.games} i Ronaldo en ${r.games}. Yamal tenia ${age} quan ho va aconseguir.`,
  },
} satisfies Record<SiteLanguage, {
  labels: Record<StorySlug, string>; age: string; open: string; threshold: string; note: string;
  age18: StoryTemplate; age19: StoryTemplate; first100: StoryTemplate;
  first150: StoryTemplate; tied: StoryTemplate; fifty: StoryTemplate;
}>;

export function storyPost(story: ComparisonStory, locale: SiteLanguage) {
  const t = storyCopy[locale];
  const headline = story.mode === 'threshold' ? t.threshold : t.labels[story.slug] + ' · ' + names[locale].ga;
  const totals = story.entries.map(e => labels[e.player].name + ' ' + e.value).join(' / ');
  const caption = [headline, totals, teams(locale, 'both').all].join('\n');
  return { caption, url: shareUrl(storyPath(story.slug, locale), new URLSearchParams({ utm_content: 'finding' })) };
}

export function storySummary(story: ComparisonStory, locale: SiteLanguage) {
  const t = storyCopy[locale];
  const [y, m, r] = story.entries;
  switch (story.slug) {
    case 'age-18': return t.age18(y, m, r);
    case 'age-19': return t.age19(y, m, r);
    case 'first-100-games': return t.first100(y, m, r);
    case 'first-150-games': return y.ga === m.ga && m.goals > y.goals ? t.tied(y, m, r) : t.first150(y, m, r);
    case '50-goal-contributions': return t.fifty(y, m, r, ageLabel(y.age, locale));
  }
}

export function storyDetail(story: ComparisonStory, locale: SiteLanguage) {
  const [y, m, r] = story.entries;
  switch (story.slug) {
    case 'age-18': return {
      en: `Yamal already had ${y.previousGa} goal contributions in ${y.previousGames} games on his 17th birthday. He added ${y.added} over the next year. Messi and Ronaldo both made their senior debuts during that same year of their lives.`,
      es: `Al cumplir 17 años, Yamal ya sumaba ${y.previousGa} participaciones de gol en ${y.previousGames} partidos. Añadió ${y.added} en el año siguiente. Messi y Ronaldo debutaron en el fútbol profesional a esa edad.`,
      fr: `À 17 ans, Yamal comptait déjà ${y.previousGa} contributions en ${y.previousGames} matchs. Il en a ajouté ${y.added} en un an. Messi et Ronaldo ont tous deux débuté en équipe première à 17 ans.`,
      pt: `Aos 17 anos, Yamal já somava ${y.previousGa} participações em gols em ${y.previousGames} jogos. Foram mais ${y.added} no ano seguinte. Messi e Ronaldo estrearam na equipe principal aos 17 anos.`,
      ca: `En fer 17 anys, Yamal ja sumava ${y.previousGa} participacions en gols en ${y.previousGames} partits. En va afegir ${y.added} l’any següent. Messi i Ronaldo van debutar amb el primer equip als 17 anys.`,
    }[locale];
    case 'age-19': return {
      en: `Count only the year between each player’s 18th and 19th birthdays and the totals change to ${y.added} goals and assists for Yamal, ${m.added} for Messi and ${r.added} for Ronaldo.`,
      es: `Si contamos solo el año entre los 18 y los 19 de cada jugador, Yamal sumó ${y.added} goles y asistencias, Messi ${m.added} y Ronaldo ${r.added}.`,
      fr: `Entre leurs 18 et 19 ans, Yamal a cumulé ${y.added} buts et passes décisives, Messi ${m.added} et Ronaldo ${r.added}.`,
      pt: `Contando apenas o período entre os 18 e os 19 anos, Yamal somou ${y.added} gols e assistências, Messi ${m.added} e Ronaldo ${r.added}.`,
      ca: `Si comptem només l’any entre els 18 i els 19 de cadascú, Yamal va sumar ${y.added} gols i assistències, Messi ${m.added} i Ronaldo ${r.added}.`,
    }[locale];
    case 'first-100-games':
    case 'first-150-games': {
      const range = (y.previousGames + 1) + '–' + y.games;
      return {
        en: `At game ${y.previousGames}, Messi had ${m.previousGa} goals and assists to Yamal’s ${y.previousGa}. In games ${range}, Yamal added ${y.added}, Messi ${m.added} and Ronaldo ${r.added}.`,
        es: `Tras ${y.previousGames} partidos, Messi sumaba ${m.previousGa} goles y asistencias y Yamal ${y.previousGa}. En los partidos ${range}, Yamal añadió ${y.added}, Messi ${m.added} y Ronaldo ${r.added}.`,
        fr: `Après ${y.previousGames} matchs, Messi totalisait ${m.previousGa} buts et passes décisives contre ${y.previousGa} pour Yamal. Sur les matchs ${range}, Yamal en a ajouté ${y.added}, Messi ${m.added} et Ronaldo ${r.added}.`,
        pt: `Após ${y.previousGames} jogos, Messi tinha ${m.previousGa} gols e assistências contra ${y.previousGa} de Yamal. Nos jogos ${range}, Yamal somou mais ${y.added}, Messi ${m.added} e Ronaldo ${r.added}.`,
        ca: `Després de ${y.previousGames} partits, Messi sumava ${m.previousGa} gols i assistències i Yamal ${y.previousGa}. En els partits ${range}, Yamal en va afegir ${y.added}, Messi ${m.added} i Ronaldo ${r.added}.`,
      }[locale];
    }
    case '50-goal-contributions': return {
      en: `The order was different at 25 contributions. Yamal got there in ${y.previousGames} games, Messi in ${m.previousGames} and Ronaldo in ${r.previousGames}.`,
      es: `El orden era distinto al llegar a 25 participaciones: Yamal necesitó ${y.previousGames} partidos, Messi ${m.previousGames} y Ronaldo ${r.previousGames}.`,
      fr: `L’ordre était différent à 25 contributions : Yamal a mis ${y.previousGames} matchs, Messi ${m.previousGames} et Ronaldo ${r.previousGames}.`,
      pt: `A ordem era diferente na marca de 25 participações: Yamal precisou de ${y.previousGames} jogos, Messi de ${m.previousGames} e Ronaldo de ${r.previousGames}.`,
      ca: `L’ordre era diferent en arribar a 25 participacions: Yamal va necessitar ${y.previousGames} partits, Messi ${m.previousGames} i Ronaldo ${r.previousGames}.`,
    }[locale];
  }
}
