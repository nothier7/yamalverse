import records from '../../../scripts/backfills/uefa-pass-partners.json' with { type: 'json' };
import fixtures from '../../../scripts/backfills/uefa-match-stats.json' with { type: 'json' };

type Link = [partner: string, sent: number, received: number];
const aliases = new Map(Object.entries(records.aliases));
const byId = new Map(fixtures.map(game => [game.id, game]));

export function chemistryGame(game: typeof records.matches[number]) {
  const { id, date, team_id, url } = game;
  const report = byId.get(id);
  if (!report || report.date !== date || report.url !== url || records.player_id !== '250176450' ||
      team_id !== (report.team === 'Barcelona' ? '50080' : '122')) return null;
  const links = new Map<string, Link>();
  const distributions = [game.passing_distribution_performed, game.passing_distribution_received];
  for (const [direction, values] of distributions.entries()) {
    let sum = 0;
    const used = new Set<string>();
    for (const [source, count] of Object.entries(values)) {
      const alias = aliases.get(source);
      const player = alias?.matches.includes(id) ? alias.player_id : source;
      if (used.has(player) || !Object.hasOwn(records.players, player) || !Number.isSafeInteger(count) || count <= 0) return null;
      used.add(player);
      const pair: Link = links.get(player) ?? [player, 0, 0];
      pair[direction === 0 ? 1 : 2] = count;
      sum += count;
      links.set(player, pair);
    }
    // A missing direction means zero only if the complete team distribution reconciles.
    if (sum !== (direction === 0 ? report.passing.completed : report.passing.received)) return null;
  }
  const { team, opponent, competition, score } = report;
  return { id, team, date, opponent, competition, score, links: [...links.values()] };
}

export const chemistryArchive = {
  players: records.players,
  games: records.matches.map(chemistryGame).filter(g => g !== null).sort((a,b) => a.date.localeCompare(b.date)),
};
export type ChemistryGame = typeof chemistryArchive.games[number];
export type ChemistryArchive = { players: Record<string, string>; games: ChemistryGame[] };
