import { ImageResponse } from 'next/og';
import { chartRequest, chartResponse, unavailable } from '../../lib/chartCache';
import { partnerImage, readChemistryChart } from '../../lib/chemistry';
import { chemistryArchive } from '../../lib/chemistryData';
import { reportFonts as fonts } from '../../lib/previewFonts';
import { poster } from './Poster';

export async function GET(request: Request) {
  const url = chartRequest(request);
  if (!url) return unavailable(400);
  const parsed = readChemistryChart(chemistryArchive, url);
  if (parsed.status !== 200) return unavailable(parsed.status);
  const { report, locale, square } = parsed;
  return chartResponse(request, {
    href: partnerImage(locale, report.filters, square), report: chemistryArchive,
    render: async () => new ImageResponse(poster(report, locale, square), {
      width: 1200, height: square ? 1200 : 630, fonts: await fonts,
    }).arrayBuffer(),
  });
}
