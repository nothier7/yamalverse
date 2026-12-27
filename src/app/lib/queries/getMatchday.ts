import { nextGames, parseEventSummary, parseSchedule, readLineup, teams, validEventId, type Fixture, type FixtureEvent } from '../matchday.ts';

async function espn(path: string): Promise<unknown> {
  try {
    const response = await fetch('https://site.api.espn.com/apis/site/v2/sports/soccer/all/' + path, {
      next: { revalidate: 300 }, signal: AbortSignal.timeout(2500),
    });
    if (response.ok) return await response.json();
  } catch {
    // An unavailable schedule must not block access to the match archive.
  }
  return null;
}

export async function getSchedule(read = espn, clock = Date.now) {
  const [barcelona, spain] = await Promise.all(
    [teams.Barcelona, teams.Spain].map(id => read('teams/' + id + '/schedule?fixture=true')),
  );
  const now = clock();
  const club = parseSchedule(barcelona, 'Barcelona', now);
  const country = parseSchedule(spain, 'Spain', now);
  return { fixtures: nextGames(club, country, now), now, partial: club === null || country === null };
}

async function selectionFor(fixture: Fixture | undefined, now: number, read = espn) {
  if (fixture?.timed && Date.parse(fixture.kickoff) - now < 4 * 3600_000) {
    return readLineup(await read('summary?event=' + fixture.id), fixture);
  }
  return 'unknown';
}

export async function getMatchday(read = espn, clock = Date.now) {
  const { fixtures: [fixture], now, partial } = await getSchedule(read, clock);
  return { fixture, selection: await selectionFor(fixture, now, read), now, partial };
}

export async function getFixtureEvent(id: string): Promise<FixtureEvent | null> {
  if (!validEventId(id)) return null;
  const { fixtures, now } = await getSchedule();
  const fixture = fixtures.find(game => game.id === id);
  if (fixture) return { kind: 'upcoming', fixture, selection: await selectionFor(fixture, now) };
  return parseEventSummary(await espn('summary?event=' + id), id, now);
}

export type Matchday = Awaited<ReturnType<typeof getMatchday>>;
