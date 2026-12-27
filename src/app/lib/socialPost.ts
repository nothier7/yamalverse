export type SocialPost = { caption: string; url: string };

export function draftLinks({ caption, url }: SocialPost) {
  const reddit = new URL('https://www.reddit.com/submit');
  reddit.searchParams.set('title', caption.replace(/\s*\n+\s*/g, ' · '));
  reddit.searchParams.set('url', url);
  const x = new URL('https://twitter.com/intent/tweet');
  x.searchParams.set('text', caption);
  x.searchParams.set('url', url);
  return { reddit: reddit.href, x: x.href };
}
