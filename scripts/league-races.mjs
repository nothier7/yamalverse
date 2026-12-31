import { isDeepStrictEqual } from 'node:util';
import { pathToFileURL } from 'node:url';
import { readFile, writeFile } from 'node:fs/promises';
import { leagues } from '../src/app/lib/pitchClient.ts';
import { verifiedSnapshot } from '../src/app/lib/pitchAggregate.ts';
import { seasons } from '../src/app/lib/topRight.ts';

const stats = ['dribbles', 'created', 'goals'];
const validLabel = value => typeof value === 'string' && value.trim().length > 0 &&
  value.length <= 128 && !/[\p{Cc}<>]/u.test(value);

// All outfield players compete, including substitutes and new arrivals. The
// five visible names are selected afresh every month, not at the final cutoff.
export function monthlyLeaders(matches) {
  const months = new Map();
  const seen = new Set();
  for (const match of matches.toSorted((a, b) => a.date.localeCompare(b.date))) {
    if (seen.has(match.id) || !Object.values(leagues).includes(match.league) ||
        !/^\d{4}-\d\d-\d\d$/.test(match.date) || new Date(match.date).toISOString().slice(0, 10) !== match.date) {
      throw Error('Invalid or duplicate fixture');
    }
    seen.add(match.id);
    const key = match.date.slice(0, 7);
    const group = months.get(key) ?? [];
    group.push(match);
    months.set(key, group);
  }

  const totals = new Map();
  const order = new Map(stats.map(stat => [stat, new Map()]));
  const frames = [];
  for (const [month, games] of months) {
    const before = new Map(totals);
    for (const game of games) {
      const lineup = new Set();
      for (const line of game.lines) {
        const { id, name, team } = line;
        if (typeof id !== 'string' || !/^p_[\w-]{1,48}$/.test(id) || !validLabel(name) ||
            !validLabel(team) || lineup.has(id) ||
            stats.some(key => !Number.isSafeInteger(line[key]) || line[key] < 0)) {
          throw Error('Invalid player identity or counts');
        }
        lineup.add(id);
        const player = totals.get(id);
        const next = { id, name, team };
        for (const stat of stats) next[stat] = (player?.[stat] ?? 0) + line[stat];
        totals.set(id, next);
      }
    }
    const frame = { month };
    for (const stat of stats) {
      const prior = order.get(stat);
      const ranked = [...totals.values()].sort((a, b) => b[stat] - a[stat] ||
        (prior.get(a.id) ?? totals.size) - (prior.get(b.id) ?? totals.size) || a.id.localeCompare(b.id, 'en'));
      order.set(stat, new Map(ranked.map((p, i) => [p.id, i])));
      frame[stat] = ranked.slice(0, 5).map(p => ({
        id: p.id, name: p.name, team: p.team, value: p[stat], previous: before.get(p.id)?.[stat] ?? 0,
      }));
    }
    frames.push(frame);
  }
  return frames;
}

function period(id, label, matches) {
  const frames = monthlyLeaders(matches);
  const cutoff = matches.map(m => m.date).sort().at(-1);
  if (!cutoff || !Object.values(leagues).every(league => matches.some(m => m.league === league))) {
    throw Error('Incomplete league race');
  }
  return { id, label, cutoff, matches: matches.length, frames };
}

// A partial refresh may have persisted fixtures not yet safe for the public
// site. Require the full normalized archive to reproduce the published totals.
export async function leagueRaces({ readArchive, readSnapshot }) {
  const [older, current] = await Promise.all(['2025', '2026'].map(async season => {
    const [{ matches }, snapshot] = await Promise.all([readArchive(season), readSnapshot(season, false)]);
    if (matches.some(m => m.date < season + '-07-01' || m.date >= (Number(season) + 1) + '-07-01') ||
        !isDeepStrictEqual(verifiedSnapshot(matches, season), snapshot)) {
      throw Error('League archive and publication differ; wait for a complete refresh');
    }
    return matches;
  }));
  return [
    period('year-2026', '2026', [...older, ...current].filter(m => m.date.startsWith('2026-'))),
    period('season-2026', seasons['2026'], current),
    period('season-2025', seasons['2025'], older),
  ];
}

export function formatBoards(boards) {
  // Keep each set of monthly rankings on a separate line for review.
  return '[\n' + boards.map(({ frames, ...period }) =>
    '  ' + JSON.stringify(period).slice(0, -1) + ',"frames":[\n' +
    frames.map(frame => '    ' + JSON.stringify(frame)).join(',\n') + '\n  ]}'
  ).join(',\n') + '\n]\n';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = new URL('../src/app/lib/leagueRaceData.json', import.meta.url);
  if (process.argv.length > 3 || ![undefined, '--write'].includes(process.argv[2])) throw Error('Expected optional --write');
  const boards = await leagueRaces(await import('../src/app/lib/pitchStore.ts'));
  const output = formatBoards(boards);
  if (process.argv[2] === '--write') {
    const stored = JSON.parse(await readFile(file, 'utf8'));
    for (const old of stored) {
      const next = boards.find(b => b.id === old.id);
      if (!next || next.cutoff < old.cutoff || next.matches < old.matches) throw Error('Refusing to reduce league race coverage');
    }
    await writeFile(file, output);
  } else process.stdout.write(output);
}
