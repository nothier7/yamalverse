import { pathToFileURL } from 'node:url';
import { teamSheets } from '../src/app/lib/availability.ts';
import { parseEventSummary, teams, validEventId } from '../src/app/lib/matchday.ts';
import { SITE_ORIGIN } from '../src/app/lib/siteOrigin.ts';

const hour = 3600_000;
const espn = 'https://site.api.espn.com/apis/site/v2/sports/soccer/all/';

async function get(request, url) {
  const result = await request(url, { redirect: 'error', signal: AbortSignal.timeout(10000) });
  if (!result.ok) throw Error('Unavailable');
  return result;
}

async function homepage(request, now, sheets) {
  const html = await (await get(request, SITE_ORIGIN + '/')).text();
  const latest = html.match(/<section aria-labelledby="latest-match-title"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  const shown = latest?.match(/<time datetime="(\d{4}-\d\d-\d\d)"/i)?.[1];
  const verified = sheets.findLast(sheet => sheet.id !== null)?.date;
  const issues = [];
  if (!shown || !Number.isFinite(Date.parse(shown))) {
    issues.push('Cannot verify the latest homepage appearance.');
  } else if (shown < verified && now >= Date.parse(verified) + 30 * hour) {
    issues.push('Homepage behind verified appearance ' + verified + '. Check the published revision and cache.');
  }

  const card = html.match(/<aside aria-labelledby="home-insight-title"[^>]*>([\s\S]*?)<\/aside>/)?.[1];
  if (card?.includes('>AI insight<')) {
    const published = Date.parse(card.match(/<time datetime="([^"]+)"/i)?.[1]);
    if (!(published <= now && published >= Date.parse(shown) && published + 12 * hour > now)) {
      issues.push('Expired or invalid AI insight visible. Check homepage cache invalidation.');
    }
  } else if (!card?.includes('Form guide')) {
    issues.push('Cannot verify the homepage insight or form guide.');
  } else if (!shown || now >= Date.parse(shown) + 36 * hour) {
    // An appearance can retire yesterday's insight before today's scheduled run.
    issues.push('Homepage shows the form guide past the match-day grace period. Inspect Refresh AI insight.');
  }
  return issues;
}

async function pendingAppearance(request, team, game, now) {
  const { id, date } = game;
  const label = team + ' ' + date.slice(0, 10) + ' (ESPN ' + id + ')';
  const data = await (await get(request, espn + 'summary?event=' + id)).json();
  const event = parseEventSummary(data, id, now);
  if (event?.kind !== 'final' || event.fixture.team !== team ||
      Date.parse(event.fixture.kickoff) !== Date.parse(date)) return label + ': verify final result.';
  if (event.participation === 'absent' || event.participation === 'unused') return null;
  if (event.participation === 'unknown') return label + ': verify the lineup before importing.';
  return label + ': verify the match import and post-match evidence.';
}

async function checkTeam(request, team, now, sheets) {
  const board = await (await get(request, espn + 'teams/' + teams[team] + '/schedule')).json();
  if (board?.team?.id !== teams[team] || !Array.isArray(board.events)) throw Error('Invalid schedule');
  const reviewed = new Set(sheets.filter(s => s.team === team).map(s => s.date));
  const issues = [];
  for (const event of board.events) {
    const game = event.competitions?.find(c => c.id === event.id);
    if (!game || !validEventId(game.id) || typeof game.date !== 'string' || !/^\d{4}-\d\d-\d\dT/.test(game.date) ||
        !Number.isFinite(Date.parse(game.date)) || typeof game.status?.type?.completed !== 'boolean') {
      throw Error('Invalid fixture');
    }
    const elapsed = now - Date.parse(game.date);
    if (!game.status.type.completed || elapsed < 6 * hour || elapsed > 45 * 24 * hour ||
        reviewed.has(game.date.slice(0, 10)) || (team === 'Barcelona' &&
        ['club.friendly', 'esp.joan_gamper'].includes(event.league?.slug))) continue;
    const issue = await pendingAppearance(request, team, game, now)
      .catch(() => team + ' summary unavailable for ESPN ' + game.id + '. Verify the lineup.');
    if (issue) issues.push(issue);
  }
  return issues;
}

// A successful reconciliation only checked rows that already existed. Independently
// verify the public result and the two teams' completed fixtures, without credentials.
export async function checkFreshness({ request = fetch, now = Date.now(), sheets = teamSheets } = {}) {
  const groups = await Promise.all([
    homepage(request, now, sheets).catch(() => ['Homepage unavailable for freshness check.']),
    ...Object.keys(teams).map(team => checkTeam(request, team, now, sheets)
      .catch(() => [team + ' verification unavailable. Check ESPN results and lineups.'])),
  ]);
  return groups.flat();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const issues = await checkFreshness();
  for (const issue of issues) console.error('::error::' + issue);
  if (issues.length) process.exitCode = 1;
  else console.info('Homepage and recent Barcelona and Spain fixtures checked.');
}
