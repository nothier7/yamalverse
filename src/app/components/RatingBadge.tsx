'use client';

import { useEffect, useRef } from 'react';
import type { Locale } from '../lib/locale';
import { readMatchRating } from '../lib/matchSummary';
import type { RecentMatchRow } from '../lib/queries/getRecentMatches';
import styles from './RecentFormSection.module.css';

const EXCEPTIONAL_RATING = 9;

function getRatingClass(value: number | null) {
  if (value === null) return 'bg-[#828BA1] text-slate-950';
  if (value >= EXCEPTIONAL_RATING) return 'bg-[#374DF5] text-white';
  if (value >= 8) return 'bg-[#00ADC4] text-slate-950';
  if (value >= 7) return 'bg-[#00C424] text-slate-950';
  if (value >= 6.5) return 'bg-[#D9AF00] text-slate-950';
  if (value >= 6) return 'bg-[#ED7E07] text-slate-950';
  return 'bg-[#CD0B00] text-white';
}

export default function RatingBadge({ rating, featured = false, locale = 'en' }: Pick<RecentMatchRow, 'rating'> & { featured?: boolean; locale?: Locale }) {
  const ratingValue = readMatchRating(rating);
  const shouldShine = ratingValue !== null && ratingValue >= EXCEPTIONAL_RATING;
  const badge = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = badge.current;
    if (!shouldShine || !element || 'reflected' in element.dataset) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    if (typeof IntersectionObserver === 'undefined') {
      element.dataset.reflected = '';
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry && entry.intersectionRatio >= 0.5) {
        element.dataset.reflected = '';
        observer.disconnect();
      }
    }, { threshold: 0.5 });

    observer.observe(element);
    return () => observer.disconnect();
  }, [shouldShine]);

  return (
    <div
      ref={badge}
      className={`grid shrink-0 place-items-center rounded-md font-semibold tabular-nums ${featured ? 'size-12 text-base' : 'size-9 text-sm'} ${getRatingClass(ratingValue)}${shouldShine ? ` ${styles.ratingShine}` : ''}`}
    >
      <span className="sr-only">{locale === 'es' ? 'Valoración: ' : 'Player rating: '}</span>
      <span className="relative z-10">
        {ratingValue === null ? '–' : Number.isInteger(ratingValue) ? ratingValue : ratingValue.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
      </span>
    </div>
  );
}
