import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { cache } from 'react';
import { readPublicMatches } from '../../../../cloudflare/public-matches.mjs';
import { isDetail, readBuildMatches } from '../matchStatic';
import { publicDatabase } from '../publicDatabase';
import type { MatchDetail } from './getMatchDetail';

let build: Promise<MatchDetail[]> | undefined;

export const publicMatches = cache(async (): Promise<readonly MatchDetail[] | null> => {
  const manifest = process.env.YV_CARD_ARCHIVE;
  if (process.env.NEXT_PHASE === 'phase-production-build' && manifest && manifest !== '{}') {
    build ??= readFile(join(/* turbopackIgnore: true */ process.cwd(), '.next/cache/match-details.json'), 'utf8')
      .then(raw => Array.from(readBuildMatches(raw, manifest).values()));
    return build;
  }
  try {
    const db = await publicDatabase();
    if (!db) return null;
    const rows: unknown = await readPublicMatches(db, {
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    });
    if (Array.isArray(rows) && rows.length && rows.every(isDetail)) return rows;
  } catch {
    console.warn('Match replica unavailable; using live match query');
  }
  return null;
});
