'use client';

import { useEffect, useRef, useState } from 'react';
import { Share2 } from 'lucide-react';
import SharePost from '../components/SharePost';
import { track } from '../lib/engagement';
import type { SiteLanguage } from '../lib/siteLanguages';
import type { SocialPost } from '../lib/socialPost';

// One opportunity and one open per mounted page, not one per slider position.
export function useFindingShare(available: boolean) {
  const ref = useRef<HTMLButtonElement>(null);
  const viewed = useRef(false);
  const opened = useRef(false);

  function recordView() {
    if (viewed.current) return;
    viewed.current = true;
    track('finding_view');
  }

  useEffect(() => {
    const element = ref.current;
    if (!available || !element || viewed.current || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.intersectionRatio >= 0.5)) {
        observer.disconnect();
        recordView();
      }
    }, { threshold: 0.5 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [available]);

  function recordOpen() {
    if (!available || opened.current) return;
    recordView();
    opened.current = true;
    track('finding_open');
  }

  return { ref, recordOpen };
}

export function StoryShare({ post, locale }: { post: SocialPost; locale: SiteLanguage }) {
  const [show, setShow] = useState(false);
  const { ref, recordOpen } = useFindingShare(true);
  const label = {
    en: 'Share result', es: 'Compartir resultado', fr: 'Partager le résultat',
    pt: 'Compartilhar resultado', ca: 'Comparteix el resultat',
  }[locale];
  return <>
    <button type="button" ref={ref} aria-expanded={show} aria-controls="story-draft"
      className="inline-flex min-h-10 items-center gap-1.5 rounded-md bg-[#bcdcff] px-3 text-sm font-semibold text-[#0c152d] transition-colors hover:bg-white"
      onClick={() => { if (!show) recordOpen(); setShow(!show); }}>
      <Share2 size={16} aria-hidden />{label}
    </button>
    <div id="story-draft" hidden={!show} className="w-full">
      {show && <SharePost post={post} locale={locale} />}
    </div>
  </>;
}
