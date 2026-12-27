import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { videoQueue } from './comparison-queue.mjs';
import { comparisonPack } from './comparison-pack.mjs';
import { renderPack, verifyClip } from './render-comparisons.mjs';

const verifiedAt = '2027-03-01T12:00:00Z';
const now = Date.parse(verifiedAt);
const appearances = [
  { sequence: { id: 341, date: '2027-01-01' }, verifiedAt },
  { sequence: { id: 340, date: '2027-02-23' }, verifiedAt },
];

test('post-match queue retries only unfinished uploads, starting at verification not kickoff', () => {
  const uploaded = new Set();
  const exists = name => uploaded.has(name);
  const options = { now, appearances, exists };
  const [one, two] = videoQueue(options);
  assert.deepEqual([one, two], [
    { id: 341, name: 'yamalverse-2027-01-01-341-g209' },
    { id: 340, name: 'yamalverse-2027-02-23-340-g210' },
  ]);
  uploaded.add(two.name);
  assert.deepEqual(videoQueue({ ...options, now: now + 86400000 }), [one]);
  uploaded.add(one.name);
  assert.deepEqual(videoQueue(options), []);
  assert.throws(() => videoQueue({ ...options, exists: () => { throw Error('GitHub offline'); } }), /offline/);
});

test('a delayed earlier appearance refreshes every shifted cutoff, even after its initial retry window', () => {
  const old = '2027-01-01T00:00:00Z';
  const earlier = { sequence: { id: 339, date: '2026-12-29' }, verifiedAt: old };
  const later = { ...appearances[1], verifiedAt: old };
  const uploaded = new Set(videoQueue({
    appearances: [earlier, later], now: Date.parse(old), exists: () => false,
  }).map(item => item.name));
  const shifted = videoQueue({
    appearances: [earlier, appearances[0], later], now, exists: name => uploaded.has(name),
  });
  assert.deepEqual(shifted.map(item => item.id), [341, 340]);
  assert.notEqual(shifted[1].name, [...uploaded][1]);
});

test('no work for empty logs or expired retry windows and no duplicate packs on artifact expiry', () => {
  const exists = () => assert.fail('No artifact request expected');
  assert.deepEqual(videoQueue({ now, appearances: [], exists }), []);
  assert.deepEqual(videoQueue({ now: now + 14 * 86400000, appearances, exists }), []);
  assert.throws(() => videoQueue({ now, appearances: [{ verifiedAt: null }], exists }), /verification/);
});

test('manual replay selects a verified ID, never arbitrary paths or scripts', () => {
  const replay = requested => videoQueue({ requested, appearances, exists: () => true });
  assert.deepEqual(replay('322'), [{ id: 322, name: 'yamalverse-2026-12-02-322-g208' }]);
  assert.equal(replay('340')[0].id, 340);
  for (const invalid of ['0', '0322', '322 ', '1e2', '322/../', '322\nextra', '9999999']) {
    assert.throws(() => replay(invalid));
  }
});

test('a broken clip leaves no published partial pack; a retry publishes the captions and only three videos', async t => {
  const root = mkdtempSync(join(tmpdir(), 'yv-video-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const pack = comparisonPack(322);
  const save = (clip, path) => writeFileSync(path, clip.slug);
  await assert.rejects(renderPack(pack, root, (clip, path) => {
    save(clip, path);
    if (clip === pack.clips[1]) throw Error('Interrupted');
  }), /Interrupted/);
  assert.deepEqual(readdirSync(root), []);
  const output = await renderPack(pack, root, save);
  assert.equal(output, join(root, 'yamalverse-2026-12-02-322-g208'));
  assert.deepEqual(readdirSync(output).sort(), ['captions.txt', ...pack.clips.map(c => c.slug + '.mp4')].sort());
  const captions = readFileSync(join(output, 'captions.txt'), 'utf8');
  for (const clip of pack.clips) assert.ok(captions.includes(clip.slug + '.mp4\n' + clip.caption));
});

test('a short, landscape, incompatible, or extra stream cannot pass verification', () => {
  const video = { codec_name: 'h264', width: 1080, height: 1920, pix_fmt: 'yuv420p', r_frame_rate: '30/1', nb_read_frames: '540' };
  verifyClip([video], 540);
  for (const bad of [{ width: 1920 }, { nb_read_frames: '539' }, { codec_name: 'vp9' }, { pix_fmt: 'yuv444p' }]) {
    assert.throws(() => verifyClip([{ ...video, ...bad }], 540));
  }
  assert.throws(() => verifyClip([video, {}], 540));
});
