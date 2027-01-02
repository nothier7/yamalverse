export type TeamName = 'Barcelona' | 'Spain';

export type HonourBase = {
  title: string;
  times: number;
  seasons: string[];
  sourceUrl: string;
};

export type TeamHonour = HonourBase & {
  category: 'team';
  team: TeamName;
};

const BARCA_HONOURS_URL =
  'https://www.fcbarcelona.com/en/football/first-team/squad/129404/lamine-yamal';

export const teamHonours: TeamHonour[] = [
  {
    title: 'FIFA World Cup',
    times: 1,
    seasons: ['2026'],
    category: 'team',
    team: 'Spain',
    sourceUrl:
      'https://www.fifa.com/en/tournaments/mens/worldcup/canadamexicousa2026/articles/spain-argentina-final-report-highlights',
  },
  {
    title: 'La Liga',
    times: 3,
    seasons: ['2022/23', '2024/25', '2025/26'],
    category: 'team',
    team: 'Barcelona',
    sourceUrl: BARCA_HONOURS_URL,
  },
  {
    title: 'Copa del Rey',
    times: 1,
    seasons: ['2024/25'],
    category: 'team',
    team: 'Barcelona',
    sourceUrl: BARCA_HONOURS_URL,
  },
  {
    title: 'Spanish Super Cup',
    times: 2,
    seasons: ['2024/25', '2025/26'],
    category: 'team',
    team: 'Barcelona',
    sourceUrl: BARCA_HONOURS_URL,
  },
  {
    title: 'UEFA EURO',
    times: 1,
    seasons: ['2024'],
    category: 'team',
    team: 'Spain',
    sourceUrl:
      'https://www.uefa.com/uefaeuro/history/news/028f-1b5e5c2b7b67-d5faab9be20b-1000--spain-2-1-england-late-oyarzabal-winner-earns-la-roja-reco/',
  },
];

function normalizeTeamName(teamName: string): string {
  return teamName.trim().toLowerCase();
}

export function getTeamTitleCount(
  teamName: string | null | undefined
): number {
  if (!teamName) return 0;

  const normalizedTeamName = normalizeTeamName(teamName);
  return teamHonours.reduce(
    (total, honour) =>
      normalizeTeamName(honour.team) === normalizedTeamName
        ? total + honour.times
        : total,
    0
  );
}
