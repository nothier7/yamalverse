import test from 'node:test';
import assert from 'node:assert/strict';
import { archiveBriefing } from './briefing.ts';

test('archive briefing counts appearances with contributions, not contributions as appearances', () => {
  const score = { goals: 2, assists: 1, id: 1, date: '2026-12-02' };
  const blank = { ...score, goals: 0, assists: 0 };
  assert.match(archiveBriefing([score, blank, score])?.headline ?? '', /2 of his last 3/);
  assert.match(archiveBriefing([score, score])?.headline ?? '', /each of his last 2/);
  assert.equal(archiveBriefing([score, { ...score, assists: null }, score]), null);
  assert.equal(archiveBriefing([]), null);
});
