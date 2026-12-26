import { breakdownLabels } from './breakdown.ts';
import { matchCardLabels } from './matchCard.ts';
import { readMatchAdvancedStats } from './matchAdvancedStats.ts';
import { presentTouches } from './matchConfidence.ts';
import type { MatchDetail } from './queries/getMatchDetail';
import { languageTag, type SiteLanguage } from './siteLanguages.ts';
import { statKeys, type Metric } from './studio.ts';

export function studioMetrics(row: MatchDetail, locale: SiteLanguage): Metric[] {
  const advanced = readMatchAdvancedStats(row, row.advanced_stats_source_url);
  const stats = advanced.kind === 'recorded' ? advanced.stats : null;
  const labels = { ...breakdownLabels[locale], ...matchCardLabels[locale], shooting: breakdownLabels[locale].shots };
  const number = new Intl.NumberFormat(languageTag[locale], { maximumFractionDigits: 1 });
  const pair = (n?: number | null, total?: number | null) =>
    n == null || total == null || n > total ? null : n + '/' + total;
  const values = {
    goals: row.goals, assists: row.assists, minutes: row.minutes,
    dribbles: pair(row.take_ons_successful, row.take_ons_attempted),
    accuracy: row.passes_attempted && row.pass_completion_pct != null
      ? number.format(row.pass_completion_pct) + '%' : null,
    shooting: row.shots_total, target: row.shots_on_target, touches: presentTouches(row),
    duels: pair(stats?.duels_won, stats?.duels_attempted),
    crosses: pair(stats?.crosses_completed, stats?.crosses_attempted),
    key: stats?.key_passes, chances: stats?.big_chances_created, fouls: stats?.fouls_drawn,
    tackles: row.tackles, interceptions: row.interceptions, recoveries: row.ball_recoveries,
  };
  return statKeys.flatMap(key => values[key] == null ? [] : [{ key, label: labels[key], value: String(values[key]) }]);
}
