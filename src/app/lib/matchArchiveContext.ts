import { knockoutStage } from './bigGames.ts';
import { competitionKey } from './competitionKey.ts';
import { COMPETITIONS } from './competitionRecords.ts';
import { validMatchId } from './matchArchive.ts';
import { competitionEs, spanishPath, teamEs, type Locale } from './locale.ts';
import { matchHref, readMatchScore } from './matchSummary.ts';
import { profileForOpponent } from './opponents.ts';
import { competitionLabel } from './progression.ts';
import type { MatchLogRow } from './queries/getMatchLog';
import { buildSeasonArchive, seasonSlug } from './seasonArchive.ts';
import { teamMatchesHref } from './teamStats.ts';

export function archivePaths(rows: readonly MatchLogRow[]) {
  const valid = rows.filter(({ id }) => validMatchId(id));
  return [
    ...buildSeasonArchive(valid).map(({ slug }) => `/seasons/${slug}`),
    ...new Set(valid.map(({ id }) => matchHref(id))),
  ];
}

type Context = Pick<MatchLogRow, 'team' | 'opponent' | 'competition' | 'type' | 'season' | 'year' | 'round'>;

type Performance = Pick<MatchLogRow, 'team' | 'result_score' | 'minutes' | 'goals' | 'assists'>;

export function performanceLine({ team, result_score, minutes, goals, assists }: Performance) {
  const duration = minutes === null ? null : `${minutes} minute${minutes === 1 ? '' : 's'}`;
  const score = readMatchScore(result_score);
  if (goals !== null && assists !== null && score && team && goals + assists > 0 && goals + assists <= score.teamScore) {
    const share = score.teamScore === 1 ? 'the only goal' : `${goals + assists} of ${score.teamScore} goals`;
    return `Lamine Yamal was directly involved in ${share} for ${team}${duration ? ` in ${duration}` : ''}.`;
  }
  if (!duration) return null;
  const without = goals === 0 && assists === 0 ? ' without a goal or an assist' : '';
  return `Lamine Yamal played ${duration}${team ? ` for ${team}` : ''}${without}.`;
}

export function relatedRecords(match: Context, locale: Locale = 'en') {
  const es = locale === 'es';
  const links: { href: string; label: string }[] = [];
  const { opponent, type, team } = match;
  const slug = seasonSlug(match);
  if (slug && team === (type === 'Club' ? 'Barcelona' : 'Spain')) {
    links.push({ href: `/seasons/${slug}`, label: `${es ? teamEs(team) : team} ${type === 'Club' ? match.season : match.year}` });
  }
  if (opponent) {
    const profile = profileForOpponent(opponent, type);
    links.push(profile
      ? { href: `/opponents/${profile.slug}`, label: es ? `Contra ${teamEs(profile.name)}` : `Record vs ${profile.name}` }
      : { href: `/matches?${new URLSearchParams({ q: opponent })}`, label: es ? `Contra ${teamEs(opponent)}` : `Matches vs ${opponent}` });
  }
  if (match.competition && type) {
    const key = competitionKey(match.competition);
    const record = COMPETITIONS.find(item => item.key === key && item.type === type);
    links.push(record
      ? { href: `/${record.slug}`, label: es ? competitionEs(key) : `${record.name} record` }
      : { href: teamMatchesHref(type, null, key), label: es ? competitionEs(key) : `${competitionLabel(key)} matches` });
  }
  const stage = knockoutStage(match);
  if (stage) links.push(stage === 'Final'
    ? { href: '/finals', label: es ? 'Finales' : 'Finals' }
    : { href: '/knockouts', label: es ? 'Eliminatorias' : 'Knockout games' });
  return es ? links.flatMap(({ href, label }) => {
    const translated = spanishPath(href);
    return translated ? [{ href: translated, label }] : [];
  }) : links;
}
