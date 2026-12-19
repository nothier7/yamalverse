import { cache } from 'react';
import { notFound } from 'next/navigation';
import { RECORDS, recordMatches, type RecordMatch } from '../competitionRecords';
import { buildHeadToHead } from '../headToHead';
import { OPPONENT_PROFILES } from '../opponents';
import type { STORIES } from '../insights';
import { getMatchLog } from './getMatchLog';

export const getRecordArchive = cache(async (): Promise<RecordMatch[]> => {
  const rows = await getMatchLog();
  if (!rows?.length) throw new Error('Match archive unavailable');
  return rows.map(({ id, date, team, type, opponent, result_score, result_outcome, season, year,
    competition, round, minutes, goals, assists, rating }) => ({
    id, date, team, type, opponent, result_score, result_outcome, season, year, competition, round,
    minutes, goals, assists, rating,
  }));
});

export const getRecord = cache(async (slug: string) => {
  const page = RECORDS.find(item => item.slug === slug);
  if (!page) notFound();
  const matches = recordMatches(page, await getRecordArchive());
  if (!matches.length) throw new Error(`Missing match data for ${page.slug}`);
  return { page, matches };
});

export const getMatchup = cache(async (slug: string) => {
  const profile = OPPONENT_PROFILES.find(item => item.slug === slug);
  if (!profile) notFound();
  const report = buildHeadToHead(profile, await getRecordArchive());
  if (!report) throw new Error(`No match history found for ${slug}`);
  return { profile, report };
});

export async function getStoryRecord(story: typeof STORIES[number]) {
  if (story.slug === 'el-clasico') {
    const { report } = await getMatchup('real-madrid');
    return { matches: report.matches, name: 'El Clásico' };
  }
  const { page, matches } = await getRecord(story.record);
  return { matches, name: story.slug === 'finals' ? 'finals' : page.name };
}
