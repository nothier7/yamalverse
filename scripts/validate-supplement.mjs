import assert from 'node:assert/strict';
import { penaltyReports } from './backfills/penalties-won.mjs';
import recoveryReports from './backfills/recoveries-fotmob.json' with { type: 'json' };
import reconciledReviews from './backfills/supplemental-026.json' with { type: 'json' };
import friendlyReviews from './backfills/supplemental-025.json' with { type: 'json' };
import crossReviews from './backfills/supplemental-024.json' with { type: 'json' };
import matchReviews from './backfills/supplemental-023.json' with { type: 'json' };
import internationalReviews from './backfills/supplemental-022.json' with { type: 'json' };
import creationReviews from './backfills/supplemental-021.json' with { type: 'json' };

const matchEvidence = [...creationReviews, ...internationalReviews, ...matchReviews, ...crossReviews, ...friendlyReviews, ...reconciledReviews];

const fo = 'https://footholics.com';
const tube = 'https://thefootballtube.com';
const muse = 'https://www.statmuse.com';
const alertFoot = 'https://www.lalertefoot.com';
const fotmob = 'https://www.fotmob.com';
const fantasy = 'https://www.futbolfantasy.com';
const news = 'https://www.fcbarcelonanoticias.com';
const fox = 'https://www.foxsports.com';
const espn = 'https://www.espn.com';
const nonLeagueKeys = new Map([
  [159, 'https://alargue.com/partidos/d/81cdfc72-be92-4050-b7bd-044d791979ad'],
  [161, 'https://scoutingstats.ai/copa-del-rey/athletic-club-v-fc-barcelona/19070515'],
  [234, 'https://scoutingstats.ai/uefa-nations-league/netherlands-v-spain/19330536'],
  [235, 'https://scoutingstats.ai/uefa-nations-league/spain-v-netherlands/19330537'],
  [300, 'https://scoutingstats.ai/friendly-international/spain-v-serbia/19690090'],
  [301, 'https://scoutingstats.ai/friendly-international/spain-v-egypt/19647810'],
  [311, fantasy + '/jugadores/lamine-yamal/world-cup-2026'],
]);
const leagueKeys = new Map([
  [131, '/en-GB/match/temporada-2023-2024-laliga-easports-villarreal-cf-fc-barcelona-3'],
  [201, '/en-ES/match/temporada-2024-2025-laliga-ea-sports-villarreal-cf-fc-barcelona-6'],
  [207, '/en-ES/match/temporada-2024-2025-laliga-ea-sports-fc-barcelona-sevilla-fc-10'],
]);
const crossingReports = new Map([
  [197, ['https://www.enpelotas.com/en/soccer/matches/serbia-vs-spain-n-810450', 3, 10]],
  [235, ['https://www.enpelotas.com/en/soccer/matches/spain-vs-netherlands-n-810621', 1, 3]],
  [253, ['https://www.365scores.com/es/news/estadisticas-lamine-yamal-hoy-vs-francia/', 1, 1]],
  [258, ['https://www.365scores.com/es/news/lamine-yamal-como-jugo-vs-bulgaria/', 2, 7]],
  [327, ['https://www.enpelotas.com/futbol/partidos/spain-vs-croatia-n-810337', 1, 3]],
]);
const spainFoulReports = new Map([
  ['UEFA Euro Qualifying', ['uefa.euroq', 'qualifications-euro']],
  ['UEFA Euro', ['uefa.euro', 'euro']],
  ['WCQ', ['fifa.worldq.uefa', 'qualifications-coupe-du-monde-europe']],
  ['Friendly', ['fifa.friendly', 'matchs-amicaux']],
  ['FIFA World Cup', ['fifa.world', 'coupe-du-monde']],
  ['UEFA Nations League', ['uefa.nations', null]],
]);

