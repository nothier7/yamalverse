import assert from 'node:assert/strict';
import test from 'node:test';
import { teamSheets } from '../lib/availability.ts';
import { recordAge, recordMatchHref } from '../lib/recordMilestones.ts';
import { recordGroups } from './recordsData.ts';

const milestones = recordGroups.flatMap(group => group.entries);

test('every milestone has a source, a valid date and a unique title', () => {
  assert.equal(new Set(milestones.map(row => row.title)).size, milestones.length);
  for (const { title, event, sourceUrl } of milestones) {
    const source = new URL(sourceUrl);
    assert.equal(source.protocol, 'https:', title);
    assert.notEqual(source.pathname, '/', title);
    assert.equal(new Date(event.date).toISOString().slice(0, 10), event.date, title);
  }
});

test('each fixture milestone links to a single recorded appearance', () => {
  const appearances = teamSheets.filter(row => row.id !== null);
  for (const { title, event } of milestones) {
    if (event.kind === 'fixture') assert.ok(recordMatchHref(event, appearances), title);
  }
});

test('distinguishes former Champions League records from the later milestones', () => {
  const champions = recordGroups.find(group => group.id === 'champions-league');
  assert.ok(champions);
  for (const date of ['2024-02-21', '2024-04-10']) {
    const record = champions.entries.find(row => row.event.date === date);
    assert.ok(record);
    assert.match(record.title, /at the time/i);
  }
  const thirty = champions.entries.find(row => row.title.includes('30 Champions League appearances'));
  assert.ok(thirty);
  assert.deepEqual(recordAge(thirty.event.date), { years: 18, days: 240 });
});
