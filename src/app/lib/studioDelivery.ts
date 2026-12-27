import { createHash } from 'node:crypto';
import { readKit, type Kit, type Drop } from './studioWorkspace.ts';
import { postMatch } from './postMatch.ts';
import archive from '../../../scripts/backfills/score-sequences.json' with {type:'json'};
import { messiArchive } from './messiArchive.ts';
import { ronaldoArchive } from './ronaldoArchive.ts';

const history=[...archive.reports,...postMatch.sequence];
const rivals=createHash('sha256').update(JSON.stringify([messiArchive,ronaldoArchive])).digest('hex');

// Both the renderer and the authenticated download handler build the path.
// No user-supplied filename or object key is ever accepted.
export function packPath(userId:string, kit:Kit, drop:Drop) {
  const canonical=readKit(kit);
  const row=history[drop.games-1];
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(userId) || canonical?.slot!==1 ||
    row?.id!==drop.id || row.date!==drop.date) throw Error('Invalid pack identity');
  const revision=createHash('sha256').update(JSON.stringify([
    'v1',canonical.brand,canonical.locale,rivals,history.slice(0,drop.games),
  ])).digest('hex');
  return userId+'/'+drop.id+'/'+revision+'.zip';
}
