import { normalizeOpponentName, opponentSearchNames } from '../lib/opponents.ts';

const CLUBS = [
  'Albacete', 'Almeria', 'Antwerp', 'Aston Villa', 'Atalanta', 'Athletic Club', 'Atletico Madrid',
  'Barcelona', 'Bayern Munich', 'Benfica', 'Betis', 'Cadiz', 'Celta Vigo', 'Chelsea', 'Club Brugge',
  'Deportivo Alaves', 'Deportivo Coruna', 'Dortmund', 'Elche', 'Espanyol', 'FC Copenhagen',
  'Feyenoord', 'Frankfurt', 'Galatasaray', 'Getafe', 'Girona', 'Granada', 'Guadalajara', 'Inter',
  'Las Palmas', 'Leganes', 'Levante', 'Mallorca', 'Monaco', 'Napoli', 'Newcastle', 'Olympiacos',
  'Osasuna', 'Paris S-G', 'Porto', 'R. Racing Club', 'Rayo Vallecano', 'Real Madrid', 'Real Oviedo',
  'Real Sociedad', 'Real Zaragoza', 'Red Star', 'Sevilla', 'Shaktar', 'Valencia', 'Valladolid',
  'Villarreal', 'Young Boys',
];

const COUNTRIES = [
  'Albania', 'Argentina', 'Austria', 'Belgium', 'Brazil', 'Bulgaria', 'Cape Verde', 'Colombia',
  'Croatia', 'Cyprus', 'Czechia', 'Denmark', 'Egypt', 'England', 'France', 'Georgia', 'Germany',
  'Italy', 'Netherlands', 'Northern Ireland', 'Portugal', 'Saudi Arabia', 'Serbia', 'Switzerland',
  'Turkey', 'Uruguay',
];

const CREST_FILES = new Map([['spain', '/spain.png']]);
function registerTeams(teams: string[], type: 'Club' | 'International') {
  for (const team of teams) {
    const file = normalizeOpponentName(team).replaceAll('.', '').replaceAll(' ', '-');
    for (const alias of opponentSearchNames(team, type)) {
      CREST_FILES.set(alias, `/crests/${file}.png`);
    }
  }
}

registerTeams(CLUBS, 'Club');
registerTeams(COUNTRIES, 'International');

const ALIASES = new Map(Object.entries({
  'fc barcelona': 'barcelona',
  'deportivo de la coruna': 'deportivo coruna',
  'racing santander': 'r. racing club',
  'racing de santander': 'r. racing club',
  'shakhtar donetsk': 'shaktar',
  shakhtar: 'shaktar',
  'red star belgrade': 'red star',
  'borussia dortmund': 'dortmund',
  'inter milan': 'inter',
  'cd guadalajara': 'guadalajara',
  'czech republic': 'czechia',
  'cabo verde': 'cape verde',
  turkiye: 'turkey',
  zaragoza: 'real zaragoza',
}));

export function getTeamCrest(teamName: string | null | undefined): string | null {
  if (!teamName) return null;
  const name = normalizeOpponentName(teamName);
  return CREST_FILES.get(ALIASES.get(name) ?? name) ?? null;
}

export function getTeamInitials(teamName: string | null | undefined): string {
  if (!teamName) return '??';
  const parts = teamName
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '??';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
