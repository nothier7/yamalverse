import type { MatchDetail } from './queries/getMatchDetail';

// Project the same columns as PostgREST. Never pass a complete match object
// (including source URLs) to a component that requested a smaller view.
export function projectLog<Row>(rows: readonly MatchDetail[], fields: string): Row[] | null {
  const names = fields.split(/,\s*/);
  const result: Row[] = [];
  for (const row of [...rows].sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id)) {
    if (!names.every(name => Object.hasOwn(row, name))) return null;
    // MatchDetail was validated at the boundary. The same internal field
    // list specifies Row for both this projection and the database query.
    result.push(Object.fromEntries(names.map(name => [name, Reflect.get(row, name)])) as Row);
  }
  return result;
}
