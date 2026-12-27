import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

declare global {
  var __yvGraphicFiles: Readonly<Record<string, string>> | undefined;
}

export async function graphicFile(path: string) {
  const files = globalThis.__yvGraphicFiles;
  // Node's explicit outputFileTracingIncludes in next.config.ts cover these files.
  if (!files) return readFile(join(/* turbopackIgnore: true */ process.cwd(), path));
  if (!Object.hasOwn(files, path)) throw new Error('Missing bundled graphic: ' + path);
  return Buffer.from(files[path], 'base64');
}
