import { nextGames, parseSchedule, readLineup, teams, type Selection } from '../matchday';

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

export async function getMatchday() {
  const [barcelona, spain] = await Promise.all(
    [teams.Barcelona, teams.Spain].map(id => espn('teams/' + id + '/schedule?fixture=true')),
  );
  const now = Date.now();
  const club = parseSchedule(barcelona, 'Barcelona', now);
  const country = parseSchedule(spain, 'Spain', now);
  const [fixture] = nextGames(club, country, now);
  let selection: Selection = 'unknown';
  if (fixture?.timed && Date.parse(fixture.kickoff) - now < 4 * 3600_000) {
    selection = readLineup(await espn('summary?event=' + fixture.id), fixture);
  }
  return { fixture, selection, now, partial: club === null || country === null };
}

export type Matchday = Awaited<ReturnType<typeof getMatchday>>;
