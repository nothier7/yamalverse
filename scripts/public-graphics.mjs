import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, readFile, readdir, realpath, rename, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { crc32 } from 'node:zlib';

const header = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
const families = ['matches', 'social', 'charts'];
const maxImage = 2 * 1024 * 1024;

// These are the two public ImageResponse formats, not arbitrary user uploads.
// Never publish a truncated PNG, even if the signature and IHDR still match.
function validPng(data, height) {
  if (!Buffer.isBuffer(data) || data.length < 57 || data.length > maxImage ||
      !data.subarray(0, 16).equals(header) || data.readUInt32BE(16) !== 1200 ||
      data.readUInt32BE(20) !== height) return false;
  let pixels = false;
  for (let i = 8; i + 12 <= data.length;) {
    const size = data.readUInt32BE(i);
    const end = i + 8 + size;
    if (end + 4 > data.length || crc32(data.subarray(i + 4, end)) !== data.readUInt32BE(end)) return false;
    const kind = data.toString('latin1', i + 4, i + 8);
    if (kind === 'IDAT' && size) pixels = true;
    if (kind === 'IEND') return pixels && !size && end + 4 === data.length;
    i = end + 4;
  }
  return false;
}

// Includes the actual localized typography, numbers, styles, embedded crests
// and logo. Neither a match id nor a versioned URL alone identifies the art.
export function posterKey(template, fonts) {
  const seed = createHash('sha256').update(template);
  for (const { data, ...face } of fonts) seed.update(JSON.stringify(face)).update(data);
  return poster => seed.copy().update(JSON.stringify(poster, (key, value) =>
    key === '_owner' ? undefined : value)).digest('hex');
}

// Only this directory of PNGs is shared by trusted builds. It has no input
// rows, manifests, HTML, secrets or Next build outputs. The second hash binds
// the bytes to their input key; swapping two same-sized valid PNGs is a miss.
export async function publicGraphics(family, root = process.cwd()) {
  if (!families.includes(family)) throw Error('Unknown public graphic family');
  const start = performance.now();
  let dir = await realpath(root);
  for (const part of ['.next', 'cache', 'public-graphics-v1', family]) {
    dir = join(dir, part);
    await mkdir(dir, { recursive: true });
    if (!(await lstat(dir)).isDirectory()) throw Error('Unsafe graphics cache directory');
    if (part === 'public-graphics-v1') {
      for (const entry of await readdir(dir, { withFileTypes: true })) {
        if (!entry.isDirectory() || !families.includes(entry.name)) throw Error('Unexpected graphics cache path');
      }
    }
  }
  const previous = new Map();
  const stale = new Set();
  for (const file of await readdir(dir, { withFileTypes: true })) {
    if (!file.isFile() || !/^[a-f0-9]{64}-[a-f0-9]{64}\.png$/.test(file.name)) throw Error('Unexpected graphics cache entry');
    previous.set(file.name.slice(0, 64), file.name);
    stale.add(file.name);
  }
  const seed = createHash('sha256').update(family).update(process.version)
    .update(await readFile(new URL('../package-lock.json', import.meta.url)));
  let rendered = 0, reused = 0, bytes = 0;
  async function png(identity, height, render) {
    if (height !== 630 && height !== 1200) throw Error('Unsupported graphic size');
    const key = seed.copy().update(String(height)).update(':').update(identity).digest('hex');
    const filename = data => key + '-' + createHash('sha256').update(key).update(data).digest('hex') + '.png';
    const old = previous.get(key);
    let data;
    if (old) {
      const path = join(dir, old);
      const info = await lstat(path);
      if (!info.isFile() || info.nlink !== 1) throw Error('Unsafe graphics cache file');
      if (info.size <= maxImage) data = await readFile(path);
    }
    const hit = validPng(data, height) && filename(data) === old;
    if (hit) reused++;
    else {
      data = await render();
      if (!validPng(data, height)) throw Error('Invalid PNG or dimensions: ' + identity);
      rendered++;
    }
    // Continue generating all selected assets even when the cache is full.
    if (rendered + reused <= 4096 && bytes + data.length <= 256 * 1024 * 1024) {
      bytes += data.length;
      const name = hit ? old : filename(data);
      if (!hit) {
        const temp = join(dir, '..', '..', randomUUID() + '.tmp');
        await writeFile(temp, data, { flag: 'wx' });
        await rename(temp, join(dir, name));
        previous.set(key, name);
      }
      stale.delete(name);
    }
    return data;
  }
  async function finish() {
    for (const name of stale) await unlink(join(dir, name));
    console.log('Public graphics [%s]: %d rendered, %d reused, %d bytes cached, %d ms',
      family, rendered, reused, bytes, Math.round(performance.now() - start));
  }
  return { png, finish };
}
