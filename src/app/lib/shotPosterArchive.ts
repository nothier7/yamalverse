import { chartVersion } from './chartCache.ts';
import { graphicFile } from './graphicFile.ts';
import { shotParams, type ShotReport } from './shotMap.ts';
import type { SiteLanguage } from './siteLanguages';

export const posterDirectory = 'build/shot-posters';
export const posterPresets = ['', 'view=goal', 'goals=1', 'team=club', 'team=international'];

// The public URL still hashes the full live report. Only the raster cache
// ignores unrelated fields, e.g. a booking in an old fixture.
export function shotPosterFile(report: ShotReport, locale: SiteLanguage, square: boolean) {
  const { fixture, filters, summary, visible, covered, count, supplemental } = report;
  if (fixture || !covered || !posterPresets.includes(shotParams(filters).toString())) return null;
  return chartVersion({ locale, square, filters, summary, visible, covered, count, supplemental }) + '.png';
}

const pngHeader = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
const pngFooter = Buffer.from('0000000049454e44ae426082', 'hex');

export function validPoster(data: Buffer, square: boolean) {
  return data.length >= 45 && data.subarray(0, 16).equals(pngHeader) && data.subarray(-12).equals(pngFooter) &&
    data.readUInt32BE(16) === 1200 && data.readUInt32BE(20) === (square ? 1200 : 630);
}

export async function readShotPoster(report: ShotReport, locale: SiteLanguage, square: boolean) {
  const file = shotPosterFile(report, locale, square);
  if (!file) return null;
  const png = await graphicFile(posterDirectory + '/' + file).catch(() => null);
  return png && validPoster(png, square) ? png : null;
}
