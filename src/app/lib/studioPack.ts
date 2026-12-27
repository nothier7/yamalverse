import { verifiedDrops } from './studioDrops.ts';
import { studioView, type StudioData } from './creatorStudio.ts';
import type { Drop } from './studioWorkspace.ts';
import type { SiteLanguage } from './siteLanguages.ts';

// The server-authorized appearance fixes the end of every movie, even if
// the editor is showing a different match or has newer data.
export function studioPack(data:StudioData,drop:Drop,locale:SiteLanguage) {
  const yamal=data.yamal.slice(0,drop.games);
  const last=yamal.at(-1);
  if (verifiedDrops(yamal)[0]?.id!==drop.id || !last || last.id!==drop.id || last.date!==drop.date || yamal.length!==drop.games) return null;
  const snapshot={yamal,archive:data.archive};
  const clips=[];
  for (const rival of ['both','messi','ronaldo'] as const) {
    const selection={rival,stat:'ga',team:'all',at:null,locale} as const;
    let view=studioView(snapshot,{...selection,mode:'games'});
    if (view?.race.limited) view=studioView(snapshot,{...selection,mode:'age'});
    if (!view?.complete || view.race.limited || view.score.yamal.last?.id!==drop.id) return null;
    clips.push(view);
  }
  return clips;
}
