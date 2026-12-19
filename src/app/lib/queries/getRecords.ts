import { cache } from 'react';
import { notFound } from 'next/navigation';
import { RECORDS, recordMatches, type RecordMatch } from '../competitionRecords';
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
