import fixtures from './recoveries-fbref.json' with { type: 'json' };

// Literal PKwon cells on the archived FBref rows, including the five positive
// controls. Unknown, absent or future fixtures must never default to zero.
export const penaltyLogs = [
  {
    url: 'https://web.archive.org/web/20250714191522/https://fbref.com/en/players/82ec26c1/matchlogs/2022-2023/misc/Lamine-Yamal-Match-Logs',
    competition: 'La Liga', appearances: 1, total: 0,
    entries: [
      [128, 0],
    ],
  },
  {
    url: 'https://web.archive.org/web/20250714185522/https://fbref.com/en/players/82ec26c1/matchlogs/2023-2024/misc/Lamine-Yamal-Match-Logs',
    competition: 'La Liga', appearances: 37, total: 2,
    entries: [
      [129, 0], [130, 0], [131, 0], [132, 0], [135, 0], [137, 0],
      [138, 0], [139, 0], [141, 0], [142, 0], [144, 0], [145, 0],
      [147, 0], [150, 0], [152, 0], [153, 0], [155, 0], [156, 0],
      [157, 0], [160, 0], [162, 0], [163, 0], [164, 0], [165, 0],
      [166, 1], [168, 0], [169, 0], [171, 0], [174, 0], [176, 0],
      [178, 0], [179, 0], [180, 1], [181, 0], [182, 0], [183, 0],
      [184, 0],
    ],
  },
  {
    url: 'https://web.archive.org/web/20250714122217/https://fbref.com/en/players/82ec26c1/matchlogs/2024-2025/misc/Lamine-Yamal-Match-Logs',
    competition: 'La Liga', appearances: 35, total: 2,
    entries: [
      [193, 0], [194, 0], [195, 0], [196, 0], [199, 0], [201, 1],
      [202, 0], [203, 0], [205, 0], [207, 0], [209, 0], [210, 0],
      [212, 0], [213, 1], [214, 0], [216, 0], [220, 0], [222, 0],
      [224, 0], [226, 0], [227, 0], [228, 0], [230, 0], [233, 0],
      [236, 0], [237, 0], [239, 0], [241, 0], [243, 0], [244, 0],
      [247, 0], [249, 0], [250, 0], [251, 0], [252, 0],
    ],
  },
  {
    url: 'https://web.archive.org/web/20250714185522/https://fbref.com/en/players/82ec26c1/matchlogs/2023-2024/misc/Lamine-Yamal-Match-Logs',
    competition: 'Champions Lg', appearances: 10, total: 0,
    entries: [
      [136, 0], [140, 0], [143, 0], [146, 0], [151, 0],
      [154, 0], [167, 0], [170, 0], [175, 0], [177, 0],
    ],
  },
  {
    url: 'https://web.archive.org/web/20250714122217/https://fbref.com/en/players/82ec26c1/matchlogs/2024-2025/misc/Lamine-Yamal-Match-Logs',
    competition: 'Champions Lg', appearances: 13, total: 1,
    entries: [
      [200, 0], [204, 0], [208, 0], [211, 0], [215, 0], [221, 1], [223, 0],
      [231, 0], [232, 0], [240, 0], [242, 0], [246, 0], [248, 0],
    ],
  },
];

for (const log of penaltyLogs) {
  const ids = new Set(log.entries.map(([id]) => id));
  const rows = fixtures.filter(r => r.url === log.url && r.competition === log.competition && r.team === 'Barcelona');
  if (ids.size !== log.appearances || rows.length !== ids.size || log.entries.length !== ids.size ||
      rows.some(r => !ids.has(r.id)) || log.entries.some(([, count]) => count !== 0 && count !== 1) ||
      log.entries.reduce((sum, [, count]) => sum + count, 0) !== log.total) {
    throw new Error('Penalty evidence does not match the reviewed season: ' + log.url);
  }
}

export const penaltyReports = penaltyLogs.flatMap(log => log.entries.flatMap(([id, count]) => {
  if (count !== 0) return [];
  const row = fixtures.find(r => r.id === id && r.url === log.url && r.team === 'Barcelona' && r.competition === log.competition);
  if (!row) throw new Error('Missing reviewed penalty fixture #' + id);
  const { date, team, opponent, competition, score } = row;
  return [{
    id, date, team, opponent, competition, score,
    stats: { penalties_won: count },
    sources: [
      { name: 'FBref', url: log.url },
      { name: 'StatMuse', url: 'https://www.statmuse.com/fc/ask/lamine-yamal-penalties-won-career' + (competition === 'Champions Lg' ? '?l=ucl' : '') },
    ],
  }];
}));

// Partial 2025/26 archive: only these dated player rows contain a reviewed cell.
// The Rayo positive is a control, never a supplemental write.
const reviewed = [
  [255, 0], [256, 0], [257, 1], [260, 0], [261, 0], [262, 0], [263, 0],
  [264, 0], [265, 0], [266, 0], [267, 0], [268, 0], [269, 0], [270, 0],
  [271, 0], [273, 0], [274, 0], [275, 0], [277, 0], [278, 0],
];

for (const [id, count] of reviewed) {
  const row = fixtures.find(r => r.id === id && r.team === 'Barcelona');
  if (!row || row.date < '2025-08-16' || row.date > '2026-01-03' || !['La Liga', 'Champions Lg'].includes(row.competition)) {
    throw new Error('Unexpected 2025/26 penalty fixture #' + id);
  }
  if (count !== 0) continue;
  penaltyReports.push(datedZero(row, { name: 'FBref', url: row.url }));
}

// Only single, numeric SportFeeds rows with a second dated StatMuse answer.
// Page numbers move; keep the SportFeeds fixture numbers for rechecks.
for (const [id, date, opponent, competition, score, page] of [
  [284, '2026-01-28', 'FC Copenhagen', 'Champions Lg', '4-1', 3], // 170209
  [291, '2026-02-28', 'Villarreal', 'La Liga', '4-1', 2], // 38175
  [303, '2026-04-08', 'Atletico Madrid', 'Champions Lg', '0-2', 2], // 170304
  [305, '2026-04-14', 'Atletico Madrid', 'Champions Lg', '2-1', 2], // 170309
]) {
  const url = 'https://www.sportfeeds.live/en/players/lamine-yamal?page=' + page + '&tab=games';
  penaltyReports.push(datedZero({ id, date, team: 'Barcelona', opponent, competition, score }, { name: 'SportFeeds', url }));
}

function datedZero({ id, date, team, opponent, competition, score }, source) {
  const when = new Date(date).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' }).replace(',', '');
  const params = new URLSearchParams({
    l: competition === 'La Liga' ? 'laliga' : 'ucl', q: 'Lamine Yamal penalties won on ' + when,
  });
  return {
    id, date, team, opponent, competition, score,
    stats: { penalties_won: 0 },
    sources: [source, { name: 'StatMuse', url: 'https://www.statmuse.com/fc/ask?' + params }],
  };
}
