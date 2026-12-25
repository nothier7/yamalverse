import type { RecordMatch } from './competitionRecords';
import { summarizeTeamMatches } from './teamStats.ts';

const milestones = [
  { stat: 'goals', label: 'goals' },
  { stat: 'assists', label: 'assists' },
  { stat: 'contributions', label: 'goal contributions' },
  { stat: 'appearances', label: 'appearances' },
] satisfies { stat: 'goals' | 'assists' | 'contributions' | 'appearances'; label: string }[];

export function buildMilestoneCountdown(matches: readonly RecordMatch[]) {
  const club = matches.filter(row => row.type === 'Club' && row.team === 'Barcelona');
  const country = matches.filter(row => row.type === 'International' && row.team === 'Spain');
  if (!matches.length || club.length + country.length !== matches.length) return null;

  const barcelona = summarizeTeamMatches(club);
  const spain = summarizeTeamMatches(country);
  const latest = matches.reduce((a, b) => b.date > a.date || (b.date === a.date && b.id > a.id) ? b : a);
  const targets = milestones.flatMap(({ stat, label }) => {
    const clubCount = barcelona[stat];
    const spainCount = spain[stat];
    if (clubCount === null || spainCount === null) return [];
    const count = clubCount + spainCount;
    const target = Math.max(100, (Math.floor(count / 50) + 1) * 50);
    return [{ stat, label, clubCount, spainCount, count, target, remaining: target - count }];
  }).sort((a, b) => a.remaining - b.remaining);
  return { latest, targets };
}
