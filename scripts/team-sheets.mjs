import sheets from './backfills/team-sheets-2026-autumn.json' with { type: 'json' };

// A team sheet is evidence of selection, not a player appearance. This fixed
// window has only starts and absences; a bench listing alone proves neither.
export function checkTeamSheets(rows) {
  const issues = [];
  const byDate = new Map(sheets.map(sheet => [sheet.date, sheet]));
  const window = rows.filter(row => row.date >= '2026-08-23' && row.date <= '2026-12-19');
  for (const sheet of sheets) {
    const matches = window.filter(row => row.date === sheet.date);
    const [row] = matches;
    if (sheet.selection === 'absent' && matches.length === 0) continue;
    if (sheet.selection !== 'starting' || matches.length !== 1 || row.start !== true ||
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
