import { appendMove, dayMs, restoreCard, utcDay, type Game, type Scorecard } from './daily.ts';

export const storageKey = 'yv:games:v2';

type Snapshot = { card: Scorecard; temporary: boolean };

export function gameStore() {
  let current: Snapshot | null = null;
  let saved: string | null = null;
  const listeners = new Set<() => void>();

  function publish(snapshot: Snapshot) {
    current = snapshot;
    for (const notify of listeners) notify();
  }

  function refresh() {
    const day = utcDay(Date.now());
    let temporary = current?.temporary ?? false;
    let raw = saved;
    if (!temporary) {
      try { raw = window.localStorage.getItem(storageKey); } catch { temporary = true; }
    }
    if (current?.card.day === day && saved === raw && temporary === current.temporary) return;
    saved = raw;
    publish({ card: restoreCard(raw, day), temporary });
  }

  function subscribe(notify: () => void) {
    listeners.add(notify);
    let timer: number;
    function sync() {
      refresh();
      window.clearTimeout(timer);
      const now = Date.now();
      timer = window.setTimeout(sync, dayMs - (now % dayMs));
    }
    function storage(event: StorageEvent) {
      if (event.key === storageKey || event.key === null) sync();
    }
    window.addEventListener('storage', storage);
    window.addEventListener('pageshow', sync);
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', sync);
    sync();
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('storage', storage);
      window.removeEventListener('pageshow', sync);
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', sync);
      listeners.delete(notify);
    };
  }

  function play(displayed: Scorecard, game: Game, move: number) {
    // A stale tab or a rapid second tap must not answer the following question.
    refresh();
    if (!current || displayed !== current.card) return;
    const card = appendMove(displayed, game, move);
    if (card === displayed) return;
    saved = JSON.stringify(card);
    let temporary = current.temporary;
    if (!temporary) {
      try { window.localStorage.setItem(storageKey, saved); } catch { temporary = true; }
    }
    publish({ card, temporary });
    return card;
  }

  return { subscribe, snapshot: () => current, play };
}
