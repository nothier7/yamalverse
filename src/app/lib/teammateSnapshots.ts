import { selectionForReport, teammateView } from './teammateSelection.ts';
import type { teammatesArchive } from './teammatesArchive.ts';

// The archive runs newest first. For each period prepare the leader overall
// and in Yamal's busiest competition (by starts or minutes respectively).
// At most 2 modes × 9 periods × 2 reports × 5 locales beyond career links.
export function teammateSnapshots(archive: ReturnType<typeof teammatesArchive>) {
  const selections = [];
  for (const mode of ['starts', 'pitch'] as const) {
    const periods = new Set<string>();
    for (const { team, period } of archive[mode]) {
      if (periods.size === 9) break;
      if (!period || periods.has(period)) continue;
      periods.add(period);
      const params = new URLSearchParams({ view: mode, team, period });
      const report = teammateView(archive, params);
      if (!report) throw Error('Unresolved teammate period: ' + params);
      selections.push(selectionForReport(report));
      let busiest;
      for (const competition of report.competitions) {
        params.set('competition', competition);
        const split = teammateView(archive, params);
        if (!split) throw Error('Unresolved teammate competition: ' + params);
        if (!busiest || split.count > busiest.count) busiest = split;
      }
      if (busiest) selections.push(selectionForReport(busiest));
    }
  }
  return selections;
}
