import matchLedger from './recoveries-fotmob.json' with { type: 'json' };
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

// Explicit PKwon cells from the two archived FBref miscellaneous logs.
// The second check is Spain's penalty count (home or away), not the sum of both sides.
const euroCells = [
  [186, 0, 'live-spain-croatia_mtc1427008'],
  [187, 0, 'spain-italy_mtc1427005'],
  [188, 0, 'live-albania-spain_mtc1427004'],
  [189, 0, 'live-spain-georgia_mtc1427033'],
  [190, 0, 'spain-germany_mtc1427041'],
  [191, 0, 'spain-france_mtc1427045'],
  [192, 0, 'spain-england_mtc1427047'],
];

for (const [id, count, match] of euroCells) {
  const row = fixtures.find(r => r.id === id && r.team === 'Spain' && r.competition === 'UEFA Euro');
  if (!row || count !== 0 || !row.url.includes('/misc/')) throw new Error('Check Euro PKwon #' + id);
  const { date, team, opponent, competition, score, url } = row;
  penaltyReports.push({
    id, date, team, opponent, competition, score, stats: { penalties_won: count },
    sources: [{ name: 'FBref', url }, { name: 'TNT Sports', url: 'https://www.tntsports.co.uk/football/euro/2024/' + match + '/live-stats.shtml' }],
  });
}

// StatMuse player PK-W answers for individual dates. Independently check the
// team penalty total and account for every awarded kick in the match report.
// The FotMob ledger supplies fixture identity only, not the penalty count.
const clubCells = [
  [282, '2026-01-18', 0, 'https://www.laliga.com/en-GB/match/temporada-2025-2026-laliga-ea-sports-real-sociedad-fc-barcelona-20'],
  [283, '2026-01-25', 0, 'https://www.laliga.com/en-GB/match/temporada-2025-2026-laliga-ea-sports-fc-barcelona-real-oviedo-21'],
  [285, '2026-01-31', 0, 'https://www.laliga.com/en-US/match/temporada-2025-2026-laliga-ea-sports-elche-cf-fc-barcelona-22'],
  [287, '2026-02-07', 0, 'https://www.laliga.com/en-GB/match/temporada-2025-2026-laliga-ea-sports-fc-barcelona-rcd-mallorca-23'],
  [289, '2026-02-16', 0, 'https://www.laliga.com/en-GB/match/temporada-2025-2026-laliga-ea-sports-girona-fc-fc-barcelona-24',
    'https://www.fcbarcelona.com/en/football/first-team/news/4451671/girona-2-1-fc-barcelona-defeat-at-montilivi/featured'],
  [290, '2026-02-22', 0, 'https://www.laliga.com/en-GB/match/temporada-2025-2026-laliga-ea-sports-fc-barcelona-levante-ud-25'],
  [293, '2026-03-07', 0, 'https://www.laliga.com/en-GB/match/temporada-2025-2026-laliga-ea-sports-athletic-club-fc-barcelona-27'],
  [294, '2026-03-10', 0, 'https://www.tntsports.co.uk/football/champions-league/2025-2026/newcastle-united-fc-barcelona_mtc1601209/live-stats.shtml',
    'https://www.fcbarcelona.com/en/news/4465974/newcastle-united-1-1-fc-barcelona-late-reprieve/amp'],
  [295, '2026-03-15', 0, 'https://www.laliga.com/en-GB/match/temporada-2025-2026-laliga-ea-sports-fc-barcelona-sevilla-fc-28',
    'https://www.fcbarcelona.com/en/football/first-team/news/4469801/fc-barcelona-52-sevilla-powering-onward'],
  [297, '2026-03-18', 0, 'https://www.tntsports.co.uk/football/champions-league/2025-2026/fc-barcelona-newcastle-united_mtc1601217/live-stats.shtml',
    'https://www.fcbarcelona.com/en/football/first-team/news/4471869/fc-barcelona-7-2-newcastle-united-magnificent-seven'],
  [298, '2026-03-22', 0, 'https://www.laliga.com/en-US/match/temporada-2025-2026-laliga-ea-sports-fc-barcelona-rayo-vallecano-29'],
  [302, '2026-04-04', 0, 'https://www.tntsports.co.uk/football/la-liga/2025-2026/atletico-madrid-fc-barcelona_mtc1610712/live-stats.shtml'],
  [304, '2026-04-11', 0, 'https://www.tntsports.co.uk/football/la-liga/2025-2026/live-fc-barcelona-rcd-espanyol_mtc1610691/live-stats.shtml'],
  [315, '2026-08-23', 0, 'https://www.laliga.com/en-GB/match/temporada-2026-2027-laliga-ea-sports-elche-cf-fc-barcelona-2',
    'https://www.fcbarcelona.com/en/football/first-team/news/4565349'],
  [316, '2026-08-27', 0, 'https://www.laliga.com/en-GB/match/temporada-2026-2027-laliga-ea-sports-fc-barcelona-athletic-club-1'],
  [317, '2026-08-31', 0, 'https://www.laliga.com/en-GB/match/temporada-2026-2027-laliga-ea-sports-fc-barcelona-rayo-vallecano-3'],
  [318, '2026-09-06', 0, 'https://www.laliga.com/en-GB/match/temporada-2026-2027-laliga-ea-sports-valencia-cf-fc-barcelona-4'],
  [319, '2026-09-09', 0, 'https://www.tntsports.co.uk/football/champions-league/2026-2027/fc-barcelona-feyenoord_mtc21878469/live-stats.shtml'],
  [324, '2026-09-16', 0, 'https://www.laliga.com/en-GB/match/temporada-2026-2027-laliga-ea-sports-fc-barcelona-r-racing-club-6',
    'https://www.realracingclub.es/noticias/derrota-del-racing-en-el-camp-nou-ante-el-lider-de-laliga-ea-sports-7-2'],
  [325, '2026-09-19', 0, 'https://www.laliga.com/en-GB/match/temporada-2026-2027-laliga-ea-sports-sevilla-fc-fc-barcelona-7'],
  [330, '2026-10-10', 0, 'https://www.laliga.com/en-GB/match/temporada-2026-2027-laliga-ea-sports-fc-barcelona-getafe-cf-8'],
  [331, '2026-10-13', 0, 'https://www.tntsports.co.uk/football/champions-league/2026-2027/galatasaray-fc-barcelona_mtc21878433/live-stats.shtml'],
  [332, '2026-10-17', 0, 'https://www.laliga.com/en-GB/match/temporada-2026-2027-laliga-ea-sports-real-betis-fc-barcelona-9'],
  [333, '2026-10-20', 0, 'https://www.tntsports.co.uk/football/champions-league/2026-2027/paris-saint-germain-fc-barcelona_mtc21878609/live-stats.shtml'],
  [334, '2026-10-25', 0, 'https://www.eurosport.es/futbol/la-liga/2026-2027/barcelona-real-madrid_mtc21891377/live-stats.shtml'],
  [335, '2026-10-31', 0, 'https://www.laliga.com/en-GB/match/temporada-2026-2027-laliga-ea-sports-fc-barcelona-deportivo-alaves-11'],
  [336, '2026-11-03', 0, 'https://www.tntsports.co.uk/football/champions-league/2026-2027/fc-barcelona-aston-villa_mtc21878648/live-stats.shtml'],
  [337, '2026-11-08', 0, 'https://www.laliga.com/en-GB/match/temporada-2026-2027-laliga-ea-sports-atletico-de-madrid-fc-barcelona-12'],
  [321, '2026-11-29', 0, 'https://www.laliga.com/en-GB/match/temporada-2026-2027-laliga-ea-sports-rc-deportivo-fc-barcelona-14'],
];

