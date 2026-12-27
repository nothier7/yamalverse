import assert from 'node:assert/strict';
import test from 'node:test';
import history from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import { raceFrame } from './barRace.ts';
import type { Game } from './careerRace.ts';
import { messiArchive } from './messiArchive.ts';
import { postMatch } from './postMatch.ts';
import { ronaldoArchive } from './ronaldoArchive.ts';
import { defaultBrand } from './studioBrand.ts';
import { packPath } from './studioDelivery.ts';
import { verifiedDrops } from './studioDrops.ts';
import { studioPack } from './studioPack.ts';
import type { Kit } from './studioWorkspace.ts';

const appearances = [...history.reports, ...postMatch.sequence];
const yamal: Game[] = appearances.map(row => ({
  id: row.id, date: row.date, opponent: row.opponent, type: row.team === 'Barcelona' ? 'Club' : 'International',
  goals: row.goals.filter(g => g.role === 'goal').length,
  assists: row.goals.filter(g => g.role === 'assist').length,
  minutes: null,
}));
const archive = { messi: messiArchive, ronaldo: ronaldoArchive };
const data = { yamal, archive };
const drops = verifiedDrops(yamal);
const cutoff = { id: 322, games: 208, date: '2026-12-02', opponent: 'Atletico Madrid' };

test('private inbox follows verified chronology, including late IDs, newest first', () => {
  assert.deepEqual(drops, appearances.map(({ id, date, opponent }, i) =>
    ({ id, date, opponent, games: i + 1 })).reverse());
  assert.deepEqual(drops.filter(d => d.games <= 208).slice(0, 5).map(d => d.id), [322, 321, 338, 320, 337]);
  assert.deepEqual(verifiedDrops([...yamal, { ...yamal[0], id: 100000 }]), drops);
  assert.deepEqual(verifiedDrops([]), []);
});

test('an unverified or corrected appearance invalidates its own drop and every later pack', () => {
  const before = verifiedDrops(yamal.slice(0, 2));
  const changes: Partial<Game>[] = [
    { id: yamal[1].id }, { date: yamal[1].date }, { type: 'International' },
    { assists: null }, { goals: null }, { goals: 1 }, { assists: 1 },
  ];
  for (const change of changes) {
    const stale = yamal.map((game, i) => i === 2 ? { ...game, ...change } : game);
    assert.deepEqual(verifiedDrops(stale), before);
    assert.equal(studioPack({ yamal: stale, archive }, cutoff, 'es'), null);
    assert.ok(studioPack({ yamal: stale, archive }, before[0], 'es'));
  }
});

test('all three comparisons finish on the requested appearance even with later data in the editor', () => {
  for (const drop of [cutoff, drops.find(d => d.id === 320)]) {
    assert.ok(drop);
    const clips = studioPack(data, drop, 'pt');
    assert.ok(clips);
    assert.deepEqual(clips.map(c => c.selected.rival), ['both', 'messi', 'ronaldo']);
    for (const { score, film, selected } of clips) {
      assert.deepEqual(selected, { rival: film.rival, mode: 'games', locale: 'pt', stat: 'ga', team: 'all', at: drop.games });
      assert.equal(score.yamal.last?.id, drop.id);
      assert.equal(score.yamal.date, drop.date);
      const frame = raceFrame(film, film.duration);
      assert.equal(frame.at, drop.games);
      assert.equal(frame.rows.find(row => row.player === 'yamal')?.value, score.yamal.ga);
      if (drop.id === 322) assert.deepEqual([score.yamal.goals, score.yamal.assists], [75, 73]);
    }
  }
});

test('age fallback is per matchup and requires coverage and known stats for every rival', () => {
  const withMessi = (messi: readonly Game[]) => studioPack({ yamal, archive: { ...archive, messi } }, cutoff, 'en');
  const clips = withMessi(messiArchive.slice(0, 150));
  assert.ok(clips);
  assert.deepEqual(clips.map(view => view.selected.mode), ['age', 'age', 'games']);
  for (const view of clips) assert.equal(view.score.yamal.last?.id, cutoff.id);
  assert.equal(withMessi(messiArchive.slice(0, 2)), null);
  assert.equal(withMessi([]), null);
  assert.equal(withMessi([{ ...messiArchive[0], assists: null }, ...messiArchive.slice(1)]), null);
});

test('private delivery keys are canonical per creator, first kit, locale and verified appearance', () => {
  const user = '12345678-1111-4111-8111-123456789abc';
  const other = '12345678-1111-4111-8111-123456789def';
  const kit: Kit = { slot: 1, name: 'Local label', locale: 'es', brand: { ...defaultBrand, handle: 'football' } };
  const key = packPath(user, kit, cutoff);
  assert.ok(key.startsWith(user + '/322/'));
  assert.match(key.split('/')[2], /^[0-9a-f]{64}\.zip$/);
  assert.equal(packPath(user, { ...kit, name: 'Renamed' }, cutoff), key);
  assert.notEqual(packPath(other, kit, cutoff), key);
  assert.notEqual(packPath(user, { ...kit, locale: 'en' }, cutoff), key);
  assert.notEqual(packPath(user, { ...kit, brand: defaultBrand }, cutoff), key);
  assert.throws(() => packPath('../' + user, kit, cutoff));
  assert.throws(() => packPath(user, { ...kit, slot: 2 }, cutoff));
  for (const change of [{ id: 321 }, { date: '2026-12-03' }, { games: 207 }, { games: 0 }]) {
    const invalid = { ...cutoff, ...change };
    assert.throws(() => packPath(user, kit, invalid));
    assert.equal(studioPack(data, invalid, 'en'), null);
  }
});
