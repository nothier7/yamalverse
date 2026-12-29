import assert from 'node:assert/strict';
import test from 'node:test';
import { allowWrite, runImport } from './auto-import.mjs';

const env = {
  GITHUB_ACTIONS: 'true',
  GITHUB_REPOSITORY: 'nothier7/yamalverse',
  GITHUB_EVENT_NAME: 'schedule',
  GITHUB_REF: 'refs/heads/main',
  GITHUB_REF_PROTECTED: 'true',
  GITHUB_WORKFLOW_REF: 'nothier7/yamalverse/.github/workflows/import-appearances.yml@refs/heads/main',
  RUN_REFRESH_JOBS_IN_ACTIONS: 'true',
};

test('only the scheduled, protected production workflow can enable writes', () => {
  assert.equal(allowWrite([], env), false);
  assert.equal(allowWrite(['--write'], env), true);
  for (const key of Object.keys(env)) {
    assert.throws(() => allowWrite(['--write'], { ...env, [key]: 'false' }));
  }
  assert.throws(() => allowWrite(['--write'], { ...env, GITHUB_EVENT_NAME: 'workflow_dispatch' }));
  assert.throws(() => allowWrite(['--write', '--force'], env));
});

test('a delayed report never creates a zero, blocks a later game or advances past the missing appearance', async () => {
  const loaded = [], saved = [];
  const discover = async ({ since, onError }) => {
    assert.equal(since, '2026-12-20');
    onError('100');
    return ['absent', 'unused', 'unknown', 'starting', 'substitute'].map((participation, i) =>
      ({ espnId: String(101 + i), participation, date: '2026-12-' + (21 + i) }));
  };
  const options = {
    now: Date.parse('2026-12-29'), discover, known: [],
    async load(fixture) {
      loaded.push(fixture.espnId);
      if (fixture.espnId === '104') throw Error('raw provider data');
      return { report: 'verified' };
    },
    async save(fixture, provider, { write }) {
      assert.equal(provider.report, 'verified');
      saved.push([fixture.espnId, write]);
      return { status: write ? 'inserted' : 'dry_run', row: { id: 339 } };
    },
  };
  const preview = await runImport(options);
  assert.equal(preview.inserted, 0);
  assert.deepEqual(preview.pending.map(row => row.id), ['100', '103', '104']);
  assert.equal(JSON.stringify(preview).includes('raw provider data'), false);
  assert.deepEqual(loaded, ['104', '105']);
  assert.deepEqual(saved, [['105', false]]);
  const retry = await runImport({ ...options, write: true });
  assert.equal(retry.inserted, 1);
  assert.deepEqual(loaded, ['104', '105', '104', '105']);
  assert.deepEqual(saved.at(-1), ['105', true]);
});

test('published scores skip provider requests; conflicting results raise a review instead of an edit', async () => {
  const sheet = { team: 'Spain', opponent: 'France', competition: 'UEFA Nations League', date: '2027-03-22', score: '1-0' };
  const args = [sheet.team, sheet.date, sheet.opponent, sheet.competition];
  const result = await runImport({
    now: Date.parse('2027-03-25'), known: [{ sheet }],
    async discover({ skip, since }) {
      assert.equal(since, '2027-02-23');
      assert.equal(skip(...args, '1-0'), true);
      assert.equal(skip('Barcelona', '2027-03-01', 'Espanyol', 'La Liga', '1-0'), false);
      assert.equal(skip(...args, '0-1'), true);
      return [];
    },
  });
  assert.deepEqual(result, { inserted: 0, matches: [], pending: [{ date: sheet.date, stage: 'published fixture conflict' }] });
});
