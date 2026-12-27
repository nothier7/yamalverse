'use client';

import { Check, LoaderCircle, X } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { track } from '../lib/engagement';

type State = { kind: 'idle' | 'saving' | 'accepted' } | { kind: 'error'; message: string };

const primary = 'flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#a6d6ff] px-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-200 disabled:cursor-wait disabled:opacity-75';

function failure(status: number) {
  if (status === 400) return 'Please check your email address and consent.';
  if (status === 429) return 'Too many attempts. Please wait one minute and try again.';
  return 'We couldn’t confirm your signup. Please try again later.';
}

export default function Waitlist({ close }: { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const email = useRef<HTMLInputElement>(null);
  const done = useRef<HTMLButtonElement>(null);
  const pending = useRef<AbortController | null>(null);
  const [state, setState] = useState<State>({ kind: 'idle' });

  useLayoutEffect(() => {
    const node = dialog.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    node?.showModal();
    email.current?.focus();
    return () => {
      pending.current?.abort();
      pending.current = null;
      node?.close();
      document.body.style.overflow = overflow;
    };
  }, []);

  useLayoutEffect(() => {
    if (state.kind === 'accepted') done.current?.focus();
  }, [state.kind]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const data = new FormData(event.currentTarget);
    const request = new AbortController();
    pending.current = request;
    const timer = window.setTimeout(() => request.abort(), 10_000);
    setState({ kind: 'saving' });
    try {
      const response = await fetch('/api/studio/waitlist', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        signal: request.signal, redirect: 'error', credentials: 'omit', referrerPolicy: 'origin',
        body: JSON.stringify({ email: data.get('email'), consent: data.has('consent'), website: data.get('website') }),
      });
      const result: unknown = response.ok ? await response.json() : null;
      if (pending.current !== request) return;
      if (response.status === 200 && result && typeof result === 'object' && 'ok' in result && result.ok === true) {
        setState({ kind: 'accepted' });
        track('waitlist_accepted');
      } else {
        setState({ kind: 'error', message: failure(response.status) });
      }
    } catch {
      if (pending.current === request) {
        setState({ kind: 'error', message: 'We couldn’t reach the waitlist. Check your connection and try again.' });
      }
    } finally {
      window.clearTimeout(timer);
      if (pending.current === request) pending.current = null;
    }
  }

  const saving = state.kind === 'saving';
  return <dialog ref={dialog} aria-labelledby="founding-title" onCancel={close}
    className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%-2rem)] max-w-[26rem] overflow-y-auto overscroll-contain rounded-2xl border border-white/15 bg-[#101a32] p-5 text-white shadow-2xl backdrop:bg-black/75 sm:p-6">
    <button type="button" aria-label="Close waitlist" onClick={close}
      className="absolute top-2.5 right-2.5 grid size-11 place-items-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-200">
      <X size={19} aria-hidden />
    </button>
    <h2 id="founding-title" className="pr-9 text-xl font-semibold tracking-tight">Founding creators</h2>
    {state.kind === 'accepted' ? <div className="mt-4">
      <p role="status" className="mb-5 flex items-center gap-2 text-slate-200">
        <Check className="text-[#a6d6ff]" size={19} aria-hidden /> You’re on the waitlist.
      </p>
      <button ref={done} type="button" className={primary} onClick={close}>Back to Studio</button>
    </div> : <>
      <p className="mt-2 text-sm leading-6 text-slate-300">Get notified when you can save your brand presets and export videos in your own colors.</p>
      <p className="mt-2 text-xs leading-5 text-slate-300">We store your email and signup time for launch updates only. No payment or account required.</p>
      <form method="dialog" onSubmit={submit} aria-busy={saving} className="mt-5">
        <fieldset disabled={saving} className="grid min-w-0 gap-4">
          <label className="grid gap-2 text-sm font-medium">
            Email address
            <input ref={email} type="email" name="email" autoComplete="email" maxLength={254} required
              className="min-h-11 w-full min-w-0 rounded-lg border border-white/20 bg-[#080f22] px-3 text-base font-normal outline-sky-200 focus:outline-2"/>
          </label>
          <input type="text" name="website" autoComplete="off" aria-hidden tabIndex={-1} className="hidden"/>
          <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-5 text-slate-200">
            <input type="checkbox" name="consent" required className="mt-0.5 size-4 shrink-0 accent-[#a6d6ff]"/>
            I agree to receive Creator Studio launch updates by email.
          </label>
          {state.kind === 'error' && <p role="alert" className="text-sm text-rose-200">{state.message}</p>}
          <button type="submit" className={primary} disabled={saving}>
            {saving && <LoaderCircle className="motion-safe:animate-spin" aria-hidden size={16}/>}
            {saving ? 'Joining…' : 'Join the waitlist'}
          </button>
        </fieldset>
      </form>
    </>}
  </dialog>;
}
