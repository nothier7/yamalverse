import type { MatchDetail } from './queries/getMatchDetail';

export const integrityFields = [
  'team', 'date', 'season', 'competition', 'round', 'minutes', 'goals', 'assists',
  'touches', 'passes_completed', 'passes_attempted', 'pass_completion_pct', 'shots_total',
  'shots_on_target', 'xg', 'xa', 'take_ons_attempted', 'take_ons_successful',
] as const satisfies readonly (keyof MatchDetail)[];

export type MatchLine = Pick<MatchDetail, (typeof integrityFields)[number]> & Partial<Pick<MatchDetail, 'progressive_passes'>>;
type ArchiveLine = MatchLine & Pick<MatchDetail, 'id'>;
type ReviewedFixture = Pick<MatchLine, 'team' | 'date' | 'competition'> & { after: { round?: string } };
type Review = { code: string; reason: string };

export function leagueWeek(round: string | null) {
  const value = /^(?:Matchweek|Round) ([1-9]|[12]\d|3[0-8])$/i.exec(round?.trim() ?? '')?.[1];
  return value ? Number(value) : null;
}

function sameLine(a: MatchLine, b: MatchLine) {
  // Ignore common cameo/placeholder lines. A copied block can survive changes
  // to the minutes, score, touches, take-ons and calculated pass percentage.
  if (!a.passes_attempted || a.passes_completed == null || a.shots_total == null
    || a.shots_on_target == null || a.passes_attempted !== b.passes_attempted
    || a.passes_completed !== b.passes_completed || a.shots_total !== b.shots_total
    || a.shots_on_target !== b.shots_on_target) return false;
  const expected = a.xg != null && a.xa != null && a.xg + a.xa > 0
    && a.xg === b.xg && a.xa === b.xa;
  const involvement = a.passes_attempted >= 10 && a.touches != null && a.touches > 0
    && a.touches === b.touches && a.take_ons_attempted != null && a.take_ons_successful != null
    && a.take_ons_attempted === b.take_ons_attempted && a.take_ons_successful === b.take_ons_successful;
  return expected || involvement;
}

export function matchIntegrity(
  match: MatchLine, history: readonly ArchiveLine[], verified: readonly ReviewedFixture[],
) {
  const errors: string[] = [];
  const review: Review[] = [];
  const { passes_completed: completed, passes_attempted: attempted, pass_completion_pct: pct } = match;
  if ([completed, attempted].some(n => n != null && (!Number.isInteger(n) || n < 0))) {
    errors.push('Invalid pass count');
  } else if (completed != null && attempted != null && completed > attempted) {
    errors.push('Completed passes exceed attempts');
  } else if (pct != null) {
    if (!Number.isFinite(pct) || pct < 0 || pct > 100 || (attempted === 0 && pct !== 0)) {
      errors.push('Invalid pass percentage for the attempted passes');
    } else if (completed != null && attempted != null && attempted > 0
      && Math.abs(pct * attempted - completed * 100) > 0.5 * attempted) {
      errors.push(`Pass percentage ${pct}% disagrees with ${completed}/${attempted} (${(completed * 100 / attempted).toFixed(2)}%)`);
    }
  }
  if (match.goals != null && match.shots_on_target != null && match.goals > match.shots_on_target) {
    errors.push('Goals exceed shots on target');
  }

  // A rescheduled fixture can be played before or after neighbouring rounds.
  const week = match.competition === 'La Liga' ? leagueWeek(match.round) : null;
  if (match.competition === 'La Liga') {
    if (week == null) errors.push('Expected a La Liga matchweek from 1 to 38');
    const fixture = verified.find(row => row.team === match.team && row.date === match.date
      && row.competition === match.competition && row.after.round);
    if (fixture?.after.round && week !== leagueWeek(fixture.after.round)) {
      errors.push(`La Liga fixture on ${match.date}: expected ${fixture.after.round}, got ${match.round}`);
    }
  }
  for (const row of history) {
    if (match.team === row.team && match.date === row.date) continue;
    if (week != null && match.team === row.team && match.season != null && match.season === row.season
      && match.competition === row.competition && week === leagueWeek(row.round)) {
      errors.push(`La Liga ${match.season} Matchweek ${week} already recorded on #${row.id} (${row.date})`);
    }
    if (sameLine(match, row)) {
      review.push({ code: `duplicate-line:${row.id}`, reason: `Repeated passing, shooting and expected or involvement stats from #${row.id} (${row.date})` });
    }
  }

  const substantial = (match.minutes ?? 0) >= 15;
  if (match.progressive_passes === 0 && (completed ?? 0) > 0 && !('id' in match)) {
    review.push({ code: 'verify-progressive-zero', reason: 'Confirm an explicit progressive pass zero; omit the field when unreported' });
  }
  const activity = (match.shots_total ?? 0) > 0 || (match.take_ons_attempted ?? 0) > 0 || (match.assists ?? 0) > 0;
  if (match.touches === 0 && (substantial || activity || (attempted ?? 0) > 0)) {
    review.push({ code: 'zero-touches', reason: 'Zero touches despite playing time or on-ball activity' });
  }
  if (attempted === 0 && (substantial || (match.assists ?? 0) > 0 || (match.touches ?? 0) >= 10)) {
    review.push({ code: 'zero-pass-attempts', reason: 'Zero pass attempts despite playing time or involvement' });
  }
  if (match.xg === 0 && (match.shots_total ?? 0) > 0) {
    review.push({ code: 'zero-xg', reason: 'Zero xG with shots' });
  }
  if (match.xa === 0 && (match.assists ?? 0) > 0) {
    review.push({ code: 'zero-xa', reason: 'Zero xA with assists' });
  }
  return { errors, review };
}
