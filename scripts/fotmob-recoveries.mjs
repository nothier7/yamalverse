import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const aliases = new Map([
  ['Real Betis', 'Betis'], ['Real Valladolid', 'Valladolid'], ['FC Porto', 'Porto'],
  ['Borussia Dortmund', 'Dortmund'], ['FK Crvena Zvezda', 'Red Star'], ['Turkiye', 'Turkey'],
  ['CD Guadalajara', 'Guadalajara'], ['Racing Santander', 'R. Racing Club'],
  ['Deportivo A Coruña', 'Deportivo Coruna'], ['Eintracht Frankfurt', 'Frankfurt'],
  ['FC København', 'FC Copenhagen'], ['Newcastle United', 'Newcastle'], ['Paris Saint-Germain', 'Paris S-G'],
  ['Royal Antwerp', 'Antwerp'], ['Shakhtar Donetsk', 'Shaktar'], ['Bayern München', 'Bayern Munich'],
]);

const leagues = new Map([
  ['La Liga', /^LaLiga$/], ['Copa del Rey', /^Copa del Rey$/], ['Supercopa de Espana', /^Super Cup$/],
  ['Champions Lg', /^Champions League( Grp\. [A-Z]| Final Stage)?$/],
  ['FIFA World Cup', /^World Cup( Grp\. [A-Z]| Final Stage)?$/],
  ['UEFA Euro', /^EURO( Grp\. [A-Z]| Final Stage)?$/],
  ['UEFA Euro Qualifying', /^EURO Qualification\b/], ['WCQ', /^World Cup Qualification UEFA\b/],
  ['UEFA Nations League', /^UEFA Nations League\b/], ['Friendly', /^Friendlies$/], ['Friendlies (M)', /^Friendlies$/],
]);

export function extractRecoveries(matchId, fixture, report, timeZone = 'UTC') {
  const { id, date, team, opponent, competition, score } = fixture;
  assert.ok(Number.isSafeInteger(id) && id > 0 && /^[1-9]\d*$/.test(matchId), 'Missing match ID');
  const embedded = report.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s);
  const data = JSON.parse(embedded?.[1] ?? report);
  const { general, content, header } = data.props?.pageProps ?? data;
  assert.ok(general?.finished === true && String(general.matchId) === String(matchId), 'Check FotMob match ID and status');
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone }).format(new Date(general.matchTimeUTCDate));
  assert.equal(day, date, 'Check match date and venue time zone');
  assert.ok(leagues.get(competition)?.test(general.leagueName), 'Check competition');

  const home = general.homeTeam.name === team;
  const side = home ? general.homeTeam : general.awayTeam;
  const other = home ? general.awayTeam.name : general.homeTeam.name;
  const teamId = team === 'Barcelona' ? 8634 : team === 'Spain' ? 6720 : null;
  assert.ok(teamId && side.name === team && Number(side.id) === teamId, 'Check team');
  assert.equal((aliases.get(other) ?? other).normalize('NFD').replace(/\p{M}/gu, ''), opponent, 'Check opponent');
  const goals = header?.status?.scoreStr?.match(/^(\d+)\s*-\s*(\d+)$/)?.slice(1);
  assert.ok(goals && (home ? goals : goals.reverse()).join('-') === score, 'Check team-first score');

  const player = content?.playerStats?.[1467236];
  assert.ok(String(player?.id) === '1467236' && player.name === 'Lamine Yamal' &&
    player.teamName === team && Number(player.teamId) === teamId, 'Check player identity');
  const fields = player.stats?.map(group => group.stats?.Recoveries).filter(field => field !== undefined);
  const count = fields?.[0]?.stat?.value;
  assert.ok(fields?.length === 1 && fields[0]?.key === 'recoveries' && fields[0].stat?.type === 'integer' &&
    Number.isSafeInteger(count) && count >= 0, 'Expected one explicit Recoveries count');
  return {
    id, date, team, opponent, competition, score, ball_recoveries: count,
    url: 'https://www.fotmob.com/match/' + matchId + '?player=1467236',
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [matchId, fixture, timeZone, ...extra] = process.argv.slice(2);
    assert.ok(matchId && fixture && !extra.length,
      'Usage: node scripts/fotmob-recoveries.mjs FOTMOB_ID FIXTURE_JSON [VENUE_TIMEZONE] < report.html');
    console.log(JSON.stringify(extractRecoveries(matchId, JSON.parse(fixture), readFileSync(0, 'utf8'), timeZone), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
