import { roundName } from '../localizedGames/round.ts';
import { knockoutStage } from './bigGames.ts';
import { contributionLog } from './clutch.ts';
import { competitionName } from './footballNames.ts';
import { comboReport } from './goalCombinations.ts';
import { roundEs } from './locale.ts';
import { onOffReport } from './onOff.ts';
import type { MatchDetail } from './queries/getMatchDetail';
import type { MatchLogRow } from './queries/getMatchLog';
import { recordAge } from './recordMilestones.ts';
import { shotReport, type ShotPoint } from './shotMap.ts';
import { languageTag, type SiteLanguage } from './siteLanguages.ts';

export type StoryMatch = MatchLogRow & Pick<MatchDetail, 'start' | 'shots_total'>;
type Contribution = NonNullable<ReturnType<typeof contributionLog>>[number];

export function matchCompetition(match: Pick<MatchLogRow, 'competition' | 'round'>, lang: SiteLanguage) {
  if (!match.competition) return '';
  const competition = competitionName(match.competition, lang);
  const stage = knockoutStage(match);
  if (!stage) return competition;
  if (lang === 'en') return competition + ' ' + stage.toLowerCase();
  const round = lang === 'es' ? roundEs(stage) : roundName(stage, lang);
  return round ? competition + ' · ' + round : competition;
}

const scoring = {
  en: {
    level: 'the go-ahead goal', first: 'the opening goal', equalizer: 'the equaliser',
    narrow: 'a goal that cut the deficit', ahead: 'another goal',
  },
  es: {
    level: 'el gol de la ventaja', first: 'el primer gol', equalizer: 'el gol del empate',
    narrow: 'el gol que recortó distancias', ahead: 'el gol que amplió la ventaja',
  },
  fr: {
    level: 'le but qui a donné l’avantage à son équipe', first: 'le premier but', equalizer: 'le but égalisateur',
    narrow: 'le but qui a réduit l’écart', ahead: 'le but qui a creusé l’écart',
  },
  pt: {
    level: 'o gol que colocou o time na frente', first: 'o primeiro gol', equalizer: 'o gol de empate',
    narrow: 'o gol que diminuiu a diferença', ahead: 'o gol que ampliou a vantagem',
  },
  ca: {
    level: 'el gol que va avançar el seu equip', first: 'el primer gol', equalizer: 'el gol de l’empat',
    narrow: 'el gol que va escurçar distàncies', ahead: 'el gol que va ampliar l’avantatge',
  },
};

function contributionText(event: Contribution, partner: string | null, first: boolean, lang: SiteLanguage) {
  const player = first ? 'Lamine Yamal' : 'Yamal';
  const subject = first ? player : 'He';
  const goal = scoring[lang][event.after === '1–0' ? 'first' : event.impact];
  const { clock, after } = event;
  if (event.kind === 'assist') {
    return {
      en: event.impact === 'ahead' && partner ? `${subject} set up ${partner} to make it ${after} at ${clock}.`
        : `${subject} ${partner ? 'set up ' + partner + ' for' : 'assisted'} ${goal} at ${clock} (${after}).`,
      es: `${player} ${partner ? 'asistió a ' + partner + ' en' : 'dio la asistencia para'} ${goal} (${clock}, ${after}).`,
      fr: `${player} a délivré la passe décisive${partner ? ' à ' + partner : ''} pour ${goal} (${clock}, ${after}).`,
      pt: `${player} deu a assistência${partner ? ' para ' + partner : ''} no lance que originou ${goal} (${clock}, ${after}).`,
      ca: `${player} va donar l’assistència${partner ? ' a ' + partner : ''} en ${goal} (${clock}, ${after}).`,
    }[lang];
  }
  const action = event.impact === 'ahead' ? `made it ${after} at ${clock}` : `scored ${goal} at ${clock} (${after})`;
  return {
    en: `${subject} ${action}${partner ? ' from a pass by ' + partner : ''}.`,
    es: `${player} marcó ${goal} en el ${clock} (${after})${partner ? ' a pase de ' + partner : ''}.`,
    fr: `${player} a inscrit ${goal} (${clock}, ${after})${partner ? ' sur une passe de ' + partner : ''}.`,
    pt: `${player} marcou ${goal} (${clock}, ${after})${partner ? ' após passe de ' + partner : ''}.`,
    ca: `${player} va marcar ${goal} al ${clock} (${after})${partner ? ' a passada de ' + partner : ''}.`,
  }[lang];
}

