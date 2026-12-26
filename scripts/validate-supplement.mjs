import assert from 'node:assert/strict';
import recoveryReports from './backfills/recoveries-fotmob.json' with { type: 'json' };

const fo = 'https://footholics.com';
const tube = 'https://thefootballtube.com';
const muse = 'https://www.statmuse.com';
const alertFoot = 'https://www.lalertefoot.com';
const fotmob = 'https://www.fotmob.com';
const fox = 'https://www.foxsports.com';
const espn = 'https://www.espn.com';
const spainFoulReports = new Map([
  ['UEFA Euro Qualifying', ['uefa.euroq', 'qualifications-euro']],
  ['UEFA Euro', ['uefa.euro', 'euro']],
  ['WCQ', ['fifa.worldq.uefa', 'qualifications-coupe-du-monde-europe']],
  ['Friendly', ['fifa.friendly', 'matchs-amicaux']],
  ['FIFA World Cup', ['fifa.world', 'coupe-du-monde']],
  ['UEFA Nations League', ['uefa.nations', null]],
]);

export function validateSupplement({ id, date, team, competition, stats, sources, check = {} }) {
  const fields = Object.keys(stats);
  const isLeague = competition === 'La Liga';
  const isEurope = competition === 'Champions Lg';
  const urls = sources.map(({ url }) => new URL(url));
  const hosts = new Set(urls.map(url => url.origin));
  const pair = (a, b) => hosts.size === 2 && hosts.has(a) && hosts.has(b);
  const only = (...keys) => fields.every(key => keys.includes(key));
  const invalid = 'Invalid supplemental evidence for #' + id;
  assert.ok(fields.length > 0 && Object.values(stats).every(v => Number.isSafeInteger(v) && v >= 0), invalid);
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
