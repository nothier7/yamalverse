import assert from 'node:assert/strict';

const fo = 'https://footholics.com';
const tube = 'https://thefootballtube.com';
const muse = 'https://www.statmuse.com';
const alertFoot = 'https://www.lalertefoot.com';

export function validateSupplement({ id, date, competition, stats, sources, check = {} }) {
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
  if ('crosses_attempted' in stats || 'crosses_completed' in stats) {
    assert.ok(only('crosses_completed', 'crosses_attempted') && stats.crosses_completed <= stats.crosses_attempted, invalid);
    assert.ok(urls.length === 3 && ((isLeague && pair(fo, muse)) ||
      (isEurope && (pair('https://www.foxsports.com', muse) || pair('https://www.rotowire.com', muse)))), invalid);
    for (const metric of ['completed', 'attempted']) {
      assert.ok(urls.some(url => url.origin === muse && url.searchParams.get('l') === (isLeague ? 'laliga' : 'ucl')
        && url.searchParams.get('q') === 'Lamine Yamal crosses ' + metric + ' on ' + date), invalid);
    }
    return;
  }
  assert.equal(urls.length, 2, invalid);
  if ('penalties_won' in stats) {
    assert.ok(only('penalties_won') && stats.penalties_won > 0 && (
      (isLeague && pair('https://www.laliga.com', 'https://www.fcbarcelona.com')) ||
      (competition === 'FIFA World Cup' && pair('https://www.sportingnews.com', tube))
    ), invalid);
    return;
  }
  if ('big_chances_created' in stats) {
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
