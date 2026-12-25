import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

async function font(weight: 500 | 800) {
  const data = await readFile(join(process.cwd(), 'node_modules/@fontsource/geist/files',
    `geist-latin-${weight}-normal.woff`));
  return { name: 'Geist', weight, data };
}

export const previewFonts = Promise.all([font(500), font(800)]).catch(() => undefined);
