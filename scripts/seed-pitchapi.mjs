import { mkdir, writeFile, access } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { leagues, seasons, pitchClient } from '../src/app/lib/pitchClient.ts';

const api = pitchClient();
const dir = '.superpowers/pitch-api';
await mkdir(dir,{recursive:true});
const jobs = [];
for (const season of seasons) {
  for (const id of Object.keys(leagues)) {
    const matches = await api('leagues/'+id+'/matches?season='+encodeURIComponent(season));
    await writeFile(dir+'/'+season.slice(0,4)+'-'+id+'.json',JSON.stringify(matches));
    for (const m of matches.matches) {
      if (m.status !== 'finished' || !/^m_\w+$/.test(m.id)) continue;
      for (const path of ['advanced/players','shots','lineups']) {
        jobs.push([m.id,path]);
      }
    }
  }
}
console.log('PitchAPI match resources',jobs.length);
let cursor = 0;
let failures = 0;
async function worker() {
  while (cursor < jobs.length) {
    const [id,path] = jobs[cursor++];
    const file = dir+'/'+id+'-'+path.replace('/','-')+'.gz';
    if (await access(file).then(()=>true,()=>false)) continue;
    try {
      const data = await api('matches/'+id+'/'+path);
      await writeFile(file,gzipSync(JSON.stringify(data)));
    } catch(error) {
      if (++failures > 25 || /401|403|429/.test(error.message)) throw error;
      console.warn('Unavailable:',id,path);
    }
    if (cursor % 300 === 0) console.log('Resources checked:',cursor);
  }
}
await Promise.all(Array.from({length:6},worker));
console.log('Unavailable:',failures);
