import { nextGames, parseEventSummary, parseSchedule, readLineup, recentFixture, teams, validEventId, type Fixture, type FixtureEvent } from '../matchday.ts';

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

export async function getMatchdayHub(read = espn, clock = Date.now) {
  const sides = ['Barcelona', 'Spain'] as const;
  const schedules = await Promise.all(sides.map(team => {
    const path = 'teams/' + teams[team] + '/schedule';
    return Promise.all([read(path + '?fixture=true'), read(path)]);
  }));
  const now = clock();
  const club = parseSchedule(schedules[0][0], 'Barcelona', now);
  const country = parseSchedule(schedules[1][0], 'Spain', now);
  const [fixture] = nextGames(club, country, now);
  const recent = schedules.flatMap((feeds, index) => feeds.map(feed => recentFixture(feed, sides[index], now)))
    .filter(f => f !== undefined).sort((a, b) => Date.parse(b.kickoff) - Date.parse(a.kickoff)).at(0);
  const [selection, summary] = await Promise.all([
    selectionFor(fixture, now, read),
    recent && recent.id !== fixture?.id ? read('summary?event=' + recent.id) : null,
  ]);
  const event = recent && parseEventSummary(summary, recent.id, now);
  const current = event && recent && event.kind !== 'upcoming' && event.fixture.team === recent.team &&
    Date.parse(event.fixture.kickoff) === Date.parse(recent.kickoff)
    ? { event, selection: event.kind === 'final' ? event.participation : readLineup(summary, event.fixture) } : null;
  return { fixture, selection, now, partial: club === null || country === null, current };
}
