import type { RecordFixture, RecordTeam } from '../lib/recordMilestones';

type Ceremony = { kind: 'award'; date: string; label: string };

export type Milestone = {
  title: string;
  event: RecordFixture | Ceremony;
  sourceUrl: string;
  feature?: string;
};

type RecordGroup = { id: string; title: string; entries: readonly Milestone[] };

const fixtureFor = (team: RecordTeam) =>
  (date: string, competition: string, opponent: string, displayOpponent = opponent): RecordFixture =>
    ({ kind: 'fixture', date, team, competition, opponent, displayOpponent });

const barca = fixtureFor('Barcelona');
const spain = fixtureFor('Spain');
const liga = (date: string, opponent: string, label?: string) => barca(date, 'La Liga', opponent, label);
const champions = (date: string, opponent: string, label?: string) => barca(date, 'Champions Lg', opponent, label);
const euro = (date: string, opponent: string) => spain(date, 'UEFA Euro', opponent);
const award = (date: string, label: string): Ceremony => ({ kind: 'award', date, label });

const antwerpDebut = champions('2023-09-19', 'Antwerp', 'Royal Antwerp');
const interSemiFinal = champions('2025-04-30', 'Inter', 'Inter Milan');
const spainDebut = spain('2023-09-08', 'UEFA Euro Qualifying', 'Georgia');
const euroDebut = euro('2024-06-15', 'Croatia');
const euroSemiFinal = euro('2024-07-09', 'France');
const euroFinal = euro('2024-07-14', 'England');
const spainBrace = spain('2025-06-05', 'UEFA Nations League', 'France');
const worldCupFinal = spain('2026-07-19', 'FIFA World Cup', 'Argentina');

const barcaRecords = 'https://www.fcbarcelona.com/en/football/first-team/news/4032517/all-lamine-yamals-records';
const uefaRecords = 'https://www.uefa.com/uefachampionsleague/news/0299-1da96484ee13-427fe7a11603-1000--lamine-yamal-barcelona-and-spain-star-s-champions-league-/';
const euroRecords = 'https://www.uefa.com/uefaeuro/history/news/028f-1b593529fcc2-02d376d78144-1000--lamine-yamal-s-record-breaking-euro-spain-prodigy-wins-f/';
const nationsLeagueScorers = 'https://www.uefa.com/uefanationsleague/news/0293-1c4eeca3de80-278475c44bf3-1000--youngest-nations-league-scorers-konstantinos-karetsas-la/';
const worldCupRecords = 'https://www.fcbarcelona.com/en/football/first-team/news/4538847/lamine-yamal-does-it-again';
const ballonRankings = 'https://ballondor.com/news/posts/neither-messi-nor-cristiano-lamine-yamal-achieved-an-unprecedented-feat-at-the-ballon-dor';

