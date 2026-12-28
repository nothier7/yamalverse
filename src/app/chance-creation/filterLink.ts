// Keep single tabs and individual players discoverable without encouraging
// crawlers to enumerate every player × tab × sort × filter combination.
export function filterLink(href: string) {
  const query = href.split('#', 1)[0].split('?')[1];
  return query?.includes('&') ? { href, rel: 'nofollow' } : { href };
}
