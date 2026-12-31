import { canonicalPath } from './siteLanguages.ts';

const visitsKey = 'yamalverse:donation:visits:v1';
const shownKey = 'yamalverse:donation:shown:v1';
const cooldownMs = 30 * 24 * 60 * 60 * 1000;
const excluded = /^\/(?:studio|games|support|privacy|feedback|contact|terms|api|_not-found|not-found|error|404|500)(?:\/|$)/;

type PromptStorage = {
  sessionStorage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
  localStorage: Pick<Storage, 'getItem' | 'setItem'>;
};

function coolingDown(storage: PromptStorage, now: number) {
  const shown = storage.localStorage.getItem(shownKey);
  return shown !== null && now - Number(shown) < cooldownMs;
}

export function visitDonationPage(pathname: string, storage: PromptStorage, now = Date.now()) {
  const path = canonicalPath(pathname);
  if (excluded.test(path)) return false;
  try {
    if (coolingDown(storage, now)) return false;
    const saved: unknown = JSON.parse(storage.sessionStorage.getItem(visitsKey) ?? '[]');
    if (!Array.isArray(saved) || saved.length > 2 || !saved.every(page => typeof page === 'string')) return false;
    if (saved.includes(path)) return false;
    // Only the first two paths are needed. A cancelled display can retry on the next page.
    if (saved.length === 2) return true;
    storage.sessionStorage.setItem(visitsKey, JSON.stringify([...saved, path]));
  } catch {
    // Private browsing may block reading the storage objects themselves.
  }
  return false;
}

export function claimDonationPrompt(storage: PromptStorage, now = Date.now()) {
  try {
    if (coolingDown(storage, now)) return false;
    storage.sessionStorage.removeItem(visitsKey);
    storage.localStorage.setItem(shownKey, String(now));
    return true;
  } catch {
    return false;
  }
}
