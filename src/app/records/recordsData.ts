import type { RecordFixture, RecordTeam } from '../lib/recordMilestones';

type Ceremony = { kind: 'award'; date: string; label: string };

export type Milestone = {
  title: string;
  event: RecordFixture | Ceremony;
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

export const recordGroups: readonly RecordGroup[] = [
  {
    id: 'la-liga',
    title: 'La Liga',
    entries: [
      { title: 'Youngest Barcelona league debutant', event: liga('2023-04-29', 'Betis', 'Real Betis') },
      { title: 'Youngest La Liga starter this century', event: liga('2023-08-20', 'Cadiz', 'Cádiz') },
      { title: 'Youngest player to assist in La Liga this century', event: liga('2023-08-27', 'Villarreal') },
      { title: 'Youngest La Liga goalscorer', event: liga('2023-10-08', 'Granada'), feature: 'La Liga' },
      { title: 'Youngest player to score twice in a La Liga match', event: liga('2024-02-11', 'Granada') },
      { title: 'Youngest Barcelona player to reach 50 appearances', event: liga('2024-05-19', 'Rayo Vallecano') },
      { title: '100 senior appearances for club and country', event: liga('2025-02-17', 'Rayo Vallecano') },
      { title: '50th La Liga win', event: liga('2025-04-22', 'Mallorca') },
    ],
  },
  {
    id: 'champions-league',
    title: 'Champions League',
    entries: [
      { title: 'Youngest Barcelona player to debut in the Champions League', event: antwerpDebut },
      { title: 'Youngest Champions League starter', event: champions('2023-10-04', 'Porto') },
      { title: 'Youngest player to assist in the Champions League', event: champions('2023-12-13', 'Antwerp', 'Royal Antwerp') },
      { title: 'Youngest player to appear in the knockout stage', event: champions('2024-02-21', 'Napoli') },
      { title: 'Youngest player to appear in a quarter-final', event: champions('2024-04-10', 'Paris S-G', 'Paris Saint-Germain') },
      { title: 'Youngest player to reach 10 Champions League appearances', event: champions('2024-04-16', 'Paris S-G', 'Paris Saint-Germain') },
      { title: 'Youngest player to score and assist in the same match', event: champions('2025-03-11', 'Benfica') },
      { title: 'Youngest player to reach 20 Champions League appearances', event: champions('2025-04-09', 'Dortmund', 'Borussia Dortmund') },
      { title: 'Youngest Barcelona player to reach 100 appearances', event: interSemiFinal },
      { title: 'Youngest Champions League semi-final scorer', event: interSemiFinal, feature: 'Champions League' },
    ],
  },
  {
    id: 'spain',
    title: 'Spain',
    entries: [
      { title: 'Youngest player to debut for Spain', event: spainDebut },
      { title: 'Youngest player to score for Spain', event: spainDebut },
      { title: 'Youngest player to appear at a EURO', event: euroDebut },
      { title: 'Youngest player to assist at a EURO', event: euroDebut },
      { title: 'Youngest player to appear in a EURO knockout match', event: euro('2024-06-30', 'Georgia') },
      { title: 'Youngest player to appear in a EURO semi-final', event: euroSemiFinal },
      { title: 'Youngest EURO goalscorer', event: euroSemiFinal },
      { title: 'Youngest player to appear in a EURO final', event: euroFinal },
      { title: 'Youngest winner of a major international tournament', event: euroFinal },
      { title: 'Youngest Spain goalscorer in the Nations League', event: spain('2025-03-23', 'UEFA Nations League', 'Netherlands') },
      { title: 'Youngest winner of both the EURO and World Cup', event: spain('2026-07-19', 'FIFA World Cup', 'Argentina'), feature: 'Spain' },
    ],
  },
  {
    id: 'other',
    title: 'Other milestones',
    entries: [
      { title: 'Youngest player to appear in El Clásico', event: liga('2023-10-28', 'Real Madrid') },
      { title: 'Youngest Spanish Super Cup debutant and scorer', event: barca('2024-01-11', 'Supercopa de Espana', 'Osasuna') },
      { title: 'Youngest Copa del Rey goalscorer this century', event: barca('2024-01-24', 'Copa del Rey', 'Athletic Club') },
      { title: 'First Ballon d’Or nomination', event: award('2024-09-04', '2024 Ballon d’Or shortlist') },
      { title: 'Youngest goalscorer in El Clásico', event: liga('2024-10-26', 'Real Madrid') },
      { title: 'Eighth place in the 2024 Ballon d’Or', event: award('2024-10-28', '2024 Ballon d’Or') },
      { title: 'First Kopa Trophy', event: award('2024-10-28', '2024 Ballon d’Or') },
    ],
  },
];
