import { competitionEs, teamEs } from './locale.ts';
import { competitionLabel } from './progression.ts';
import type { SiteLanguage } from './siteLanguages.ts';

const index = { fr: 0, pt: 1, ca: 2 };
type Labels = Record<string, [string, string, string]>;

const teams: Labels = {
  Barcelona: ['Barcelone', 'Barcelona', 'Barcelona'],
  Spain: ['Espagne', 'Espanha', 'Espanya'],
  Albania: ['Albanie', 'Albânia', 'Albània'],
  Argentina: ['Argentine', 'Argentina', 'Argentina'],
  Austria: ['Autriche', 'Áustria', 'Àustria'],
  Belgium: ['Belgique', 'Bélgica', 'Bèlgica'],
  Brazil: ['Brésil', 'Brasil', 'Brasil'],
  Bulgaria: ['Bulgarie', 'Bulgária', 'Bulgària'],
  'Cape Verde': ['Cap-Vert', 'Cabo Verde', 'Cap Verd'],
  Colombia: ['Colombie', 'Colômbia', 'Colòmbia'],
  Croatia: ['Croatie', 'Croácia', 'Croàcia'],
  Cyprus: ['Chypre', 'Chipre', 'Xipre'],
  Czechia: ['Tchéquie', 'Tchéquia', 'Txèquia'],
  Denmark: ['Danemark', 'Dinamarca', 'Dinamarca'],
  Egypt: ['Égypte', 'Egito', 'Egipte'],
  England: ['Angleterre', 'Inglaterra', 'Anglaterra'],
  France: ['France', 'França', 'França'],
  Georgia: ['Géorgie', 'Geórgia', 'Geòrgia'],
  Germany: ['Allemagne', 'Alemanha', 'Alemanya'],
  Iraq: ['Irak', 'Iraque', 'Iraq'],
  Peru: ['Pérou', 'Peru', 'Perú'],
  Norway: ['Norvège', 'Noruega', 'Noruega'],
  Scotland: ['Écosse', 'Escócia', 'Escòcia'],
  Italy: ['Italie', 'Itália', 'Itàlia'],
  Netherlands: ['Pays-Bas', 'Países Baixos', 'Països Baixos'],
  'Northern Ireland': ['Irlande du Nord', 'Irlanda do Norte', 'Irlanda del Nord'],
  'Saudi Arabia': ['Arabie saoudite', 'Arábia Saudita', 'Aràbia Saudita'],
  Serbia: ['Serbie', 'Sérvia', 'Sèrbia'],
  Switzerland: ['Suisse', 'Suíça', 'Suïssa'],
  Turkey: ['Turquie', 'Turquia', 'Turquia'],
  Uruguay: ['Uruguay', 'Uruguai', 'Uruguai'],
  'Atletico Madrid': ['Atlético de Madrid', 'Atlético de Madrid', 'Atlètic de Madrid'],
  'Bayern Munich': ['Bayern Munich', 'Bayern de Munique', 'Bayern de Múnic'],
  'Club Brugge': ['Club Bruges', 'Club Brugge', 'Bruges'],
  'FC Copenhagen': ['FC Copenhague', 'FC Copenhague', 'FC Copenhaguen'],
  'Paris S-G': ['PSG', 'PSG', 'PSG'],
  Shaktar: ['Chakhtar Donetsk', 'Shakhtar Donetsk', 'Xakhtar Donetsk'],
  'Red Star': ['Étoile rouge', 'Estrela Vermelha', 'Estrella Roja'],
};

const competitions: Labels = {
  'UEFA Euro Qualifying': ['Qualifications à l’Euro', 'Eliminatórias da Euro', 'Classificació per a l’Eurocopa'],
  'UEFA Euro': ['Euro', 'Eurocopa', 'Eurocopa'],
  'Champions Lg': ['Ligue des champions', 'Liga dos Campeões', 'Lliga de Campions'],
  'Supercopa de Espana': ['Supercoupe d’Espagne', 'Supercopa da Espanha', 'Supercopa d’Espanya'],
  'Copa del Rey': ['Coupe du Roi', 'Copa do Rei', 'Copa del Rei'],
  'Friendlies (M)': ['Match amical', 'Amistoso', 'Amistós'],
  'UEFA Nations League': ['Ligue des nations', 'Liga das Nações', 'Lliga de les Nacions'],
  WCQ: ['Qualifications au Mondial', 'Eliminatórias da Copa', 'Classificació per al Mundial'],
  'FIFA World Cup': ['Coupe du monde', 'Copa do Mundo', 'Mundial'],
};

export function teamName(name: string | null, lang: SiteLanguage) {
  if (!name) return '–';
  if (lang === 'es') return teamEs(name);
  if (lang === 'en') return name;
  return teams[name === 'Atlético Madrid' ? 'Atletico Madrid' : name]?.[index[lang]] ?? name;
}

export function competitionName(name: string | null, lang: SiteLanguage) {
  if (!name) return '–';
  if (lang === 'es') return competitionEs(name);
  if (lang === 'en') return competitionLabel(name);
  return competitions[name === 'Friendly' ? 'Friendlies (M)' : name]?.[index[lang]] ?? name;
}