export const recordGroups: readonly RecordGroup[] = [
  {
    id: 'la-liga',
    title: 'La Liga',
    entries: [
      { title: 'Youngest Barcelona league debutant', event: liga('2023-04-29', 'Betis', 'Real Betis'), sourceUrl: uefaRecords },
      { title: 'Youngest La Liga starter this century', event: liga('2023-08-20', 'Cadiz', 'Cádiz'), sourceUrl: barcaRecords },
      { title: 'Youngest player to assist in La Liga this century', event: liga('2023-08-27', 'Villarreal'), sourceUrl: barcaRecords },
      { title: 'Youngest La Liga goalscorer', event: liga('2023-10-08', 'Granada'), feature: 'La Liga', sourceUrl: uefaRecords },
      { title: 'Youngest player to score twice in a La Liga match', event: liga('2024-02-11', 'Granada'), sourceUrl: barcaRecords },
      { title: 'First player to score three La Liga goals before turning 17', event: liga('2024-02-11', 'Granada'), sourceUrl: barcaRecords },
      { title: 'Youngest Barcelona player to reach 50 appearances', event: liga('2024-05-19', 'Rayo Vallecano'), sourceUrl: barcaRecords },
      {
        title: '100 senior appearances for club and country',
        event: liga('2025-02-17', 'Rayo Vallecano'),
        sourceUrl: 'https://www.fcbarcelona.es/es/futbol/primer-equipo/noticias/4217141/lamine-yamal-llega-a-los-100-partidos-como-profesional/featured',
      },
      {
        title: 'Youngest player to reach 50 La Liga wins',
        event: liga('2025-04-22', 'Mallorca'),
        sourceUrl: 'https://www.besoccer.com/new/lamine-yamal-becomes-youngest-player-to-reach-50-la-liga-wins-1356308',
      },
      {
        title: 'Youngest player to win 100 matches for Barcelona',
        event: liga('2026-02-22', 'Levante'),
        sourceUrl: 'https://www.fcbarcelona.com/en/news/4455205/lamine-yamal-has-100-wins-with-barca',
      },
      {
        title: 'First Barcelona hat-trick',
        event: liga('2026-02-28', 'Villarreal'),
        sourceUrl: 'https://www.fcbarcelona.com/en/football/first-team/news/4459479/first-hat-trick-for-lamine-yamal-with-barca',
      },
      {
        title: 'Youngest player to reach 100 La Liga appearances',
        event: liga('2026-04-11', 'Espanyol'),
        sourceUrl: 'https://www.guinnessworldrecords.com/world-records/783801-youngest-football-soccer-player-to-make-100-appearances-in-la-liga',
      },
      {
        title: 'Youngest player to score 50 goals for Barcelona',
        event: liga('2026-08-31', 'Rayo Vallecano'),
        sourceUrl: 'https://www.fcbarcelona.com/en/football/first-team/news/4569759/lamine-yamal-reaches-50-goals-for-fc-barcelona-with-a-work-of-art',
      },
    ],
  },
  {
    id: 'champions-league',
    title: 'Champions League',
    entries: [
      { title: 'Youngest Barcelona player to debut in the Champions League', event: antwerpDebut, sourceUrl: barcaRecords },
      { title: 'Youngest Champions League starter', event: champions('2023-10-04', 'Porto'), sourceUrl: uefaRecords },
      { title: 'Youngest player to assist in the Champions League', event: champions('2023-12-13', 'Antwerp', 'Royal Antwerp'), sourceUrl: barcaRecords },
      { title: 'Youngest knockout player at the time', event: champions('2024-02-21', 'Napoli'), sourceUrl: uefaRecords },
      {
        title: 'Youngest quarter-finalist at the time',
        event: champions('2024-04-10', 'Paris S-G', 'Paris Saint-Germain'),
        sourceUrl: 'https://www.uefa.com/uefachampionsleague/news/02a4-2055b966da08-a527e81b0d57-1000--sporting-cp-0-1-arsenal-highlights-kai-havertz-scores-late-/',
      },
      { title: 'Youngest player to reach 10 Champions League appearances', event: champions('2024-04-16', 'Paris S-G', 'Paris Saint-Germain'), sourceUrl: uefaRecords },
      { title: 'Youngest player to score and assist in the same Champions League match', event: champions('2025-03-11', 'Benfica'), sourceUrl: uefaRecords },
      { title: 'Youngest player to reach 20 Champions League appearances', event: champions('2025-04-09', 'Dortmund', 'Borussia Dortmund'), sourceUrl: uefaRecords },
      { title: 'Youngest Barcelona player to reach 100 appearances', event: interSemiFinal, sourceUrl: uefaRecords },
      { title: 'Youngest Champions League semi-final scorer', event: interSemiFinal, feature: 'Champions League', sourceUrl: uefaRecords },
      {
        title: 'Most Champions League goals before turning 18 (5)',
        event: interSemiFinal,
        sourceUrl: 'https://www.uefa.com/uefachampionsleague/news/02a1-1fa9bc9c0c06-600016927519-1000--who-has-scored-the-most-champions-league-goals-at-the-age-/',
      },
      { title: 'Youngest player to reach 25 Champions League appearances', event: champions('2025-10-21', 'Olympiacos'), sourceUrl: uefaRecords },
      { title: 'Youngest player to reach 30 Champions League appearances', event: champions('2026-03-10', 'Newcastle', 'Newcastle United'), sourceUrl: uefaRecords },
      { title: 'Most Champions League goals before turning 19 (11)', event: champions('2026-04-14', 'Atletico Madrid', 'Atlético Madrid'), sourceUrl: uefaRecords },
      {
        title: 'Youngest player to wear the Barcelona captain’s armband',
        event: champions('2026-09-09', 'Feyenoord'),
        sourceUrl: 'https://www.thestar.com.my/sport/football/2026/09/10/soccer-lamine-yamal-becomes-barcelona039s-youngest-captain-at-19',
      },
      { title: 'Broke the teenage Champions League scoring record with his 14th goal', event: champions('2026-11-03', 'Aston Villa'), sourceUrl: uefaRecords },
    ],
  },
  {
    id: 'spain',
    title: 'Spain',
    entries: [
      { title: 'Youngest player to debut for Spain', event: spainDebut, sourceUrl: barcaRecords },
      { title: 'Youngest player to score for Spain', event: spainDebut, sourceUrl: barcaRecords },
      { title: 'Youngest goalscorer in EURO qualifying', event: spainDebut, sourceUrl: euroRecords },
      { title: 'Youngest player to appear at a EURO', event: euroDebut, sourceUrl: euroRecords },
      { title: 'Youngest player to assist at a EURO', event: euroDebut, sourceUrl: barcaRecords },
      { title: 'Youngest player to appear in a EURO knockout match', event: euro('2024-06-30', 'Georgia'), sourceUrl: uefaRecords },
      { title: 'Youngest player to appear in a EURO semi-final', event: euroSemiFinal, sourceUrl: euroRecords },
      { title: 'Youngest EURO goalscorer', event: euroSemiFinal, sourceUrl: euroRecords },
      { title: 'Youngest player to appear in a EURO final', event: euroFinal, sourceUrl: euroRecords },
      { title: 'Youngest EURO winner', event: euroFinal, sourceUrl: uefaRecords },
      {
        title: 'Youngest player to represent Spain in the Nations League',
        event: spain('2024-09-05', 'UEFA Nations League', 'Serbia'),
        sourceUrl: 'https://www.uefa.com/uefanationsleague/news/0293-1c4eecb928c3-2c6f8a50adf8-1000--youngest-nations-league-players-patrik-kristal-lamine-yam/',
      },
      { title: 'Youngest Spain goalscorer in the Nations League', event: spain('2025-03-23', 'UEFA Nations League', 'Netherlands'), sourceUrl: nationsLeagueScorers },
      { title: 'Youngest player to score twice in a match for Spain', event: spainBrace, sourceUrl: barcaRecords },
      { title: 'Youngest Nations League semi-final scorer', event: spainBrace, sourceUrl: nationsLeagueScorers },
      {
        title: 'Second-youngest to score at both a World Cup and a continental championship',
        event: spain('2026-06-21', 'FIFA World Cup', 'Saudi Arabia'),
        sourceUrl: 'https://rfef.es/es/noticias/cronica-espana-arabia-saudi',
      },
      { title: 'Third-youngest player in a World Cup final', event: worldCupFinal, sourceUrl: worldCupRecords },
      { title: 'Youngest winner of both the EURO and World Cup', event: worldCupFinal, feature: 'Spain', sourceUrl: worldCupRecords },
    ],
  },
  {
    id: 'other',
    title: 'Other milestones',
    entries: [
      { title: 'Youngest player to appear in El Clásico', event: liga('2023-10-28', 'Real Madrid'), sourceUrl: barcaRecords },
      {
        title: 'Youngest player on the Golden Boy podium',
        event: award('2023-11-17', '2023 Golden Boy results'),
        sourceUrl: 'https://www.tuttosport.com/news/calcio/golden-boy/2023/11/17-117100056/lamine_yamal_the_youngest_2023',
      },
      { title: 'Youngest Spanish Super Cup debutant and scorer', event: barca('2024-01-11', 'Supercopa de Espana', 'Osasuna'), sourceUrl: barcaRecords },
      { title: 'Youngest Copa del Rey goalscorer this century', event: barca('2024-01-24', 'Copa del Rey', 'Athletic Club'), sourceUrl: barcaRecords },
      {
        title: 'Youngest Ballon d’Or nominee',
        event: award('2024-09-04', '2024 Ballon d’Or shortlist'),
        sourceUrl: 'https://www.guinnessworldrecords.com/world-records/544685-youngest-player-nominated-for-the-fifa-ballon-dor',
      },
      { title: 'Youngest goalscorer in El Clásico', event: liga('2024-10-26', 'Real Madrid'), sourceUrl: barcaRecords },
      { title: 'Eighth place in the 2024 Ballon d’Or', event: award('2024-10-28', '2024 Ballon d’Or'), sourceUrl: ballonRankings },
      {
        title: 'First Kopa Trophy',
        event: award('2024-10-28', '2024 Ballon d’Or'),
        sourceUrl: 'https://www.uefa.com/uefachampionsleague/news/0292-1c33a241e188-e485fbac299d-1000--lamine-yamal-wins-2024-kopa-trophy/',
      },
      {
        title: 'Youngest Golden Boy winner',
        event: award('2024-11-27', '2024 Golden Boy results'),
        sourceUrl: 'https://www.tuttosport.com/news/calcio/golden-boy/2024/11/28-135857202/lamine_yamal_golden_boy_un_sogno_',
      },
      { title: 'Youngest Ballon d’Or runner-up', event: award('2025-09-22', '2025 Ballon d’Or'), sourceUrl: ballonRankings },
      {
        title: 'First player to win the Kopa Trophy twice',
        event: award('2025-09-22', '2025 Ballon d’Or'),
        sourceUrl: 'https://www.fcbarcelona.com/en/football/first-team/news/4367534/lamine-yamal-retains-kopa-trophy',
      },
      {
        title: 'Youngest player in the FIFPRO Men’s World 11',
        event: award('2025-11-03', '2025 FIFPRO World 11'),
        sourceUrl: 'https://www.fifpro.org/en/articles/2025/11/2025-fifpro-world-11-winners-revealed',
      },
      {
        title: 'First player to top the NXGN teenage rankings three years in a row',
        event: award('2026-03-24', '2026 NXGN rankings'),
        sourceUrl: 'https://www.goal.com/en-ca/lists/nxgn-2026-barcelona-lamine-yamal-sydney-schertenleib-football-best-teenage-wonderkids/blt4fd141713601c620',
      },
      {
        title: 'First Laureus Young Sportsperson of the Year',
        event: award('2026-04-20', '2026 Laureus Awards'),
        sourceUrl: 'https://www.fcbarcelona.com/en/football/first-team/news/4490538/lamine-yamal-laureus-young-sportsperson-of-the-year',
      },
      { title: 'First player with two Ballon d’Or podiums before turning 20', event: award('2026-10-26', '2026 Ballon d’Or · third'), sourceUrl: ballonRankings },
      {
        title: 'Third straight Ballon d’Or award for young players',
        event: award('2026-10-26', '2026 Young Talent of the Year'),
        sourceUrl: 'https://ballondor.com/live/follow-the-ballon-dor-2026-ceremony-and-rankings-live',
      },
      {
        title: 'First player named twice in the FIFPRO Men’s World 11 before turning 20',
        event: award('2026-11-09', '2026 FIFPRO World 11'),
        sourceUrl: 'https://www.fifpro.org/en/articles/2026/11/who-is-in-the-2026-fifpro-mens-world-11',
      },
    ],
  },
];
