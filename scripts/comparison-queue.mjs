import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import archive from './backfills/score-sequences.json' with { type: 'json' };
import updates from './backfills/post-match.json' with { type: 'json' };

// Shorter than the 30-day artifact lifetime, so expiration never triggers a re-export.
const retryWindow = 14 * 86_400_000;

export function packKey({ id, date, games }) {
  assert.ok(Number.isSafeInteger(id) && id > 0 && /^\d{4}-\d\d-\d\d$/.test(date), 'Invalid video fixture');
  return { id, name: 'yamalverse-' + date + '-' + id + '-g' + games };
}

function uploaded(name) {
  const repo = process.env.GITHUB_REPOSITORY;
  assert.ok(repo, 'Missing GitHub repository');
  const result = execFileSync('gh', ['api', 'repos/' + repo + '/actions/artifacts?name=' + name], { encoding: 'utf8' });
  const { artifacts } = JSON.parse(result);
  assert.ok(Array.isArray(artifacts), 'Cannot check previous comparison exports');
  return artifacts.some(a => a.name === name && a.expired === false && a.size_in_bytes > 0 &&
    a.workflow_run?.head_branch === 'main' &&
    String(a.workflow_run.head_repository_id) === process.env.GITHUB_REPOSITORY_ID);
}

export function videoQueue({ requested = '', appearances = updates.appearances, now = Date.now(), exists = uploaded } = {}) {
  if (requested) {
    assert.match(requested, /^[1-9]\d{0,9}$/, 'Enter a numeric match ID');
    const rows = [...archive.reports, ...appearances.map(a => a.sequence)];
    const index = rows.findIndex(s => String(s.id) === requested);
    assert.ok(index >= 0, 'No verified appearance for #' + requested);
    return [packKey({ ...rows[index], games: index + 1 })];
  }

  const queue = [];
  let latest = 0;
  for (const [index, { sequence, verifiedAt }] of appearances.entries()) {
    const verified = Date.parse(verifiedAt);
    assert.ok(Number.isFinite(verified), 'Missing match verification time');
    // A late insert changes the game number and share URL of every later fixture.
    latest = Math.max(latest, verified);
    if (now - latest >= retryWindow) continue;
    const item = packKey({ ...sequence, games: archive.reports.length + index + 1 });
    if (!exists(item.name)) queue.push(item);
  }
  return queue;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const jobs = videoQueue({ requested: process.env.VIDEO_MATCH });
  process.stdout.write('videos=' + JSON.stringify(jobs) + '\n');
}
