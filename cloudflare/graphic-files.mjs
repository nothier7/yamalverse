// Only the public image/font table produced by scripts/cloudflare.mjs is
// valid here. Never expose a malformed or partial table to the renderers.
const image = /^public\/(?:crests\/[a-zA-Z0-9_-]+|spain|yamal-logo)\.png$/;
const font = /^node_modules\/@fontsource\/geist\/files\/geist-(?:latin-(?:500|800)|latin-ext-800)-normal\.woff$/;

export function readGraphicFiles(text) {
  let files;
  try {
    files = JSON.parse(text);
  } catch {
    throw Error('Invalid graphic files module');
  }
  if (!files || typeof files !== 'object' || Array.isArray(files)) throw Error('Invalid graphic files module');
  let fonts = 0;
  for (const [name, value] of Object.entries(files)) {
    if (font.test(name)) fonts++;
    else if (!image.test(name)) throw Error('Unexpected graphic file');
    if (typeof value !== 'string' || !value || value.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) {
      throw Error('Invalid encoded graphic');
    }
  }
  if (fonts !== 3 || !files['public/spain.png'] || !files['public/yamal-logo.png']) {
    throw Error('Incomplete graphics module');
  }
  return Object.freeze(files);
}
