import { setTimeout as wait } from 'node:timers/promises';

export const leagues = {
  l_1Isor4: 'Bundesliga',
  l_0ErfuF: 'La Liga',
  l_3FJFUl: 'Ligue 1',
  l_4WFCIZ: 'Premier League',
  l_0ALvwF: 'Serie A',
};
export const seasons = ['2026/2027','2025/2026'] as const;

export function pitchClient(key = process.env.PITCHAPI_KEY) {
  if (!key) throw Error('PITCHAPI_KEY is required');
  let next = 0;
  let blocked = false;
  return async (path: string): Promise<unknown> => {
    for (let attempt = 0; attempt < 3; attempt++) {
      if (blocked) throw Error('PitchAPI credentials or quota unavailable');
      const slot = Math.max(next, Date.now());
      next = slot + 108;
      await wait(slot - Date.now());
      const response = await fetch('https://api.pitchapi.dev/v1/' + path, {
        headers: { 'X-API-KEY':key }, redirect:'error', cache:'no-store',
        signal: AbortSignal.timeout(18000),
      }).catch(() => null);
      if (response?.ok) {
        const result: unknown = await response.json();
        if (result && typeof result === 'object' && 'data' in result) return result.data;
      }
      if (response && response.status < 500) {
        blocked = [401,403,429].includes(response.status);
        throw Error('PitchAPI '+ response.status +' for '+path);
      }
      await wait(600 * (attempt + 1));
    }
    throw Error('PitchAPI unavailable: ' + path);
  };
}
