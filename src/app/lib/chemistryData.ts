import records from '../../../scripts/backfills/uefa-pass-partners.json' with { type: 'json' };
import fixtures from '../../../scripts/backfills/uefa-match-stats.json' with { type: 'json' };
import networks from '../../../scripts/backfills/fifa-pass-partners.json' with { type: 'json' };
import summaries from '../../../scripts/backfills/fifa-distribution-defense.json' with { type: 'json' };
import { worldCupMoments } from '../competitions/worldCupMoments.ts';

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
  return { id, team, date, opponent, competition, score, links: [...links.values()],
    provider: 'UEFA' as const, source: url, unassigned: 0 };
}

// FIFA’s numbers identify Spain shirts in this tournament only. Link a
// shared player explicitly, and fail closed if that shirt changes hands.
const cupRoster: Record<string, string> = {
  2: '250194472', 4: '250103561', 5: 'wc26-5', 6: '250080572', 7: '250088320',
  8: '250115436', 9: '250139255', 10: '250081720', 11: 'wc26-11', 12: '150562676',
  14: '250027046', 15: '250106963', 16: '250082664', 17: '250163185', 18: '250143679',
  20: '250143693', 21: '250097180', 22: '250176453', 23: '250076116', 24: '250076168', 26: 'wc26-26',
};
const players: Record<string, string> = { ...records.players,
  'wc26-5': 'Marcos Llorente', 'wc26-11': 'Yeremy Pino', 'wc26-26': 'Borja Iglesias' };
const shirts = new Map(Object.entries(networks.players));

export function cupNetwork(game: typeof networks.reports[number]) {
  const { id, date, opponent, sent, received, source, page } = game;
  const match = worldCupMoments.find(m => m.id === id && m.date === date && m.opponent === opponent);
  const summary = summaries.reports.find(row => row.id === id && row.source === source);
  if (!match || !summary || !source.endsWith('/PMSR-' + match.fifa.document + '.pdf') ||
    networks.shirt !== 19 || networks.team !== 'Spain' || networks.year !== 2026 ||
    Object.keys(sent).length !== Object.keys(received).length) return null;
  const incoming = new Map(Object.entries(received));
  const links: Link[] = [];
  let completed = 0;
  for (const [shirt, out] of Object.entries(sent)) {
    const player = cupRoster[shirt], back = incoming.get(shirt);
    if (!player || players[player] !== shirts.get(shirt) || back === undefined ||
      !Number.isSafeInteger(out) || out < 0 || !Number.isSafeInteger(back) || back < 0) return null;
    // A printed 0/0 is not evidence that these two played together.
    if (out + back > 0) links.push([player, out, back]);
    completed += out;
  }
  const unassigned = summary.distribution.completed - completed;
  if (unassigned !== (id === 312 ? 1 : 0)) return null;
  return { id, team: networks.team, date, opponent, competition: networks.competition, score: match.score,
    links, provider: 'FIFA' as const, source: source + '#page=' + page, unassigned };
}

export const chemistryArchive = {
  players,
  games: [...records.matches.map(chemistryGame), ...networks.reports.map(cupNetwork)]
    .filter(g => g !== null).sort((a,b) => a.date.localeCompare(b.date)),
};
export type ChemistryGame = typeof chemistryArchive.games[number];
export type ChemistryArchive = { players: Record<string, string>; games: ChemistryGame[] };
