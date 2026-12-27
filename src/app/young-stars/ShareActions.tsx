import { useState, type ReactNode } from 'react';
import { Check, ImageDown, Link2 } from 'lucide-react';
import { track } from '../lib/engagement';

const action = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors';

type Props = { url: string; children: (close: () => void) => ReactNode };

export default function ShareActions({ url, children }: Props) {
  const [preview, setPreview] = useState(false);
  const [copy, setCopy] = useState<'idle' | 'copied' | 'manual'>('idle');

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      track('copy_link');
      setCopy('copied');
    } catch {
      setCopy('manual');
    }
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={action + ' border border-white/20 hover:bg-white/10'} onClick={copyLink}>
          {copy === 'copied' ? <Check size={16} /> : <Link2 size={16} />}
          <span aria-live="polite">{copy === 'copied' ? 'Copied' : 'Copy link'}</span>
        </button>
        <button type="button" className={action + ' bg-[#bcdcff] text-[#101c3d] hover:bg-white'} onClick={() => setPreview(true)} aria-haspopup="dialog">
          <ImageDown size={17} />Share chart
        </button>
      </div>
      {copy === 'manual' ? (
        <label className="w-full text-sm">Copy this link
          <input className="mt-1 w-full rounded-lg border border-white/25 p-2" readOnly value={url}
            onFocus={event => event.currentTarget.select()} />
        </label>
      ) : null}
      {preview ? children(() => setPreview(false)) : null}
    </>
  );
}
