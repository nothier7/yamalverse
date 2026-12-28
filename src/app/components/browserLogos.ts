// Workers serve these browser assets directly. Keep the original PNGs for
// the social renderers and for Next's image optimizer on other hosts.
export const browserLogos = {
  navbar: { name: 'yamal-logo', width: 108 },
  matchday: { name: 'yamal-logo', width: 252 },
  liga: { name: 'liga', width: 54 },
  copa: { name: 'copadelrey', width: 54 },
  champions: { name: 'ucl', width: 54 },
  nations: { name: 'nationsleague', width: 54 },
};

export function browserLogo(key: keyof typeof browserLogos, platform = process.env.NEXT_PUBLIC_HOSTING_PLATFORM) {
  const { name, width } = browserLogos[key];
  return platform === 'cloudflare' ? `/${name}-${width}.webp` : `/${name}.png`;
}