function playerLog(team, competition, date) {
  const year = Number(date.slice(0, 4));
  if (team === 'Spain') {
    if (competition === 'UEFA Euro') return 'eurocopa-' + year;
    if (competition === 'FIFA World Cup') return 'world-cup-' + year;
    return null;
  }
  const slug = new Map([['Copa del Rey', 'copa-del-rey'], ['Supercopa de Espana', 'supercopa-espana'],
    ['Champions Lg', 'champions'], ['La Liga', 'laliga']]).get(competition);
  if (team !== 'Barcelona' || !slug) return null;
  const start = year - Number(date.slice(5, 7) < '07');
  return slug + '-' + String(start).slice(2) + '-' + String(start + 1).slice(2);
}

export function validateSupplement(report) {
  const { id, date, team, competition, stats, sources, check = {} } = report;
  const fields = Object.keys(stats);
  const isLeague = competition === 'La Liga';
  const isEurope = competition === 'Champions Lg';
  const urls = sources.map(({ url }) => new URL(url));
  const hosts = new Set(urls.map(url => url.origin));
  const pair = (a, b) => hosts.size === 2 && hosts.has(a) && hosts.has(b);
  const only = (...keys) => fields.every(key => keys.includes(key));
  const invalid = 'Invalid supplemental evidence for #' + id;
  assert.ok(fields.length > 0 && Object.values(stats).every(v => Number.isSafeInteger(v) && v >= 0), invalid);
  if (stats.penalties_won === 0) {
    const reviewed = penaltyReports.find(row => row.id === id);
    assert.ok(reviewed, invalid);
    assert.deepEqual(report, reviewed, invalid);
    return;
  }
  // A fixture can be reviewed in several batches for different fields.
  const reviewed = matchEvidence.find(row => row.id === id && fields.some(key => key in row.stats));
  if (reviewed) {
    const fixture = recoveryReports.find(row => row.id === id);
    assert.ok(fixture && fixture.team === team && fixture.date === date &&
      fixture.opponent === report.opponent && fixture.score === report.score && fixture.competition === competition, invalid);
    assert.deepEqual(report, reviewed, invalid);
    if ('duels_attempted' in reviewed.stats) {
      // Keep the same provider definition as the archived wins, not FotMob's alternate count.
      const won = stats.duels_won ?? check.duels_won;
      assert.ok(Number.isSafeInteger(won) && won >= 0 && won <= stats.duels_attempted, invalid);
      const when = new Date(date).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' }).replace(',', '');
      assert.ok((isLeague || isEurope) && hosts.size >= 2, invalid);
      for (const [index, metric] of ['(duels won + duels lost)', 'duels won', 'duels lost'].entries()) {
        const query = new URLSearchParams({ l: isEurope ? 'ucl' : 'laliga', q: 'Lamine Yamal ' + metric + ' on ' + when });
        assert.equal(sources[index]?.url, muse + '/fc/ask?' + query, invalid);
      }
    } else {
      assert.equal(sources[0]?.url, fixture.url, invalid);
    }
    return;
  }
  if (id === 318 && only('big_chances_created')) {
    const fixture = recoveryReports.find(row => row.id === id);
    assert.ok(fixture && team === fixture.team && date === fixture.date && competition === fixture.competition &&
      report.opponent === fixture.opponent && report.score === fixture.score && urls.length === 2 &&
      urls.some(u => u.href === fixture.url) && urls.some(u => u.href === 'https://www.sofascore.com/news/laliga-round-4-team-of-the-week-3-4-3-that-delivered'), invalid);
    assert.deepEqual(check, {}, invalid);
    assert.deepEqual(stats, { big_chances_created: 1 }, invalid);
    return;
  }
  if ((only('key_passes') && (nonLeagueKeys.has(id) || leagueKeys.has(id))) ||
      (only('crosses_completed', 'crosses_attempted') && crossingReports.has(id))) {
    const fixture = recoveryReports.find(r => r.id === id && r.date === date && r.team === team && r.competition === competition);
    const has = href => urls.some(u => u.href === href);
    assert.ok(fixture && has(fixture.url), invalid);
    if (only('key_passes') && leagueKeys.has(id)) {
      assert.ok(urls.length === 3 && has('https://www.laliga.com' + leagueKeys.get(id)) &&
        has(muse + '/fc/ask?l=laliga&q=Lamine+Yamal+key+passes+on+' + date), invalid);
      assert.deepEqual(check, { assists: 1 }, invalid);
      assert.deepEqual(stats, { key_passes: id === 131 ? 0 : 2 }, invalid);
    } else if (only('key_passes')) {
      assert.ok(urls.length === 2 && has(nonLeagueKeys.get(id)), invalid);
      assert.deepEqual(check, { assists: 0 }, invalid);
      assert.deepEqual(stats, { key_passes: 0 }, invalid);
    } else {
      const [report, completed, attempted] = crossingReports.get(id);
      assert.ok(urls.length === 2 && has(report), invalid);
      assert.deepEqual(check, {}, invalid);
      assert.deepEqual(stats, { crosses_completed: completed, crosses_attempted: attempted }, invalid);
    }
    return;
  }
  if (pair(fantasy, espn) || (team === 'Barcelona' && pair(alertFoot, espn))) {
    const fixture = recoveryReports.find(r => r.id === id && r.date === date && r.team === team && r.competition === competition);
    const spain = team === 'Spain';
    const season = Number(date.slice(0, 4)) - Number(!spain && date.slice(5, 7) < '07');
    const code = spain ? spainFoulReports.get(competition)?.[0]
      : new Map([['Champions Lg', 'uefa.champions'], ['Copa del Rey', 'esp.copa_del_rey'],
        ['Supercopa de Espana', 'esp.super_cup']]).get(competition);
    const slug = playerLog(team, competition, date);
    const secondary = competition === 'Supercopa de Espana'
      ? alertFoot + '/joueur/lamine-yamal-386828/supercoupe-d-espagne'
      : fantasy + '/jugadores/lamine-yamal/' + slug;
    const player = espn + '/soccer/player/matches/_/id/362150/type/' + code + '/season/' + season
      + '/team/' + (spain ? 164 : 83) + '/lamine-yamal';
    assert.ok(fixture && slug && code && urls.length === 2 && urls.some(u => u.href === secondary)
      && urls.some(u => u.href === player), invalid);
    assert.deepEqual(check, {}, invalid);
    assert.deepEqual(stats, { fouls_drawn: 0 }, invalid);
    return;
  }
  if (hosts.has(fantasy) || hosts.has(news)) {
    const fixture = recoveryReports.find(row => row.id === id && row.team === team && row.date === date && row.competition === competition);
    assert.ok(fixture, invalid);
    const hasUrl = href => urls.some(url => url.href === href);
    const slug = playerLog(team, competition, date);
    const hasLog = slug && hasUrl(fantasy + '/jugadores/lamine-yamal/' + slug);
    if (id === 277 && only('key_passes')) {
      assert.ok(hasLog && urls.length === 3 && hasUrl(fixture.url) && hasUrl(
        'https://www.laliga.com/en-ES/match/temporada-2025-2026-laliga-ea-sports-villarreal-cf-fc-barcelona-17'), invalid);
      assert.deepEqual(check, { assists: 0 }, invalid);
      assert.equal(stats.key_passes, 6, invalid);
      return;
    }
    if (team === 'Spain' && only('big_chances_created')) {
      const tournament = competition === 'UEFA Euro' && id === 188
        ? fotmob + '/en-GB/leagues/50/stats/season/18307/players/big_chance_created/euro'
        : competition === 'FIFA World Cup' && id >= 307 && id <= 312
          ? fotmob + '/leagues/77/stats/season/24254/players/big_chance_created/team/6720/spain' : null;
      assert.ok(tournament && hasLog && urls.length === 3 && hasUrl(fixture.url) && hasUrl(tournament), invalid);
      assert.deepEqual(check, {}, invalid);
      assert.equal(stats.big_chances_created, 0, invalid);
      return;
    }
    assert.equal(urls.length, 2, invalid);
    const superCupKeys = competition === 'Supercopa de Espana' && only('key_passes');
    assert.deepEqual(check, superCupKeys ? { assists: 0 } : {}, invalid);
    if (hosts.has(news)) {
      const article = news + '/en/football/lamine-yamal-pointed-out-after-the-spain-portugal-final_312996_102.html';
      assert.ok(id === 254 && urls.some(u => u.href === fixture.url) && urls.some(u => u.href === article), invalid);
      assert.deepEqual(stats, { crosses_completed: 0, crosses_attempted: 5 }, invalid);
      return;
    }
    assert.ok(hasLog, invalid);
    if (pair(fantasy, muse)) {
      assert.ok(isEurope && only('big_chances_created') && stats.big_chances_created === 0 &&
        urls.some(u => u.href === muse + '/fc/ask?l=ucl&q=Lamine+Yamal+big+chances+created+on+' + date), invalid);
    } else {
      assert.ok(urls.some(u => u.href === fixture.url), invalid);
      assert.ok((superCupKeys && stats.key_passes === 0) ||
        (competition === 'Copa del Rey' && only('big_chances_created')) ||
        (only('crosses_completed', 'crosses_attempted') && stats.crosses_completed <= stats.crosses_attempted), invalid);
    }
    return;
  }
  if (team === 'Barcelona' && hosts.has(fotmob) &&
      ((isEurope && only('key_passes')) || (isLeague && only('duels_won', 'duels_attempted')))) {
    const fixture = recoveryReports.find(row => row.id === id && row.team === team && row.date === date && row.competition === competition);
    assert.ok(fixture && urls.length === 2 && urls.some(url => url.href === fixture.url), invalid);
    if (isEurope) {
      assert.deepEqual(check, { assists: 0 }, invalid);
      assert.ok(stats.key_passes === 0 && pair(fotmob, muse) && urls.some(url =>
        url.href === muse + '/fc/ask?l=ucl&q=Lamine+Yamal+key+passes+on+' + date), invalid);
    } else {
      const year = Number(date.slice(0, 4)) - Number(date.slice(5, 7) < '07');
      const season = year + '%2F' + (year + 1);
      const matches = fo + '/jugador.php?eq=83&j=Lamine+Yamal&t=' + season + '&v=partidos';
      const tubeLog = tube + '/en/players/lamine-yamal-52943/la-liga-140/' + year + '-' + String(year + 1).slice(2);
      assert.deepEqual(check, {}, invalid);
      assert.ok(stats.duels_won <= stats.duels_attempted && urls.some(url => url.href === matches || url.href === tubeLog), invalid);
    }
    return;
  }
  assert.deepEqual(Object.keys(check), 'duels_attempted' in stats && !('duels_won' in stats) ? ['duels_won'] : [], invalid);
  if (team === 'Barcelona' && 'big_chances_created' in stats && ['Copa del Rey', 'Supercopa de Espana'].includes(competition)) {
    assert.ok(urls.length === 2 && (competition === 'Copa del Rey'
      ? only('big_chances_created') && pair(fotmob, 'https://www.footballtoday.net')
      : only('big_chances_created', 'crosses_completed', 'crosses_attempted')
        && stats.crosses_completed <= stats.crosses_attempted && pair(fotmob, 'https://www.camel1.to')), invalid);
    return;
  }
  if ('crosses_attempted' in stats || 'crosses_completed' in stats) {
    assert.ok(only('crosses_completed', 'crosses_attempted') && stats.crosses_completed <= stats.crosses_attempted, invalid);
    if (team === 'Spain' && ['UEFA Euro', 'FIFA World Cup'].includes(competition)) {
      assert.ok(urls.length === 2 && pair(fotmob, fox)
        && urls.some(u => u.origin === fotmob && /^\/match\/\d+$/.test(u.pathname))
        && urls.some(u => u.origin === fox && u.pathname === '/soccer/lamine-yamal-nasraqui-ebana-player'
          && /^[1-9]\d*$/.test(u.searchParams.get('p'))), invalid);
      return;
    }
    assert.ok(urls.length === 3 && ((isLeague && pair(fo, muse)) ||
      (isEurope && (pair(fox, muse) || pair(fotmob, muse) || pair('https://www.rotowire.com', muse)))), invalid);
    for (const metric of ['completed', 'attempted']) {
      assert.ok(urls.some(url => url.origin === muse && url.searchParams.get('l') === (isLeague ? 'laliga' : 'ucl')
        && url.searchParams.get('q') === 'Lamine Yamal crosses ' + metric + ' on ' + date), invalid);
    }
    return;
  }
  assert.equal(urls.length, 2, invalid);
  if (team === 'Spain' && hosts.has(espn)) {
    const reports = spainFoulReports.get(competition);
    assert.ok(only('fouls_drawn') && reports, invalid);
    const [code, slug] = reports;
    const year = date.slice(0, 4);
    const first = espn + '/soccer/player/matches/_/id/362150/type/' + code + '/season/' + year + '/team/164/lamine-yamal';
    if (pair(espn, 'https://fbref.com')) {
      const fixture = recoveryReports.find(r => r.id === id && r.date === date && r.team === team && r.competition === competition);
      const log = id === 328 ? '2026-2027/c677/summary' : [133, 134].includes(id) ? '2024/misc' : null;
      const second = 'https://fbref.com/en/players/82ec26c1/matchlogs/' + log + '/Lamine-Yamal-Match-Logs';
      assert.ok(fixture && log && urls.some(u => u.href === first) && urls.some(u => u.href === second), invalid);
      assert.deepEqual(stats, { fouls_drawn: 0 }, invalid);
      return;
    }
    const second = slug ? alertFoot + '/joueur/lamine-yamal-386828/' + slug
      : tube + '/en/players/lamine-yamal-52943/uefa-nations-league-5/2026-27?matchStats=discipline';
    assert.ok((slug || year === '2026') && urls.some(u => u.href === first) && urls.some(u => u.href === second), invalid);
    return;
  }
  if (isEurope && only('fouls_drawn') && pair(alertFoot, muse)) {
    assert.ok(urls.some(url => url.origin === muse && url.searchParams.get('l') === 'ucl'
      && url.searchParams.get('q') === 'Lamine Yamal fouls drawn on ' + date), invalid);
    return;
  }
  if ('penalties_won' in stats) {
    assert.ok(only('penalties_won') && stats.penalties_won > 0 && (
      (isLeague && pair('https://www.laliga.com', 'https://www.fcbarcelona.com')) ||
      (competition === 'FIFA World Cup' && pair('https://www.sportingnews.com', tube))
    ), invalid);
    return;
  }
  if ('big_chances_created' in stats) {
    if (team === 'Spain') {
      const report = recoveryReports.find(row => row.id === id && row.team === team && row.date === date && row.competition === competition);
      assert.ok(only('big_chances_created') && report && pair(fotmob, 'https://www.footballtoday.net') &&
        urls.some(url => url.href === report.url || url.href === report.url.split('?')[0]) &&
        urls.some(url => url.origin === 'https://www.footballtoday.net' && /^\/livescore\/\d+-/.test(url.pathname)), invalid);
      return;
    }
    assert.ok(only('big_chances_created') && (isLeague || isEurope)
      && pair(isLeague ? fo : 'https://www.fotmob.com', muse), invalid);
    return;
  }
  if ('duels_attempted' in stats || 'duels_won' in stats) {
    const won = stats.duels_won ?? check.duels_won;
    assert.ok(Number.isSafeInteger(won) && won >= 0 && won <= stats.duels_attempted, invalid);
  }
  assert.ok(isLeague
    ? (pair(fo, muse) && only('key_passes', 'fouls_drawn')) ||
      (pair(fo, tube) && only('duels_attempted', 'duels_won', 'fouls_drawn'))
    : pair(tube, alertFoot) && only('key_passes', 'duels_attempted', 'duels_won', 'fouls_drawn'), invalid);
}
