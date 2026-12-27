import type { Game } from './careerRace.ts';
import type { Drop } from './studioWorkspace.ts';
import { postMatch } from './postMatch.ts';
import sequences from '../../../scripts/backfills/score-sequences.json' with {type:'json'};

// Do not trust IDs as a sort key. A correction or late import must be reviewed
// before we offer any subsequent cumulative pack.
export function verifiedDrops(log:readonly Game[]):Drop[] {
  const evidence=[...sequences.reports,...postMatch.sequence];
  const drops:Drop[]=[];
  const ids=new Set<number>();
  for (const [i,game] of log.entries()) {
    const row=evidence[i];
    if (!row || row.id!==game.id || ids.has(row.id) || row.date!==game.date ||
      (i>0 && log[i-1].date>=game.date) ||
      (game.type==='Club'?'Barcelona':'Spain')!==row.team ||
      game.goals!==row.goals.filter(g=>g.role==='goal').length ||
      game.assists!==row.goals.filter(g=>g.role==='assist').length) break;
    ids.add(row.id);
    drops.push({id:row.id,date:row.date,opponent:row.opponent,games:i+1});
  }
  return drops.reverse();
}
