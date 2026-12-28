import sharp from 'sharp';
import { browserLogo, browserLogos } from '../src/app/components/browserLogos.ts';

export function renderBrowserLogos() {
  return Promise.all(Object.entries(browserLogos).map(async ([key, { name, width }]) => {
    const image = await sharp(`public/${name}.png`)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 88, effort: 5 })
      .toBuffer();
    return [browserLogo(key, 'cloudflare'), image];
  }));
}
