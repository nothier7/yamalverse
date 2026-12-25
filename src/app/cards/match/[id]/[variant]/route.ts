import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { getTeamCrest } from '../../../../components/teamCrests';
import { matchCard } from '../../../../lib/matchCard';
import { FORMATS, parseCardPath } from '../../../../lib/matchCardFormat';
import { getMatchDetail } from '../../../../lib/queries/getMatchDetail';
import { matchPoster } from '../../MatchPoster';

async function asset(file: string | null) {
  if (!file) return null;
  try {
    const bytes = await readFile(join(process.cwd(), 'public', file));
    return 'data:image/png;base64,' + bytes.toString('base64');
  } catch {
    return null;
  }
}

async function font(weight: 500 | 800) {
  const data = await readFile(join(process.cwd(), 'node_modules/@fontsource/geist/files',
    `geist-latin-${weight}-normal.woff`));
  return { name: 'Geist', weight, data };
}

const assets = Promise.all([asset('/yamal-logo.png'), font(500), font(800)]);

export async function GET(_request: Request, { params }: { params: Promise<{ id: string; variant: string }> }) {
  const { id, variant } = await params;
  const card = parseCardPath(id, variant);
  if (!card) return new Response(null, { status: 404 });
  const record = await getMatchDetail(card.id);
  if (record.kind !== 'match') return new Response(null, {
    status: record.kind === 'missing' ? 404 : 503, headers: { 'Cache-Control': 'no-store' },
  });
  const { match } = record;
  const [[logo, medium, bold], team, opponent] = await Promise.all([
    assets, asset(getTeamCrest(match.team)), asset(getTeamCrest(match.opponent)),
  ]);
  const { width, height } = FORMATS[card.format];
  return new ImageResponse(matchPoster(matchCard(match, card.locale), card.format, { logo, team, opponent }), {
    width, height, fonts: [medium, bold],
    headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60' },
  });
}
