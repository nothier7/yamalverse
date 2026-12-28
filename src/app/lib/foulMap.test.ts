import test from 'node:test';
import assert from 'node:assert/strict';
import archive from '../../../scripts/backfills/espn-fouls-drawn.json' with { type: 'json' };
import context from '../../../scripts/backfills/espn-match-context.json' with { type: 'json' };
import { foulMap, foulPosition } from './foulMap.ts';
import { foulBreakdown, foulCardFilters, foulMapLocation, foulZones, selectFouls } from './foulMapSelection.ts';
import { languageHref } from './locale.ts';
import { pressurePath } from './pressure.ts';
import { siteLanguages } from './siteLanguages.ts';

const club = { team: 'Club', competition: 'all', period: null } as const;
const spain = { ...club, team: 'International' } as const;

test('changing the pitch filters preserves the URL, scatter state and hash for refresh and language switches', () => {
  const extras = 'period=season%3A2024%2F25&competition=all&min=90&opponent=real-madrid';
  const initial = new URL('https://www.yamalverse.com/fouls-drawn?' + extras + '&utm_source=statcard&card=yellow&card=red#foul-map');
  const next = new URL(foulMapLocation(initial, 'right', 'red'), initial);
  assert.equal(next.pathname, initial.pathname);
  assert.equal(next.hash, initial.hash);
  assert.equal(next.searchParams.get('utm_source'), 'statcard');
  assert.deepEqual(next.searchParams.getAll('card'), ['red']);
  for (const locale of siteLanguages) {
    const path = pressurePath(locale);
    assert.equal(languageHref(path, next.searchParams), path + '?view=map&' + extras + '&zone=right&card=red');
  }
  assert.equal(foulMapLocation(next, 'all', 'all'), '?' + extras + '&utm_source=statcard&view=map#foul-map');
  assert.equal(foulMapLocation({ search: '', hash: '' }, 'all', 'yellow'), '?view=map&card=yellow');
});

// Exercise every archived incident against an aligned fixture in ledger order.
// The site passes live totals instead; drift is tested separately below.
const rows = context.reports.map(({ id, date, opponent, team, score }, index) => {
  const item = archive.reports[index];
  assert.equal(item.id, id);
  return {
    id, date, opponent, team, result_score: score, competition: 'test', season: '2025/26', year: Number(date.slice(0, 4)),
    type: team === 'Barcelona' ? 'Club' as const : 'International' as const,
    fouls_drawn: id === archive.conflict.id ? archive.conflict.logged : (item.events ?? item.laliga ?? []).length,
  };
});

test('reconciled events retain their commentary clock, team and source; no guessed or disputed points', () => {
  const barca = foulMap(rows, club);
  const national = foulMap(rows, spain);
  assert.deepEqual([barca.verified, barca.games, national.verified, national.games], [170, 170, 38, 38]);
  const matches = [...barca.matches, ...national.matches];
  const fouls = matches.flatMap(m => m.events);
  assert.equal(fouls.length, 350);
  assert.equal(fouls.filter(f => f.position).length, 326);
  assert.equal(fouls.filter(f => f.zone === 'right').length, 146);
  assert.equal(fouls.filter(f => f.zone === 'penalty').length, 14);
  assert.equal(matches.find(m => m.id === 189)?.events[1].minute, '90+2′');
  assert.equal(matches.find(m => m.id === 217)?.events[0].player, 'Mikel Jauregizar');
  assert.equal(matches.filter(m => m.sources[0].name === 'LaLiga').length, 4);
  assert.deepEqual(matches.filter(m => m.events.some(f => !f.position)).map(m => m.id).sort(),
    [138, 217, 218, 276, 279, 280, 281, 311, 327, 338]);
});

test('Atlético includes only the five corroborated fouls and subsequent bookings, even if the log changes', () => {
  const row = rows.find(r => r.id === 288);
  assert.ok(row);
  const match = foulMap([row], club).matches[0];
  assert.deepEqual(match.sources, [
    { name: 'ESPN', url: 'https://www.espn.com/soccer/commentary/_/gameId/401859849' },
    { name: 'LaLiga', url: archive.conflict.source },
  ]);
  assert.deepEqual(match.events.map(f => f.minute), ['21′', '35′', '51′', '67′', '90+8′']);
  assert.deepEqual(match.events.filter(f => f.card).map(f => [f.player, f.card?.minute, f.card?.kind]), [
    ['Marcos Llorente', '51′', 'yellow'], ['Matteo Ruggeri', '90+8′', 'yellow'],
  ]);
  assert.equal(foulMap([{ ...row, fouls_drawn: 6 }], club).verified, 0);
});

test('a duplicated or disputed play in the review cannot qualify the fixture', () => {
  const row = rows.find(r => r.id === archive.conflict.id);
  assert.ok(row);
  const { confirmed, disputed } = archive.conflict;
  const first = confirmed[0];
  try {
    for (const replacement of [confirmed[1], disputed]) {
      confirmed[0] = replacement;
      assert.equal(foulMap([row], club).verified, 0);
    }
  } finally {
    confirmed[0] = first;
  }
});

