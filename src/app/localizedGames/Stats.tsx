import MatchDataNotes from '../components/MatchDataNotes';
import ExpectedStats from '../components/ExpectedStats';
import { fotmobExpected } from '../lib/expectedStats';
import type { ExtraLanguage } from '../lib/extraRoutes';
import { readMatchAdvancedStats, type MatchAdvancedStats } from '../lib/matchAdvancedStats';
import { presentBlocks, presentMatchStats } from '../lib/matchConfidence';
import { matchProgression } from '../lib/passing';
import type { MatchDetail } from '../lib/queries/getMatchDetail';
import { languageTag } from '../lib/siteLanguages';
import { statLabels } from './statLabels';

type Stat = [string, number | string | null];

function completed(success: number | null, attempts: number | null) {
  if (attempts === null && success === null) return null;
  return `${success ?? '–'} / ${attempts ?? '–'}`;
}

function advancedRows(stats: MatchAdvancedStats, lang: ExtraLanguage) {
  const t = statLabels[lang];
  const rows: Stat[] = [
    [t.key, stats.key_passes], [t.chances, stats.big_chances_created],
    stats.duels_attempted === null ? [t.duels, stats.duels_won] : [t.duelsTotal, completed(stats.duels_won, stats.duels_attempted)],
    [t.fouls, stats.fouls_drawn], [t.penalties, stats.penalties_won],
    stats.crosses_attempted === null ? [t.crosses, stats.crosses_completed]
      : [t.crossesTotal, completed(stats.crosses_completed, stats.crosses_attempted)],
  ];
  return rows.filter(([, value]) => value !== null);
}

export default function Stats({ match, lang }: { match: MatchDetail; lang: ExtraLanguage }) {
  const t = statLabels[lang];
  const decimal = new Intl.NumberFormat(languageTag[lang], { maximumFractionDigits: 2 });
  const stats = presentMatchStats(match);
  const fotmob = fotmobExpected(match);
  const advanced = readMatchAdvancedStats(match, match.advanced_stats_source_url);
  const groups: [string, Stat[]][] = [
    [t.shooting, [
      [t.shots, match.shots_total], [t.target, match.shots_on_target],
      [t.scored, match.penalty_goals], [t.attempts, match.penalty_attempts],
    ]],
    [t.possession, [
      [t.touches, stats.touches], [t.passes, completed(match.passes_completed, match.passes_attempted)],
      [t.accuracy, match.pass_completion_pct === null ? null : decimal.format(match.pass_completion_pct) + ' %'],
      [t.dribbles, completed(match.take_ons_successful, match.take_ons_attempted)],
      ...matchProgression(match, lang).map(({ label, value }): Stat => [label, value]),
    ]],
    [t.defense, [
      [t.recoveries, match.ball_recoveries ?? null], [t.tackles, match.tackles],
      [t.interceptions, match.interceptions], [t.blocks, presentBlocks(match)], [t.yellow, match.yellow_cards], [t.red, match.red_cards],
    ]],
  ];
  if (advanced.kind === 'recorded') groups.unshift([t.advanced, advancedRows(advanced.stats, lang)]);
  return (
    <>
      <ExpectedStats archive={stats} fotmob={fotmob} locale={lang} />
      <div className="mt-4 grid items-start gap-4 sm:grid-cols-2">
        {groups.map(([title, rows]) => (
          <section key={title} className="min-w-0 overflow-hidden rounded-xl border border-white/10 bg-slate-950/50">
            <h2 className="border-b border-white/10 bg-white/[0.035] px-4 py-3 text-sm font-semibold">{title}</h2>
            <dl className="divide-y divide-white/10">
              {rows.map(([label, value]) => (
                <div key={label} className="flex items-baseline justify-between gap-3 px-4 py-2.5 text-sm">
                  <dt className="text-slate-300">{label}</dt>
                  <dd className="shrink-0 font-semibold tabular-nums">
                    {value === null ? <><span aria-hidden="true">–</span><span className="sr-only">{t.missing}</span></> :
                      typeof value === 'number' ? decimal.format(value) : value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      <MatchDataNotes match={match} stats={stats} fotmob={fotmob} advanced={advanced} locale={lang} />
    </>
  );
}
