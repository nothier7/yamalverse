import type { RacePreview } from '../comparison/raceCanvas';

export type GraphicFormat = 'wide' | 'square';

// Only the shared AnalysisPoster masthead is replaced. Leave the chart,
// scale, source credits and as-of date intact at their original resolution.
export function drawGraphic(canvas: HTMLCanvasElement, image: HTMLImageElement, format: GraphicFormat,
  title: string, skin?: RacePreview) {
  const square = format === 'square';
  const height = square ? 1200 : 630;
  if (image.naturalWidth !== 1200 || image.naturalHeight !== height) throw Error('Unexpected chart dimensions');
  canvas.width = 1200;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Error('Canvas unavailable');
  ctx.drawImage(image, 0, 0);
  if (!skin) return;
  const bottom = square ? 78 : 60;
  const { template, colors, sheet, backdrop, handle, logo } = skin;
  const editorial = template === 'editorial', broadcast = template === 'broadcast';
  ctx.fillStyle = broadcast ? backdrop : sheet;
  ctx.fillRect(0, 0, 1200, bottom);
  const edge = editorial ? bottom - 4 : 0;
  const segments = [colors.yamal, colors.messi, colors.ronaldo];
  segments.forEach((color, index) => {
    ctx.fillStyle = color;
    ctx.fillRect(index * 400, edge, 400, 4);
  });
  const y = bottom / 2 + (editorial ? -1 : 3);
  const size = bottom - 16;
  if (logo) {
    const scale = size / Math.max(logo.naturalWidth, logo.naturalHeight);
    const w = scale * logo.naturalWidth, h = scale * logo.naturalHeight;
    ctx.drawImage(logo, 60 + (size - w) / 2, y - h / 2, w, h);
  }
  const x = logo ? 74 + size : 60;
  const font = getComputedStyle(document.body).getPropertyValue('--font-geist-sans').trim() || 'sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.font = editorial ? 'bold italic ' + (square ? 34 : 27) + 'px Georgia, serif' : '800 ' + (square ? 31 : 24) + 'px ' + font;
  ctx.fillText(editorial ? title : title.toUpperCase(), x, y, 780 - x);
  ctx.textAlign = 'right';
  ctx.font = '700 ' + (square ? 28 : 23) + 'px ' + font;
  ctx.fillText(handle ? '@' + handle : logo ? '' : 'Yamalverse', 1140, y, 344);
  if (broadcast) {
    ctx.fillStyle = colors.yamal;
    ctx.fillRect(28, y - 14, 8, 28);
  }
  if (skin.preview) {
    ctx.fillStyle = 'rgba(7,14,34,.78)';
    ctx.fillRect(410, height / 2 - 30, 380, 60);
    ctx.font = '800 24px ' + font;
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    ctx.fillText('CREATOR PRO  /  PREVIEW', 600, height / 2);
  }
}
