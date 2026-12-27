// Lightweight roster shared by the language switcher, search and the sitemap.
// Identity is a FotMob player ID, independent of accent variants or team changes.
export const keeperProfiles = [
  { id: 170323, name: 'Thibaut Courtois', slug: 'thibaut-courtois' },
  { id: 177126, name: 'Jan Oblak', slug: 'jan-oblak' },
  { id: 1187702, name: 'Leo Román', slug: 'leo-roman' },
  { id: 1187044, name: 'Luíz Júnior', slug: 'luiz-junior' },
  { id: 254241, name: 'Stole Dimitrievski', slug: 'stole-dimitrievski' },
  { id: 660625, name: 'Unai Simón', slug: 'unai-simon' },
  { id: 278285, name: 'Paulo Gazzaniga', slug: 'paulo-gazzaniga' },
  { id: 800882, name: 'Andriy Lunin', slug: 'andriy-lunin' },
  { id: 41618, name: 'Yann Sommer', slug: 'yann-sommer' },
  { id: 389050, name: 'Juan Musso', slug: 'juan-musso' },
] as const;

export type KeeperProfile = typeof keeperProfiles[number];

export function keeperProfilePath(slug: string) {
  return '/shooting/goalkeepers/' + slug;
}

export function keeperSuffix(suffix: string) {
  return keeperProfiles.some(profile => suffix === '/' + profile.slug);
}
