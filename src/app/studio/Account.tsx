import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, Check, X } from 'lucide-react';
import { billing, studioAuth, type Account as AccountState } from './member';

const primary='inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#a6d6ff] px-3 text-sm font-semibold text-[#0b1831] hover:bg-sky-100 disabled:opacity-60';
const link='min-h-10 text-sm font-medium text-sky-200 hover:underline disabled:opacity-50';

export default function Account({account,enabled,close,join,refresh}:{
  account:AccountState;enabled:boolean;close:()=>void;join:()=>void;refresh:()=>Promise<void>;
}) {
  const modal=useRef<HTMLDialogElement>(null);
  const [email,setEmail]=useState('');
  const [sent,setSent]=useState(false);
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const member=account.kind==='member'?account:null;
  const pro=member?.pro;
  useEffect(()=>{
    const dialog=modal.current;
    const previous=document.body.style.overflow;
    document.body.style.overflow='hidden';
    dialog?.showModal();
    return ()=>{dialog?.close();document.body.style.overflow=previous;};
  },[]);

  async function run(task:()=>Promise<void>) {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try { await task(); }
    catch { setMessage('We couldn’t complete that request. Please try again.'); }
    finally { setBusy(false); }
  }
  function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data=new FormData(e.currentTarget);
    void run(async()=>{
      const client=await studioAuth();
      if (!sent) {
        const address=String(data.get('email')).trim();
        const {error}=await client.auth.signInWithOtp({email:address});
        if (error) return setMessage('We couldn’t send a code. Check your email address or try again later.');
        setEmail(address);
        setSent(true);
      } else {
        const {error}=await client.auth.verifyOtp({email,token:String(data.get('code')).trim(),type:'email'});
        if (error) return setMessage('That code didn’t work. Try again or request a new one.');
        await refresh();
      }
    });
  }

  return <dialog ref={modal} onCancel={close} aria-labelledby="creator-account"
    className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-white/15 bg-[#101a32] p-6 text-white shadow-2xl backdrop:bg-black/75">
    <button className="absolute right-2 top-2 grid size-11 place-items-center rounded-lg hover:bg-white/10" type="button" aria-label="Close account" onClick={close}><X size={19}/></button>
    <h2 id="creator-account" className="text-2xl font-semibold tracking-tight">Creator Pro</h2>
    <p className="mt-1 text-sm text-slate-300">{pro?'Your subscription is active.':enabled?'$4.99 USD per month. Cancel anytime.':'Planned price: $4.99 USD per month.'}</p>
    <ul className="my-5 grid gap-3 border-y border-white/10 py-5 text-sm">
      {['Export without Yamalverse branding','Save three brand kits with your logo and colors','Get three comparison videos per verified match'].map(item=>
        <li key={item} className="flex gap-2"><Check size={17} className="shrink-0 text-sky-200"/>{item}</li>)}
    </ul>
    {!enabled ? <>
      <p className="mb-4 text-sm leading-6 text-slate-300">Try the designs now in Branding. We’ll email you when subscriptions open.</p>
      <button className={primary} onClick={join}>Join the founding creator waitlist</button>
    </> : account.kind==='checking' ? <p role="status">Checking access…</p> : account.kind==='guest' ?
      <form onSubmit={submit} className="grid gap-3">
        <label className="grid gap-2 text-sm">{sent?'Enter the code sent to '+email:'Sign in or create an account'}
          <input key={sent?'otp':'email'} type={sent?'text':'email'} inputMode={sent?'numeric':'email'}
            name={sent?'code':'email'} required maxLength={sent?10:254} pattern={sent?'[0-9]{6,10}':undefined}
            className="h-11 rounded-lg border border-white/15 bg-[#080f22] px-3 text-base"
            autoComplete={sent?'one-time-code':'email'} placeholder={sent?'Email code':'you@example.com'}/>
        </label>
        <button className={primary} disabled={busy}>{busy?'Please wait…':sent?'Verify code':'Email me a code'}</button>
        {sent ? <button type="button" disabled={busy} className={link} onClick={()=>{setSent(false);setMessage('');}}>Use another email or resend</button> :
          <p className="text-xs text-slate-300">Signing in is free. You won’t be charged until you confirm at checkout.</p>}
      </form> : <>
      {member ? <>
        {pro && <button className={primary} onClick={close}>Back to Studio</button>}
        {member.canManage && !pro && <p className="mb-3 text-sm text-amber-100">Your subscription isn’t active. Check your billing details to restore access.</p>}
        <button type="button" disabled={busy} className={pro?link:primary} onClick={()=>run(()=>billing(member))}>
          {member.canManage?'Manage billing':'Continue to Stripe · $4.99/month'} <ArrowUpRight className="inline" size={15}/>
        </button>
      </> : <p role="alert" className="text-sm text-amber-100">Couldn’t confirm your plan. Free exports are still available.</p>}
      <div className="mt-2 flex justify-between gap-3">
        <button disabled={busy} className={link} onClick={()=>run(refresh)}>Refresh access</button>
        <button disabled={busy} className={link} onClick={()=>run(async()=>{
          const {error}=await (await studioAuth()).auth.signOut({scope:'local'});
          if (error) throw error;
          close();
        })}>Sign out</button>
      </div>
    </>}
    {message && <p role="alert" className="mt-3 text-sm text-rose-200">{message}</p>}
  </dialog>;
}
