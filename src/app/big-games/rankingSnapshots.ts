import { rankingTeamKey, type RankingSnapshot } from '../lib/bigGames.ts';

function rankList(teams: string) {
  return Object.fromEntries(teams.split('|').map((team, index) => {
    const [name, rank] = team.split(':');
    return [rankingTeamKey(name), rank ? Number(rank) : index + 1];
  }));
}

// Use the completed coefficient table from before each match season.
const uefa: [season: string, edition: string, endYear: number, top20: string][] = [
  ['2022/23', '2021/22', 2022, 'Bayern München|Liverpool|Man City|Real Madrid|Chelsea|Barcelona|Paris|Juventus|Atleti|Man Utd|Roma|Sevilla|Leipzig|Tottenham|Ajax|Porto|Arsenal|Villarreal|B. Dortmund|Lyon'],
  ['2023/24', '2022/23', 2023, 'Man City|Bayern München|Chelsea|Liverpool|Real Madrid|Paris|Man Utd|Juventus|Barcelona|Roma|Inter|Sevilla|Ajax|B. Dortmund|Atleti|Leipzig|Benfica|Villarreal|Napoli|Porto'],
  ['2024/25', '2023/24', 2024, 'Man City|Bayern München|Real Madrid|Paris|Liverpool|Villarreal|Inter|B. Dortmund|Roma|Chelsea|Man Utd|Leipzig|Leverkusen|Atleti|Arsenal|Barcelona|Atalanta|Napoli|Sevilla|Benfica'],
  ['2025/26', '2024/25', 2025, 'Real Madrid|Man City|Bayern München|Liverpool|Paris|Inter|Chelsea|B. Dortmund|Roma|Barcelona|Man Utd|Arsenal|Leverkusen|Atleti|Benfica|Atalanta|Villarreal|Porto|Milan|Leipzig'],
  ['2026/27', '2025/26', 2026, 'Bayern München|Real Madrid|Paris|Liverpool|Inter|Man City|Arsenal|Barcelona|Leverkusen|Atleti|B. Dortmund|Chelsea|Roma|Benfica|Sporting CP|Atalanta|Aston Villa|Frankfurt|Tottenham|Porto'],
];

// FIFA IDs are opaque. The two dates are the visible publication and next release dates.
// A suffix such as Colombia:12 preserves a shared rank from the source.
const fifa: [published: string, nextRelease: string, editionId: string, top20: string][] = [
  ['2023-07-20', '2023-09-21', 'id14079', 'Argentina|France|Brazil|England|Belgium|Croatia|Netherlands|Italy|Portugal|Spain|USA|Mexico|Switzerland|Morocco|Germany|Uruguay|Colombia|Senegal|Denmark|Japan'],
  ['2023-10-26', '2023-11-30', 'id14177', 'Argentina|France|Brazil|England|Belgium|Portugal|Netherlands|Spain|Italy|Croatia|USA|Mexico|Morocco|Switzerland|Uruguay|Germany|Colombia|Japan|Denmark|Senegal'],
  ['2024-02-15', '2024-04-04', 'id14289', 'Argentina|France|England|Belgium|Brazil|Netherlands|Portugal|Spain|Italy|Croatia|Uruguay|Morocco|USA|Colombia|Mexico|Germany|Senegal|Japan|Switzerland|IR Iran'],
  ['2024-04-04', '2024-06-20', 'id14338', 'Argentina|France|Belgium|England|Brazil|Portugal|Netherlands|Spain|Italy|Croatia|USA|Colombia|Morocco|Mexico|Uruguay|Germany|Senegal|Japan|Switzerland|IR Iran'],
  ['2024-06-20', '2024-07-18', 'id14415', 'Argentina|France|Belgium|Brazil|England|Portugal|Netherlands|Spain|Croatia|Italy|USA|Morocco|Colombia:12|Uruguay|Mexico|Germany|Japan|Senegal|Switzerland|IR Iran'],
  ['2024-07-18', '2024-09-19', 'id14443', 'Argentina|France|Spain|England|Brazil|Belgium|Netherlands|Portugal|Colombia|Italy|Uruguay|Croatia|Germany|Morocco|Switzerland|USA|Mexico|Japan|Senegal|IR Iran'],
  ['2024-09-19', '2024-10-24', 'id14506', 'Argentina|France|Spain|England|Brazil|Belgium|Netherlands|Portugal|Colombia|Italy|Uruguay|Croatia|Germany|Morocco|Switzerland|Japan|Mexico|USA|IR Iran|Denmark'],
  ['2024-12-19', '2025-04-03', 'id14597', 'Argentina|France|Spain|England|Brazil|Portugal|Netherlands|Belgium|Italy|Germany|Uruguay|Colombia|Croatia|Morocco|Japan|USA|Senegal|IR Iran|Mexico|Switzerland'],
  ['2025-04-03', '2025-07-10', 'id14702', 'Argentina|Spain|France|England|Brazil|Netherlands|Portugal|Belgium|Italy|Germany|Croatia|Morocco|Uruguay|Colombia|Japan|USA|Mexico|IR Iran|Senegal|Switzerland'],
  ['2025-07-10', '2025-09-18', 'id14800', 'Argentina|Spain|France|England|Brazil|Portugal|Netherlands|Belgium|Germany|Croatia|Italy|Morocco|Mexico|Colombia|USA|Uruguay|Japan|Senegal|Switzerland|IR Iran'],
  ['2026-01-19', '2026-04-01', 'FRS_Male_Football_20251219', 'Spain|Argentina|France|England|Brazil|Portugal|Netherlands|Morocco|Belgium|Germany|Croatia|Senegal|Italy|Colombia|USA|Mexico|Uruguay|Switzerland|Japan|IR Iran'],
  ['2026-06-11', '2026-07-20', 'FRS_Male_Football_20260401', 'Argentina|Spain|France|England|Portugal|Brazil|Morocco|Netherlands|Belgium|Germany|Croatia|Italy|Colombia|Mexico|Senegal|Uruguay|USA|Japan|Switzerland|IR Iran'],
  ['2026-07-20', '2026-10-07', 'FRS_Male_Football_20260611', 'Spain|Argentina|France|England|Brazil|Morocco|Portugal|Belgium|Netherlands|Mexico|Colombia|Germany|Croatia|Switzerland|Italy|USA|Japan|Senegal|Norway|Uruguay'],
  ['2026-10-07', '2026-11-18', 'FRS_Male_Football_20260720', 'Spain|Argentina|France|England|Portugal|Brazil|Morocco|Belgium|Netherlands|Mexico|Colombia|Switzerland|Germany|Croatia|Italy|USA|Japan|Senegal|Norway|Uruguay'],
];

export const rankingSnapshots: readonly RankingSnapshot[] = [
  ...uefa.map(([season, edition, endYear, teams]): RankingSnapshot => ({
    kind: 'uefa', season, edition, ranks: rankList(teams),
    source: `https://www.uefa.com/nationalassociations/uefarankings/club/?year=${endYear}`,
  })),
  ...fifa.map(([published, through, editionId, teams]): RankingSnapshot => ({
    kind: 'fifa', published, through, ranks: rankList(teams),
    source: `https://inside.fifa.com/fifa-rankings/world-ranking/men?dateId=${editionId}`,
  })),
];
