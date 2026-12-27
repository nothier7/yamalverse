import historic from './backfills/team-sheets-2023-26.json' with { type: 'json' };
import autumn from './backfills/team-sheets-2026-autumn.json' with { type: 'json' };

const sheets = [...historic, ...autumn];

export function checkTeamSheets(rows) {
  const issues = [];
  const byDate = new Map(sheets.map(sheet => [sheet.date, sheet]));
  const first = sheets[0].date;
  const last = sheets.at(-1).date;
  const window = rows.filter(row => row.date >= first && row.date <= last);
  for (const sheet of sheets) {
    const matches = window.filter(row => row.date === sheet.date);
    const [row] = matches;
    if (sheet.id === null && matches.length === 0) continue;
    if (sheet.id === null || matches.length !== 1 || row.start !== (sheet.selection === 'starting') ||
        ['id', 'team', 'opponent', 'competition', 'location'].some(key => row[key] !== sheet[key]) ||
        row.result_score?.replace('–', '-') !== sheet.score) {
      issues.push({ date: sheet.date, reason: 'Appearance differs from team sheet', source: sheet.url });
    }
  }
  for (const row of window) {
    if (!byDate.has(row.date)) issues.push({ id: row.id, reason: 'Appearance outside reviewed fixture list' });
  }
  return issues;
}
