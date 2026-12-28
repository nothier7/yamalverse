import { bigGameTerms, classifyBigGames } from '../src/app/lib/bigGames.ts';
import { bigGameSnapshot } from '../src/app/lib/bigGameExplorer.ts';
import { withKeyPasses } from '../src/app/lib/keyPasses.ts';
import { rankingSnapshots } from '../src/app/big-games/rankingSnapshots.ts';
import { competitionKey } from '../src/app/lib/competitionKey.ts';
import { messiArchive } from '../src/app/lib/messiArchive.ts';
import { ronaldoArchive } from '../src/app/lib/ronaldoArchive.ts';
import { careerTrack } from '../src/app/lib/careerRace.ts';

// Inputs for anonymous link previews only. Never include account data or
// the wide match rows; the public document's archive check covers both.
export function sharedInputs(rows) {
  const ordered = rows.map(row => ({ ...withKeyPasses(row), competition: row.competition && competitionKey(row.competition) }))
    .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  const entries = bigGameSnapshot(classifyBigGames(ordered, rankingSnapshots))
    .map(entry => ({ ...entry, searchTerms: bigGameTerms(entry.match) }));
  const tracks = {};
  for (const [player, games] of Object.entries({ yamal: ordered, messi: messiArchive, ronaldo: ronaldoArchive })) {
    if (games.some(game => !game.type || !Number.isFinite(Date.parse(game.date)))) throw Error('Invalid career track');
    tracks[player] = {};
    for (const team of ['all', 'club', 'international']) {
      tracks[player][team] = careerTrack(games, player, 'age', team)
        .map(({ at, goals, assists, ga }) => ({ at, goals, assists, ga }));
    }
  }
  return { tracks, entries };
}
