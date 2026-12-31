import assert from 'node:assert/strict';
import test from 'node:test';
import { claimDonationPrompt, visitDonationPage } from './donationPrompt.ts';

function storage() {
  const entries = new Map<string, string>();
  return {
    entries,
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => { entries.set(key, value); },
    removeItem: (key: string) => { entries.delete(key); },
  };
}

function browser() {
  return { sessionStorage: storage(), localStorage: storage() };
}

test('the third distinct content page qualifies; reloads, translations and filters do not count twice', () => {
  const tab = browser();
  for (const path of ['/', '/es', '/fr', '/matches', '/matches/', '/matches?season=2025-26', '/es/partidos', '/pt/jogos', '/ca/partits', '/']) {
    assert.equal(visitDonationPage(path, tab), false, path);
  }
  assert.equal(visitDonationPage('/matches/45', tab), true);
  assert.equal(tab.localStorage.entries.size, 0, 'leaving before the timer does not consume the prompt');
  assert.equal(visitDonationPage('/es/partidos/45', tab), true);
  assert.equal(visitDonationPage('/matches/46', tab), true);
});

test('support, utility and error routes neither count nor prompt', () => {
  const tab = browser();
  const skipped = ['/studio?at=100', '/games#missing-five', '/privacy', '/support', '/feedback?type=correction', '/404', '/error', '/_not-found', '/api/archive'];
  for (const path of skipped) assert.equal(visitDonationPage(path, tab), false);
  assert.equal(tab.sessionStorage.entries.size, 0);
  assert.equal(visitDonationPage('/', tab), false);
  assert.equal(visitDonationPage('/shooting', tab), false);
  for (const path of skipped) assert.equal(visitDonationPage(path, tab), false);
  assert.equal(visitDonationPage('/passing', tab), true);
});

test('sessions count separately, but displaying once starts a shared 30-day cooldown', () => {
  const first = browser();
  const second = { ...browser(), localStorage: first.localStorage };
  const now = Date.now();
  const end = now + 30 * 24 * 60 * 60 * 1000;
  for (const tab of [first, second]) {
    assert.equal(visitDonationPage('/', tab, now), false);
    assert.equal(visitDonationPage('/passing', tab, now), false);
    assert.equal(visitDonationPage('/shooting', tab, now), true);
  }
  assert.equal(claimDonationPrompt(first, now), true);
  assert.equal(first.sessionStorage.entries.size, 0);
  assert.equal(claimDonationPrompt(second, now + 1), false);
  assert.equal(visitDonationPage('/matches', first, end - 1), false);
  assert.equal(visitDonationPage('/matches', first, end), false);
  assert.equal(visitDonationPage('/passing', first, end), false);
  assert.equal(visitDonationPage('/shooting', first, end), true);
  assert.equal(claimDonationPrompt(first, end), true);
});

test('blocked storage or failed cooldown writes suppress the prompt', () => {
  const blocked = { ...browser(), get localStorage(): never { throw new Error('blocked'); } };
  assert.equal(visitDonationPage('/', blocked), false);
  assert.equal(claimDonationPrompt(blocked), false);
  const tab = browser();
  tab.sessionStorage.setItem = tab.localStorage.setItem = () => { throw new Error('full'); };
  assert.equal(visitDonationPage('/', tab), false);
  assert.equal(claimDonationPrompt(tab), false);
});
