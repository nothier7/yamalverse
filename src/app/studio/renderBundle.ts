import { strToU8, zipSync } from 'fflate';
import { encodeRace, videoSettings } from '../comparison/encodeRace';
import type { StudioData } from '../lib/creatorStudio';
import { studioPack } from '../lib/studioPack';
import { readDrop, type Drop } from '../lib/studioWorkspace';
import type { SiteLanguage } from '../lib/siteLanguages';
import { poster, type ProExport } from './Export';
import { packRequest } from './member';

export async function renderBundle({pro,data,selection,locale,signal,update}:{
  pro:ProExport;data:StudioData;selection:Drop;locale:SiteLanguage;signal:AbortSignal;
  update:(progress:string)=>void;
}) {
  const drop=readDrop(await packRequest(pro.id,'pack',selection.id,signal));
  if (!drop || drop.games!==selection.games) throw Error('Match changed');
  const clips=studioPack(data,drop,locale);
  if (!clips) throw Error('Reconciliation pending');
  const files:Record<string,Uint8Array>={};
  const captions=[];
  const settings=await videoSettings();
  for (const [i,view] of clips.entries()) {
    signal.throwIfAborted();
    const image=await poster(view,pro.skin);
    files[view.filename+'.png']=new Uint8Array(await image.arrayBuffer());
    if (settings) {
      const movie=await encodeRace({film:view.film,settings,locale,signal,skin:pro.skin,
        notify:n=>update('Video '+(i+1)+' of 3 · '+n+'%')});
      files[view.filename+'.'+settings.extension]=new Uint8Array(await movie.arrayBuffer());
    }
    captions.push(view.filename+'\n'+view.post.caption+'\n'+view.post.url);
  }
  signal.throwIfAborted();
  files['captions.txt']=strToU8(captions.join('\n\n'));
  const blob=new Blob([new Uint8Array(zipSync(files,{level:0}))],{type:'application/zip'});
  return {blob,name:'yamal-'+drop.date+'-'+locale+'.zip',video:!!settings};
}
