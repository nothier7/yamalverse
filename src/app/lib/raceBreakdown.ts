import type { Metric, Race, Score } from './careerRace.ts';

// Wall time, rather than frame count, keeps slow devices on the same timeline.
export function playbackAt({ min, max }: Pick<Race, 'min' | 'max'>, from: number, elapsedMs: number) {
  return Math.min(max, from + Math.floor(Math.max(0, elapsedMs) * (max - min) / 16_000));
}

type Period = {
  label: string;
  games: number;
  value: number | null;
  partial: boolean;
};

export function raceBreakdown(score: Score, team: Race['team'], metric: Metric) {
  const calendar = team === 'international';
  const yearOf = (date: string) => Number(date.slice(0, 4)) - Number(!calendar && date.slice(5, 7) < '08');
  const columns = score.entries.map(({ player, points, line }) => {
    const periods = new Map<number, Period>();
    if (!line.date || !points.length) return { player, periods };
    const debut = yearOf(points[0].last.date);
    const through = yearOf(line.date);
    for (const { last, at } of points) {
      if (at > score.at) break;
      const year = yearOf(last.date);
      const index = year - debut;
      const period = periods.get(index) ?? {
        label: calendar ? String(year) : year + '/' + String(year + 1).slice(-2),
        games: 0, value: 0, partial: year === through,
      };
      // Sum the underlying matches: an unknown assist must not erase later seasons.
      const value = metric !== 'ga' ? last[metric] : last.goals === null || last.assists === null
        ? null : last.goals + last.assists;
      period.games++;
      period.value = value === null || period.value === null ? null : period.value + value;
      periods.set(index, period);
    }
    return { player, periods };
  });
  const offsets = new Set(columns.flatMap(column => [...column.periods.keys()]));
  const rows = [...offsets].sort((a, b) => a - b).map(offset => ({
    number: offset + 1,
    cells: columns.map(({ player, periods }) => ({ player, period: periods.get(offset) })),
  }));
  const peak = Math.max(1, ...rows.flatMap(row => row.cells.map(cell => cell.period?.value ?? 0)));
  return { rows, peak };
}