const publishers = new Map([
  ['sports.core.api.espn.com', 'ESPN'],
  ['playerstats.football', 'PlayerStats'], ['site.api.espn.com', 'ESPN'],
  ['www.laliga.com', 'LaLiga'], ['www.tntsports.co.uk', 'TNT Sports'], ['www.eurosport.es', 'Eurosport'],
  ['www.fcbarcelona.com', 'FC Barcelona'], ['www.realracingclub.es', 'Racing Club'],
]);

function publisher(url) {
  const name = publishers.get(new URL(url).hostname);
  if (!name) throw new Error('Unknown penalty evidence source');
  return { name, url };
}

for (const [id, date, count, url, eventReport] of clubCells) {
  const row = matchLedger.find(r => r.id === id && r.date === date && r.team === 'Barcelona');
  if (!row || !['La Liga', 'Champions Lg'].includes(row.competition) || count !== 0) {
    throw new Error('Check dated penalty evidence #' + id);
  }
  const report = datedZero(row, publisher(url));
  if (eventReport) report.sources.push(publisher(eventReport));
  penaltyReports.push(report);
}

// SportFeeds match 161887, 85 minutes, five shots. Only this numeric
// player cell is supported; nearby dashes in the same column are unknown.
penaltyReports.push({
  id: 310, date: '2026-07-02', team: 'Spain', opponent: 'Austria',
  competition: 'FIFA World Cup', score: '3-0', stats: { penalties_won: 0 },
  sources: [
    { name: 'SportFeeds', url: 'https://www.sportfeeds.live/en/players/lamine-yamal?page=2&tab=games' },
    { name: 'TNT Sports', url: 'https://www.tntsports.co.uk/football/world-cup/2026/spain-austria_mtc1579499/live-stats.shtml' },
  ],
});