const attempts = {
  en: { left: 'left-footed shot', right: 'right-footed shot', head: 'header',
    saved: 'was saved', blocked: 'was blocked', miss: 'missed the target', post: 'hit the woodwork' },
  es: { left: 'remate con la izquierda', right: 'remate con la derecha', head: 'cabezazo',
    saved: 'fue detenido', blocked: 'fue bloqueado', miss: 'se fue fuera', post: 'dio en la madera' },
  fr: { left: 'la frappe du gauche', right: 'la frappe du droit', head: 'la tête',
    saved: 'a été repoussée', blocked: 'a été contrée', miss: 'est passée hors cadre', post: 'a touché les montants' },
  pt: { left: 'chute de esquerda', right: 'chute de direita', head: 'cabeceio',
    saved: 'foi defendido', blocked: 'foi bloqueado', miss: 'foi para fora', post: 'acertou a trave' },
  ca: { left: 'xut amb l’esquerra', right: 'xut amb la dreta', head: 'cop de cap',
    saved: 'va ser aturat', blocked: 'va ser blocat', miss: 'va anar fora', post: 'va tocar el pal' },
};

function shotText(shot: ShotPoint, lang: SiteLanguage) {
  if (shot.result === 'goal') return null;
  const part = attempts[lang][shot.part];
  const result = attempts[lang][shot.result];
  const xg = shot.xg.toLocaleString(languageTag[lang], { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const line = {
    en: `Lamine Yamal’s ${part} at ${shot.minute} ${result}`,
    es: `El ${part} de Lamine Yamal en el ${shot.minute} ${result}`,
    fr: `À ${shot.minute}, ${part} de Lamine Yamal ${result}`,
    pt: `O ${part} de Lamine Yamal aos ${shot.minute} ${result}`,
    ca: `El ${part} de Lamine Yamal al ${shot.minute} ${result}`,
  }[lang];
  return `${line} (${xg} xG, ${shot.provider}).`;
}

function substitutionText(clock: string, score: string, sub: boolean, lang: SiteLanguage, first: boolean) {
  const name = first ? 'Lamine Yamal' : 'Yamal';
  return {
    en: `${first ? name : 'He'} ${sub ? 'came on' : 'went off'} at ${clock} with the score at ${score}.`,
    es: `${name} ${sub ? 'entró en el campo' : 'fue sustituido'} en el ${clock} con el marcador en ${score}.`,
    fr: `${name} ${sub ? 'est entré en jeu' : 'a quitté le terrain'} à ${clock} sur le score de ${score}.`,
    pt: `${name} ${sub ? 'entrou em campo' : 'foi substituído'} aos ${clock} com o placar em ${score}.`,
    ca: `${name} ${sub ? 'va entrar al camp' : 'va ser substituït'} al ${clock} amb el marcador en ${score}.`,
  }[lang];
}

// The same evidence checks as the dedicated score-state, partnership and shot reports.
// Never match ESPN and FotMob event IDs: only the ESPN assist log shares the sequence IDs.
export function matchStory(match: StoryMatch, lang: SiteLanguage): string[] {
  const events = contributionLog(match);
  if (!events) return [];
  const query = new URLSearchParams();
  const game = onOffReport([match], query).visible[0];
  const lines: string[] = [];
  if (events.length) {
    const partners = comboReport([match], query).goals;
    for (const event of events) {
      const partner = partners.find(g => g.direction === 'from-yamal'
        ? event.kind === 'assist' && g.event === event.id
        : event.kind === 'goal' && g.score === event.after && !g.disputed);
      lines.push(contributionText(event, partner?.name ?? null, !lines.length, lang));
    }
    if (events.length > 1 || !match.start) return lines;
  }

  if (!game || match.start === null || match.start !== (game.entry === null)) return lines;
  if (!lines.length) {
    const shots = shotReport([match], query);
    if (shots.covered && (match.shots_total === null || match.shots_total === shots.visible.length)) {
      const chance = shots.visible.filter(s => Number.isFinite(s.xg)).sort((a, b) => b.xg - a.xg)[0];
      const shot = chance && shotText(chance, lang);
      if (shot) lines.push(shot);
      if (!game.clock && !shots.visible.length) return fullMatch(match.date, lang);
    }
  }
  if (game.clock) {
    const sub = game.entry !== null;
    const segment = sub ? game.off : game.on;
    const change = substitutionText(game.clock, segment.scored + '–' + segment.conceded, sub, lang, sub || !lines.length);
    if (sub) lines.unshift(change);
    else lines.push(change);
  }
  return lines;
}

function fullMatch(date: string, lang: SiteLanguage) {
  const { years } = recordAge(date);
  return [{
    en: `At ${years}, Lamine Yamal played the full match without attempting a shot.`,
    es: `Con ${years} años, Lamine Yamal disputó el partido completo sin rematar.`,
    fr: `À ${years} ans, Lamine Yamal a joué toute la rencontre sans tenter de tir.`,
    pt: `Aos ${years} anos, Lamine Yamal disputou a partida inteira sem finalizar.`,
    ca: `Amb ${years} anys, Lamine Yamal va jugar tot el partit sense rematar.`,
  }[lang]];
}
