import type { HomeAIInsight } from './types.ts';

type Card = Pick<HomeAIInsight, 'generated_at' | 'headline' | 'summary' | 'bullets' | 'sources'>;

const date = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escape(value: string) {
  if (typeof value !== 'string' || value.includes('\0')) throw Error('Invalid insight text');
  return value.replace(/[&<>"']/g, c => entities[c]);
}

// Shared by the server component and the Worker. All substitutions are plain
// text, except that source links also need a safe, absolute URL scheme.
export function insightMarkup(card: Card) {
  const bullets = card.bullets.map(text => `<li>${escape(text)}</li>`).join('');
  const sources = card.sources.map(({ source, url }) => {
    const link = new URL(url);
    if (link.protocol !== 'https:' || link.username || link.password) throw Error('Invalid insight link');
    return `<li><a href="${escape(link.href)}" target="_blank" rel="noreferrer" class="inline-block rounded-sm py-1 text-indigo-200 underline underline-offset-2 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300">${escape(source)}</a></li>`;
  }).join('');
  const details = bullets || sources ? `<details class="mt-3 text-sm">
    <summary class="w-fit cursor-pointer rounded-sm py-1 font-medium text-indigo-200 marker:text-indigo-300 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-300">Details and sources</summary>
    <div class="mt-3 space-y-3 text-sm leading-relaxed text-slate-300">
      ${bullets && `<ul class="list-disc space-y-1 ps-5 marker:text-indigo-300/80">${bullets}</ul>`}
      ${sources && `<ul aria-label="Sources" class="flex flex-wrap gap-x-3 gap-y-1 text-xs">${sources}</ul>`}
    </div></details>` : '';
  return `<div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
    <h2 id="home-insight-title" class="text-sm font-semibold text-white">AI insight</h2>
    <time dateTime="${escape(card.generated_at)}" class="text-xs text-slate-400">Updated ${date.format(new Date(card.generated_at))}</time>
  </div><h3 class="mt-2 text-lg leading-snug font-semibold text-white">${escape(card.headline)}</h3>
  <p class="mt-2 text-sm leading-relaxed text-slate-300">${escape(card.summary)}</p>${details}`;
}