// Reviewed match comparators with populated touches and duel splits.
// Use strings for provider IDs: they are larger than JS safe integers.
// Check every awarded penalty separately. Never default missing stats to 0.
const playerCells = [
  [133, '2023-09-08', '594902461254701780', '9212020101408149580',
    'https://playerstats.football/fixture/georgia/spain/2023-09-08'],
  [134, '2023-09-12', '6490527216094812472', '6174125092766547139',
    'https://playerstats.football/fixture/spain/cyprus/2023-09-12'],
  [148, '2023-11-16', '482540055711625763', '8207341363730692626',
    'https://playerstats.football/fixture/cyprus/spain/2023-11-16'],
  [149, '2023-11-19', '2858479251712117951', '1503773901820013812',
    'https://playerstats.football/fixture/spain/georgia/2023-11-19'],
  [161, '2024-01-24', '5001588515132910839', '4369367831660637708',
    'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.copa_del_rey/summary?event=697130'],
  [172, '2024-03-22', '4206921226181953827', '4759013631818225610',
    'https://playerstats.football/fixture/spain/colombia/2024-03-22'],
  [185, '2024-06-08', '4951330611762413526', '3863236574756679322',
    'https://playerstats.football/fixture/spain/northern-ireland/2024-06-08'],
  [197, '2024-09-05', '3708869696296687461', '1393546353732607521',
    'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.nations/summary?event=698885'],
  [198, '2024-09-08', '280448528441243251', '4649418743385248083',
    'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.nations/summary?event=698913'],
  [206, '2024-10-12', '4777881701491194841', '584196459192944788',
    'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.nations/summary?event=698956'],
  [225, '2025-02-06', '7291550485005627535', '8403491312230204348',
    'https://sports.core.api.espn.com/v2/sports/soccer/leagues/esp.copa_del_rey/events/730975/competitions/730975/competitors/83/statistics'],
  [234, '2025-03-20', '1808541161313251100', '8631883964232238241',
    'https://www.tntsports.co.uk/football/uefa-nations-league/2024-2025/live-netherlands-spain_mtc1561441/live-stats.shtml'],
  [235, '2025-03-23', '7904252915799447509', '8542747344407535218',
    'https://www.tntsports.co.uk/football/uefa-nations-league/2024-2025/live-spain-netherlands_mtc1561445/live-stats.shtml',
    'https://rfef.es/en/noticias/match-report-glorious-spain-reach-nations-league-final-four'],
  [254, '2025-06-08', '8074358052586535003', '2058249427111109626',
    'https://www.tntsports.co.uk/football/uefa-nations-league/2024-2025/portugal-spain_mtc1561449/live-stats.shtml'],
  [258, '2025-09-04', '8819812581077317680', '9003585776935192795',
    'https://site.api.espn.com/apis/site/v2/sports/soccer/fifa.worldq.uefa/summary?event=724973'],
  [259, '2025-09-07', '6515586097334504495', '82889446661514670',
    'https://site.api.espn.com/apis/site/v2/sports/soccer/fifa.worldq.uefa/summary?event=725002'],
  [307, '2026-06-15', '5680548097526951613', '8354096018166396640',
    'https://www.tntsports.co.uk/football/world-cup/2026/spain-cabo-verde_mtc1579463/live-stats.shtml'],
  [308, '2026-06-21', '6664266602620174418', '5131291984546822594',
    'https://www.tntsports.co.uk/football/world-cup/2026/spain-saudi-arabia_mtc1579461/live-stats.shtml'],
  [309, '2026-06-26', '4243788600582195307', '897174955244023110',
    'https://www.tntsports.co.uk/football/world-cup/2026/uruguay-spain_mtc1579459/live-stats.shtml'],
  [311, '2026-07-06', '5192864745376014475', '6673742449119303039',
    'https://www.tntsports.co.uk/football/world-cup/2026/portugal-spain_mtc1579505/live-stats.shtml'],
  [312, '2026-07-10', '2919328408696410516', '3639855793579744053',
    'https://www.tntsports.co.uk/football/world-cup/2026/spain-belgium_mtc1579514/live-stats.shtml'],
  [314, '2026-07-19', '2573811575666742811', '6595531576210655559',
    'https://www.tntsports.co.uk/football/world-cup/2026/spain-argentina_mtc1579519/live-stats.shtml'],
  [326, '2026-09-26', '1140440291661362269', '6023420846570399631',
    'https://playerstats.football/fixture/england/spain/2026-09-26'],
  [327, '2026-09-29', '5042038725616351690', '123784490354385367',
    'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.nations/summary?event=401861084'],
  [328, '2026-10-03', '2536390454505578351', '2428861656331766439',
    'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.nations/summary?event=401861118'],
  [329, '2026-10-06', '6757825457256851105', '3557821530118254829',
    'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.nations/summary?event=401861137'],
];

