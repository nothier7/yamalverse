import { readAction, readKit, type Drop, type Kit } from './studioWorkspace.ts';

type Access = {
  member:(request:Request)=>Promise<{userId:string;pro:boolean}|Response>;
  list:(userId:string)=>Promise<unknown[]>;
  save:(userId:string,kit:Kit)=>Promise<void>;
  remove:(userId:string,slot:number)=>Promise<void>;
  delivery:(userId:string,kit:Kit,drop:Drop)=>Promise<string|null>;
  drops:()=>Promise<Drop[]>;
};

function json(status:number,body:object={ok:false}) {
  return Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
}

async function command(request:Request) {
  if (!request.body || request.headers.get('content-type')?.split(';')[0]!=='application/json') return null;
  const bytes=new Uint8Array(74000);
  const reader=request.body.getReader();
  let n=0;
  try {
    for (;;) {
      const {done,value:chunk}=await reader.read();
      if (done) break;
      if (n+chunk.length>bytes.length) {
        void reader.cancel().catch(()=>{});
        return null;
      }
      bytes.set(chunk,n);
      n+=chunk.length;
    }
    return readAction(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,n))));
  } catch { return null; } finally { reader.releaseLock(); }
}

export function createWorkspace(access:Access) {
  return async function workspace(request:Request) {
    if (new URL(request.url).search) return json(400);
    const site=request.headers.get('sec-fetch-site');
    if (site && site!=='same-origin') return json(403);
    if (request.method!=='GET' && request.method!=='POST') return json(405);
    try {
      const member=await access.member(request);
      if (member instanceof Response) return member;
      if (!member.pro) return json(403);
      const {userId}=member;
      if (request.method==='POST') {
        const action=await command(request);
        if (!action) return json(400);
        switch (action.action) {
          case 'export': return json(200,{ok:true});
          case 'save': await access.save(userId,action.kit); break;
          case 'delete': await access.remove(userId,action.slot); break;
          case 'delivery':
          case 'pack': {
            const drop=(await access.drops()).find(d=>d.id===action.id);
            if (!drop) return json(404);
            if (action.action==='pack') return json(200,drop);
            const kit=(await access.list(userId)).map(readKit).find(item=>item?.slot===1);
            if (!kit) return json(404);
            const url=await access.delivery(userId,kit,drop);
            return url ? json(200,{url}) : json(404);
          }
        }
      }
      const [records,drops]=await Promise.all([access.list(userId),access.drops()]);
      const kits=records.map(readKit);
      if (kits.some(k=>!k)) return json(503);
      return json(200,{kits,drops});
    } catch { return json(503); }
  };
}
