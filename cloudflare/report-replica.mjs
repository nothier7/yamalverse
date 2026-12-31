import { readEngagement } from '../src/app/lib/engagement.ts';

// These are absolute, append-only counters. A delayed retry must not undo
// a newer value already mirrored by another Worker.
export const engagementUpsert = `
INSERT INTO engagement_daily (day, surface, action, total)
SELECT value ->> '$.day', value ->> '$.surface', value ->> '$.action', value ->> '$.total'
FROM json_each(?) WHERE true
ON CONFLICT(day, surface, action) DO UPDATE SET total = excluded.total
WHERE excluded.total > engagement_daily.total`;

export function counters(rows) {
  const keys = new Set();
  return rows.map(({ day, surface, action, total }) => {
    const key = JSON.stringify([day, surface, action]);
    if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
        !Number.isFinite(Date.parse(day)) || new Date(day).toISOString().slice(0, 10) !== day ||
        typeof surface !== 'string' || typeof action !== 'string' ||
        !readEngagement(new URLSearchParams({ surface, action })) || keys.has(key) ||
        !['string', 'number'].includes(typeof total) || !/^[1-9]\d*$/.test(total) ||
        !Number.isSafeInteger(Number(total))) {
      throw Error('Invalid daily engagement counter');
    }
    keys.add(key);
    return { day, surface, action, total: Number(total) };
  });
}

export async function mirrorEngagement(db, rows) {
  const values = counters(rows);
  for (let i = 0; i < values.length; i += 500) {
    const page = JSON.stringify(values.slice(i, i + 500));
    const result = await db.prepare(engagementUpsert).bind(page).run();
    if (!result.success) throw Error('Engagement mirror failed');
  }
}