for (const [id, date, player, match, confirmation, report] of playerCells) {
  const row = matchLedger.find(r => r.id === id && r.date === date);
  if (!row || !/^\d+$/.test(player) || !/^\d+$/.test(match)) throw new Error('Invalid match comparator #' + id);
  const { team, opponent, competition, score } = row;
  const url = 'https://www.footballtoday.net/api/comparator/matchStatPlayer-' + player + '?&matchId=' + match;
  const sources = [{ name: 'Football Today', url }, publisher(confirmation)];
  if (report) sources.push({ name: 'Match report', url: report });
  penaltyReports.push({ id, date, team, opponent, competition, score, stats: { penalties_won: 0 }, sources });
}

// Team-level exclusion, not a zero-filled player feed. The reviewed team had
// no attempts (null winner), or exactly one, won by the named teammate.
// ESPN penaltyKickShots + events, or full commentary for Copa matches,
// cross-checked with FotMob shots and events including missed penalties.
// #159 and #219: opposition only; #245: overturned; #288: exclude own goal.
const cupAndFriendlyReviews = [
  [158, '2024-01-11', 'Osasuna', '2-0', 689480, null],
  [159, '2024-01-14', 'Real Madrid', '1-4', 695633, null],
  [217, '2025-01-08', 'Athletic Club', '2-0', 712533, null],
  [218, '2025-01-12', 'Real Madrid', '5-2', 712534, 'Gavi'],
  [219, '2025-01-15', 'Betis', '5-1', 729687, null],
  [229, '2025-02-25', 'Atletico Madrid', '4-4', 732586, null],
  [238, '2025-04-02', 'Atletico Madrid', '1-0', 732588, null],
  [245, '2025-04-26', 'Real Madrid', '3-2', 735156, null],
  [276, '2025-12-16', 'Guadalajara', '2-0', 762534, null],
  [279, '2026-01-07', 'Athletic Club', '5-0', 748115, null],
  [280, '2026-01-11', 'Real Madrid', '3-2', 748117, null],
  [281, '2026-01-15', 'R. Racing Club', '2-0', 401846959, null],
  [286, '2026-02-03', 'Albacete', '2-1', 401856363, null],
  [288, '2026-02-12', 'Atletico Madrid', '0-4', 401859849, null],
  [292, '2026-03-03', 'Atletico Madrid', '3-0', 401859850, 'Pedri'],
  [300, '2026-03-27', 'Serbia', '3-0', 401865041, null],
  [301, '2026-03-31', 'Egypt', '0-0', 401851847, null],
];

for (const [id, date, opponent, score, eventId, awardedTo] of cupAndFriendlyReviews) {
  const row = matchLedger.find(r => r.id === id && r.date === date && r.opponent === opponent && r.score === score);
  const spain = id === 300 || id === 301;
  const cup = [158, 159, 217, 218, 279, 280].includes(id) ? 'Supercopa de Espana' : 'Copa del Rey';
  if (!row || row.team !== (spain ? 'Spain' : 'Barcelona') || row.competition !== (spain ? 'Friendly' : cup)) {
    throw new Error('Unexpected cup or friendly fixture #' + id);
  }
  const sources = [
    { name: 'FotMob', url: row.url },
    { name: 'ESPN', url: 'https://www.espn.com/soccer/commentary/_/gameId/' + eventId },
  ];
  if (id === 218 && awardedTo === 'Gavi') {
    sources.push({ name: 'Real Madrid', url: 'https://www.realmadrid.com/en-US/news/football/first-team/reports/cronica-final-supercopa-de-espana-12-01-2025' });
  } else if (id === 292 && awardedTo === 'Pedri') {
    sources.push({ name: 'AS', url: 'https://as.com/futbol/copa_del_rey/es-penalti-de-pubill-a-pedri-da-rodilla-contra-rodilla-f202603-n/' });
  } else if (awardedTo !== null || id === 218 || id === 292) {
    throw new Error('Unreviewed penalty winner #' + id);
  }
  penaltyReports.push({ id, date, team: row.team, opponent, competition: row.competition, score, stats: { penalties_won: 0 }, sources });
}
