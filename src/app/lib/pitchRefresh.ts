import { type Fixture, type Match, fixtures, loadMatch } from './pitchMatches.ts';
import { leagues, pitchClient } from './pitchClient.ts';
import { readArchive, readSnapshot, publish, saveArchive } from './pitchStore.ts';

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

export async function refreshSeason(key?: string) {
  const api = pitchClient(key);
  const now = new Date();
  const [archive, groups] = await Promise.all([
    readArchive('2026'),
    Promise.all(Object.keys(leagues).map(async id =>
      fixtures(await api('leagues/'+id+'/matches?season=2026%2F2027'),id))),
  ]);
  const pending = planRefresh(archive.matches, groups.flat(), now.getTime());
  const index = new Map(archive.matches.map(g => [g.id,g]));
  if (!pending.length) {
    const published = await readSnapshot('2026',false);
    if (published.matches === index.size) return {updated:0, matches:index.size, remaining:0};
  }

  const batch = pending.slice(0,110);
  let cursor = 0;
  async function next() {
    while (cursor < batch.length) {
      const match = batch[cursor++];
      const path = 'matches/'+match.id+'/';
      index.set(match.id,await loadMatch(match,resource=>api(path+resource),now.toISOString()));
    }
  }
  await Promise.all([next(),next(),next()]);
  const matches = Array.from(index.values()).sort((a,b)=>a.date.localeCompare(b.date));
  if (batch.length < pending.length) {
    await saveArchive('2026',matches);
    return {updated:batch.length, remaining:pending.length-batch.length};
  }
  const result = await publish('2026',matches);
  return {...result,updated:batch.length, remaining:pending.length-batch.length};
}
