// Used both before a backfill and when linking a match to its source.
export function ratingSource(source, provider = '') {
  if (typeof source !== 'string' || !URL.canParse(source)) return null;
  const url = new URL(source);
  if (url.username || url.password) return null;
  if (url.origin === 'https://www.sofascore.com' && /^\/(football\/match|news)\/.+/.test(url.pathname)) {
    return { href: url.href, label: 'Sofascore' };
  }
  if (provider !== 'Sofascore') return null;
  if (url.href === 'https://www.futbolfantasy.com/partidos/17519-albania-espana') {
    return { href: url.href, label: 'Sofascore via FútbolFantasy' };
  }
  if (url.href === 'https://noticias.sportingbet.bet.br/futebol/champions-league/artigo/lamine-yamal-barcelona') {
    return { href: url.href, label: 'Sofascore via Sportingbet' };
  }
  if (url.origin === 'https://terrikon.com' && /^\/posts\/\d+$/.test(url.pathname)) {
    return { href: url.href, label: 'Sofascore via Terrikon' };
  }
  if (url.origin === 'https://sport.detik.com' && /^\/sepakbola\/uefa\/d-\d+\/[a-z0-9-]+$/.test(url.pathname)) {
    return { href: url.href, label: 'Sofascore via detikSport' };
  }
  if (['https://www.comuniate.com', 'https://webapp.comuniate.com'].includes(url.origin) && /^\/partido\/\d{2}\/\d+\/\d+\/[a-z0-9]+(?:-[a-z0-9]+)+\/?$/.test(url.pathname)) {
    return { href: url.href, label: 'Sofascore via Comuniate' };
  }
  if (url.origin === 'https://www.fcbarca.com' && /^\/\d+-[a-z0-9-]+\.html$/.test(url.pathname)) {
    return { href: url.href, label: 'Sofascore via FCBarca.com' };
  }
  if (url.origin === 'https://as.com' && /^\/us\/futbol\/[a-z0-9-]+-n\/$/.test(url.pathname)) {
    return { href: url.href, label: 'Sofascore via AS' };
  }
  return null;
}