test('half-pitch orientation matches Euro 2024 right flank, own half and attacking locations', () => {
  // ESPN #188 Albania 83′, #189 Georgia 50′, #190 Germany 31′,
  // #191 France 35′; orientation checked against the corresponding
  // Spain Foul Won events in StatsBomb Open Data (competition 55, season 282).
  const euro = foulMap(rows, { ...spain, period: 'year:2024' });
  const point = (id: number) => euro.matches.find(m => m.id === id)?.events[0].position;
  assert.deepEqual(point(188), { x: 63.9, y: 82.5 });
  assert.deepEqual(point(189), { x: 80.8, y: 54 });
  assert.deepEqual(point(190), { x: 58.6, y: 80.2 });
  assert.deepEqual(point(191), { x: 26.3, y: 97.1 });
  assert.equal(point(313), undefined);
});

test('percentage feed reverses the fouling team’s axis; contradictory commentary or unknown coordinates yield no dot', () => {
  assert.deepEqual(foulPosition('full', 'right', 15.4, 83.6), { x: 84.6, y: 83.6 });
  assert.deepEqual(foulPosition('full', 'defensive', 70.6, 94.2), { x: 29.4, y: 94.2 });
  assert.equal(foulPosition('full', 'right', 81.8, 15.4), null);
  assert.equal(foulPosition('full', 'defensive', 40.2, 2.8), null);
  assert.equal(foulPosition('full', 'attacking', 55.8, 32), null);
  assert.equal(foulPosition('half', 'defensive', null, null), null);
  assert.equal(foulPosition('half', 'right', 20, 90), null);
  assert.equal(foulPosition('half', 'left', 0.86, .93), null);
  assert.equal(foulPosition('full', 'penalty', 5, 95), null);
  assert.equal(foulPosition('half', 'attacking', NaN, .5), null);
});

test('competition and season filters apply, and even a matching foul count cannot override a misidentified match', () => {
  const row = rows.find(r => r.id === 131);
  assert.ok(row);
  assert.equal(foulMap([row], club).verified, 1);
  assert.equal(foulMap([row, row], club).verified, 0);
  assert.equal(foulMap([row], { ...club, period: 'season:2024/25' }).games, 0);
  assert.equal(foulMap([row], { ...club, competition: 'Champions Lg' }).games, 0);
  for (const change of [{ team: 'Spain' }, { date: '2027-01-01' }, { opponent: 'Other' },
    { result_score: '0–0' }, { fouls_drawn: 3 }, { fouls_drawn: null }]) {
    assert.equal(foulMap([{ ...row, ...change }], club).verified, 0);
  }
});

test('card filters count each incident once, including unplotted events and missing reasons', () => {
  assert.equal(rows.length, 208);
  const maps = [foulMap(rows, club), foulMap(rows, spain)];
  for (const data of maps) {
    const fouls = selectFouls(data, 'all', 'all');
    for (const zone of foulZones) {
      for (const card of foulCardFilters) {
        const expected = fouls.filter(f => zone === 'all' || f.zone === zone)
          .filter(f => card === 'all' || f.card?.kind === card);
        assert.deepEqual(selectFouls(data, zone, card), expected);
        const counts = foulBreakdown(data, zone, card);
        assert.equal(counts.zones[zone], expected.length);
        assert.equal(counts.cards[card], expected.length);
      }
    }
  }
  const all = maps.flatMap(data => selectFouls(data, 'all', 'all'));
  assert.equal(all.length, 350);
  const cards = all.filter(f => f.card);
  assert.equal(cards.length, 72);
  assert.equal(cards.filter(f => f.card?.reason === 'foul').length, 64);
  assert.deepEqual(cards.filter(f => !f.position).map(f => f.match.id), [338]);
  const cautions = cards.filter(f => f.card?.kind === 'yellow');
  assert.equal(cautions.length, 66);
  assert.deepEqual(cautions.filter(f => f.card?.reason === null).map(f => f.match.id).sort(), [198, 238, 257]);
  assert.deepEqual(cards.filter(f => f.card?.kind === 'red').map(f => f.match.id), [250, 277, 289, 302, 320]);
  assert.deepEqual(cards.filter(f => f.card?.kind === 'second-yellow').map(f => f.match.id), [255]);
  assert.equal(cards.filter(f => f.card && 'report' in f.card).length, 6);
  assert.deepEqual(cards.filter(f => f.card?.kind === 'red' && f.card.upgrade).map(f => f.match.id), [250, 302]);
  assert.equal(cards.find(f => f.match.id === 250)?.card?.reason, 'violent conduct');
});

test('card identity follows the ESPN play, not the player, a nearby UEFA card or a coincident clock', () => {
  const barca = selectFouls(foulMap(rows, club), 'all', 'all');
  const atletico = barca.filter(f => f.match.id === 302);
  assert.equal(atletico[0].player, atletico[1].player);
  assert.deepEqual(atletico.map(f => [f.minute, f.card?.kind, f.card?.minute]), [
    ['22′', undefined, undefined], ['45+3′', 'red', '45+7′'], ['53′', 'yellow', '53′'],
  ]);
  assert.equal(barca.find(f => f.match.id === 266 && f.minute === '81′')?.card, null);
  assert.equal(barca.filter(f => f.match.id === 248 && f.card).length, 3);
  const national = selectFouls(foulMap(rows, spain), 'all', 'all');
  assert.deepEqual(national.filter(f => f.uefaPlayer).map(f => [f.match.id, f.player, f.uefaPlayer, f.card]),
    [[234, 'Virgil van Dijk', 'Jorrel Hato', null], [254, 'Rúben Neves', 'Vitinha', null]]);
  assert.equal(national.find(f => f.match.id === 254 && f.minute === '81′')?.card?.minute, '82′');
});
