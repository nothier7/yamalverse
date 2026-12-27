import details from '../../../scripts/backfills/uefa-match-detail.json' with { type: 'json' };
import { splitRecords, stageLabel, type RecordMatch } from './competitionRecords.ts';
import { getMatchOutcome, readMatchRating } from './matchSummary.ts';
import { uefaReport } from './uefa.ts';

export type Tournament = 'champions-league' | 'euros';
const detailsById = new Map(details.map(item => [item.id, item]));

function gameReport(match: RecordMatch) {
  const row = uefaReport(match);
  if (!row) return null;
  const { running, touches, passing, by_length, url } = row;
  const detail = detailsById.get(row.id);
  const attack = detail?.url === url ? {
    shots: detail.shots.attempts, onTarget: detail.shots.on_target, dribbles: detail.dribbles,
  } : null;
  return {
    attack,
    speed: running?.top_speed_kmh ?? null, distance: running ? running.distance_m / 1000 : null,
    sprints: running?.sprints ?? null, passing, lengths: by_length,
    thirds: touches && { defensive: touches.defensive, middle: touches.middle, attacking: touches.attacking, box: touches.box },
    source: url,
  };
}

export function uefaRuns(tournament: Tournament, matches: readonly RecordMatch[]) {
  const club = tournament === 'champions-league';
  const fixtures = matches.filter(m => club
    ? m.competition === 'Champions Lg' && m.team === 'Barcelona' && m.type === 'Club' && m.season
    : m.competition === 'UEFA Euro' && m.team === 'Spain' && m.type === 'International' && m.year);
  return splitRecords(fixtures, club ? 'Season' : 'Year').map(({ label, rows }) => {
    const games = rows.sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id).map(match => {
      const stage = stageLabel(match);
      return {
        match, stage, rating: readMatchRating(match.rating), report: gameReport(match),
        wonTitle: stage === 'Final' && getMatchOutcome(match.result_outcome)?.code === 'W',
      };
    });
    return { label, games, tournament };
  });
}

export type UefaRun = ReturnType<typeof uefaRuns>[number];
export type UefaGame = UefaRun['games'][number];
