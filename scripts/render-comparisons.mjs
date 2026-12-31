import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { raceCanvas } from '../src/app/comparison/raceCanvas.ts';
import { packKey } from './comparison-queue.mjs';
import { comparisonPack } from './comparison-pack.mjs';

const width = 1080, height = 1920, fps = 30;
const command = (key, fallback) => process.env[key] || fallback;

export function loadFont() {
  for (const weight of [500, 700, 800]) {
    const path = new URL('../node_modules/@fontsource/geist/files/geist-latin-' + weight + '-normal.woff2', import.meta.url);
    assert.ok(GlobalFonts.registerFromPath(fileURLToPath(path), 'Geist'), 'Cannot load Geist ' + weight);
  }
}

export function verifyClip(streams, frames) {
  assert.equal(streams.length, 1, 'Expected a single silent video stream');
  const [stream] = streams;
  assert.equal(stream.codec_name, 'h264');
  assert.equal(stream.pix_fmt, 'yuv420p');
  assert.equal(stream.width, width);
  assert.equal(stream.height, height);
  assert.equal(stream.r_frame_rate, fps + '/1');
  assert.equal(Number(stream.nb_read_frames), frames, 'Incomplete render');
}

export async function encode(clip, path, { locale = 'en', skin } = {}) {
  const canvas = createCanvas(width, height);
  const draw = raceCanvas(canvas, clip.film, locale, 'Geist', skin,
    asset => loadImage(fileURLToPath(new URL('../public' + asset, import.meta.url))));
  await draw.ready;
  const env = skin ? { PATH: process.env.PATH } : process.env;
  const count = Math.ceil(fps * clip.film.duration);
  const encoder = spawn(command('FFMPEG_PATH', 'ffmpeg'), [
    '-hide_banner', '-loglevel', 'error', '-n', '-f', 'rawvideo', '-pixel_format', 'rgba',
    '-video_size', width + 'x' + height, '-framerate', String(fps), '-i', 'pipe:0',
    '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart', path,
  ], { env, stdio: ['pipe', 'ignore', skin ? 'ignore' : 'inherit'] });
  const done = new Promise((accept, reject) => {
    encoder.once('error', reject);
    encoder.once('close', code => code === 0 ? accept() : reject(Error('FFmpeg exited with ' + code)));
  });

  // Canvas data references native pixel memory. Snapshot each frame before drawing the next one.
  function* frames() {
    for (let i = 0; i < count; i++) {
      draw(i / fps);
      yield Buffer.from(canvas.data());
    }
  }
  try {
    await Promise.all([done, pipeline(frames(), encoder.stdin)]);
  } catch (error) {
    encoder.kill();
    await done.catch(() => {});
    throw error;
  }
  const probe = execFileSync(command('FFPROBE_PATH', 'ffprobe'), [
    '-v', 'error', '-count_frames', '-show_streams', '-of', 'json', path,
  ], { env, encoding: 'utf8', stdio: skin ? ['ignore', 'pipe', 'ignore'] : undefined });
  verifyClip(JSON.parse(probe).streams, count);
  if (!skin) process.stdout.write(clip.slug + ': ' + count + ' frames verified\n');
}

export async function renderPack(pack, root, render = encode) {
  const destination = join(root, packKey(pack).name);
  mkdirSync(dirname(destination), { recursive: true });
  const work = mkdtempSync(destination + '.partial-');
  try {
    for (const clip of pack.clips) {
      await render(clip, join(work, clip.slug + '.mp4'));
    }
    writeFileSync(join(work, 'captions.txt'), pack.clips.map(c => c.slug + '.mp4\n' + c.caption).join('\n\n') + '\n');
    renameSync(work, destination);
    return destination;
  } catch (error) {
    rmSync(work, { recursive: true, force: true });
    throw error;
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [id, dir = 'out/comparisons', ...extra] = process.argv.slice(2);
  assert.ok(/^[1-9]\d*$/.test(id) && !extra.length, 'Usage: npm run videos:match -- MATCH_ID [OUTPUT_ROOT]');
  const pack = comparisonPack(Number(id));
  loadFont();
  const folder = await renderPack(pack, resolve(dir));
  process.stdout.write('Comparison pack: ' + folder + '\n');
}
