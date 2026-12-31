import { Check, Share2 } from 'lucide-react';
import { useState } from 'react';
import { track } from '../lib/engagement';

export default function ShareResult({ text }: { text: string }) {
  const [result, setResult] = useState<'idle' | 'copied' | 'manual'>('idle');

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ text });
        track('share');
        return;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      track('copy_link');
      setResult('copied');
    } catch {
      setResult('manual');
    }
  }

  return <>
    <button type="button" onClick={share}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-white/20 px-4 text-sm font-semibold text-slate-100 hover:bg-white/10">
      {result === 'copied' ? <Check size={16} aria-hidden /> : <Share2 size={16} aria-hidden />}
      {result === 'copied' ? 'Copied!' : 'Share results'}
    </button>
    <span className="sr-only" role="status">{result === 'copied' ? 'Results copied' : ''}</span>
    {result === 'manual' && <label className="basis-full text-sm text-slate-200">Copy your results
      <textarea readOnly value={text} onFocus={e => e.currentTarget.select()} rows={6}
        className="mt-2 w-full rounded-md border border-white/20 bg-black/20 p-2" />
    </label>}
  </>;
}
