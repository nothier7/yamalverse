import { useCallback, useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { readWorkspace, type WorkspaceAction } from '../lib/studioWorkspace';

let client:Promise<SupabaseClient>|undefined;
export function studioAuth() {
  client ??= import('@supabase/supabase-js').then(({createClient})=>createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {auth:{storageKey:'yv-studio-v1',detectSessionInUrl:false}}
  ));
  return client;
}

export type Account =
  | {kind:'guest'|'checking'|'offline'}
  | {kind:'member';id:string;pro:boolean;canManage:boolean};
export type Member=Extract<Account,{kind:'member'}>;

async function request(id:string,route:'billing'|'workspace',body?:object,signal?:AbortSignal) {
  const db=await studioAuth();
  const {data:{session}}=await db.auth.getSession();
  if (!session || session.user.id!==id) throw Error('Session changed');
  const response=await fetch('/api/studio/'+route,{
    method:body?'POST':'GET',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',
    headers:{Authorization:'Bearer '+session.access_token,...(body?{'Content-Type':'application/json'}:{})},
    body:body?JSON.stringify(body):undefined,
    signal:signal?AbortSignal.any([signal,AbortSignal.timeout(20000)]):AbortSignal.timeout(20000),
  });
  if (response.status===404 && route==='workspace') return null;
  if (!response.ok) throw Error('Studio request failed');
  const result:unknown=await response.json();
  return result;
}

export async function authorizeExport(id:string,signal?:AbortSignal) {
  const result=await request(id,'workspace',{action:'export'},signal);
  if (!result || typeof result!=='object' || !('ok' in result) || result.ok!==true) throw Error('Subscription required');
}

export async function workspace(id:string,body?:WorkspaceAction,signal?:AbortSignal) {
  const result=readWorkspace(await request(id,'workspace',body,signal));
  if (!result) throw Error('Workspace unavailable');
  return result;
}

export async function packRequest(id:string,action:'pack'|'delivery',fixture:number,signal:AbortSignal) {
  return request(id,'workspace',{action,id:fixture},signal);
}

export async function billing(member:Member) {
  const portal=member.canManage;
  const result=await request(member.id,'billing',{action:portal?'portal':'checkout'});
  if (!result || typeof result!=='object' || !('url' in result) || typeof result.url!=='string' ||
    new URL(result.url).origin!==(portal?'https://billing.stripe.com':'https://checkout.stripe.com'))
    throw Error('No redirect');
  window.location.assign(result.url);
}

export function useAccount(enabled:boolean) {
  const [account,setAccount]=useState<Account>({kind:enabled?'checking':'guest'});
  const version=useRef(0);
  const invalidate=useCallback(()=>{version.current+=1;},[]);
  const refresh=useCallback(async()=>{
    if (!enabled) return;
    const rev=++version.current;
    try {
      const db=await studioAuth();
      const {data:{session},error}=await db.auth.getSession();
      if (error) throw error;
      if (rev!==version.current) return;
      if (!session) return setAccount({kind:'guest'});
      const id=session.user.id;
      const result=await request(id,'billing');
      if (rev!==version.current) return;
      if (!result || typeof result!=='object' ||
        !('pro' in result && typeof result.pro==='boolean') ||
        !('canManage' in result && typeof result.canManage==='boolean')) throw Error('No account');
      setAccount({kind:'member',id,pro:result.pro,canManage:result.canManage});
    } catch {
      if (rev===version.current) setAccount({kind:'offline'});
    }
  },[enabled]);

  useEffect(()=>{
    if (!enabled) return;
    let closed=false;
    let unsubscribe:(()=>void)|undefined;
    let timer:number|undefined;
    function queue() {
      clearTimeout(timer);
      timer=window.setTimeout(refresh,0);
    }
    void studioAuth().then(db=>{
      if (closed) return;
      const {data:{subscription}}=db.auth.onAuthStateChange((event,session)=>{
        if (closed) return;
        if (!session) {
          invalidate();
          setAccount({kind:'guest'});
          return;
        }
        invalidate();
        setAccount(prev=>prev.kind==='member' && prev.id===session.user.id ? prev : {kind:'checking'});
        queue();
      });
      unsubscribe=()=>subscription.unsubscribe();
    }).catch(()=>{if (!closed) setAccount({kind:'offline'});});
    window.addEventListener('focus',queue);
    return ()=>{
      closed=true;
      invalidate();
      clearTimeout(timer);
      unsubscribe?.();
      window.removeEventListener('focus',queue);
    };
  },[enabled,invalidate,refresh]);
  return {account,refresh};
}
