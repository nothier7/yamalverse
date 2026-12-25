import { type Fixture, type Match, fixtures, loadMatch } from './pitchMatches.ts';
import { leagues, pitchClient } from './pitchClient.ts';
import { readArchive, publish, saveArchive } from './pitchStore.ts';

const hour = 3600_000;
export function planRefresh(existing: Match[], games: Fixture[], now: number) {
  const previous = new Map(existing.map(g=>[g.id,g]));
  const incoming = new Set(games.map(g=>g.id));
  if (games.length !== incoming.size || existing.some(g=>!incoming.has(g.id))) {
    throw Error('Duplicate or missing fixture in league catalogue');
  }
  return games.filter(game => {
    const old = previous.get(game.id);
    if (!old || old.score !== game.score || old.date !== game.date ||
        old.awayId !== game.awayId || old.homeId !== game.homeId) return true;
    const kickoffDay = Date.parse(game.date);
    return [24, 72].some(h => {
      const checkpoint = kickoffDay + h * hour;
      return Date.parse(old.fetched) < checkpoint && now >= checkpoint;
    });
  });
}

// Leave the rest of the 120s invocation for compression, storage and revalidation.
export async function refreshSeason(key?: string, deadline = AbortSignal.timeout(80_000)) {
  const api = pitchClient(key, deadline);
  const now = new Date();
  const [archive, groups] = await Promise.all([
    readArchive('2026'),
    Promise.all(Object.keys(leagues).map(async id =>
      fixtures(await api('leagues/'+id+'/matches?season=2026%2F2027'),id))),
  ]);
  const pending = planRefresh(archive.matches, groups.flat(), now.getTime());
  if (!pending.length) {
    const result = await publish('2026',archive.matches,'reconcile');
    return {...result,updated:0,remaining:0};
  }

  const index = new Map(archive.matches.map(g => [g.id,g]));
  const batch = pending.slice(0,110);
  let cursor = 0;
  let updated = 0;
  let failed = 0;
  async function next() {
    while (cursor < batch.length && !deadline.aborted) {
      const match = batch[cursor++];
      const path = 'matches/'+match.id+'/';
      try {
        const parsed = await loadMatch(match,resource=>api(path+resource),now.toISOString());
        index.set(match.id,parsed);
        updated++;
      } catch (error) {
        // Leave the old record (or absence) intact so planRefresh retries this fixture.
        if (++failed === 1) {
          console.error('Top Right fixture deferred', match.id,
            deadline.aborted ? 'deadline' : error instanceof Error ? error.message : 'unknown');
        }
      }
    }
  }
  await Promise.all([next(),next(),next()]);
  const matches = Array.from(index.values()).sort((a,b)=>a.date.localeCompare(b.date));
  const remaining = pending.length - updated;
  if (remaining) {
    if (updated) await saveArchive('2026',matches);
    return {updated, remaining, failed};
  }
  const result = await publish('2026',matches);
  return {...result,updated,remaining};
}
