import type { SiteLanguage } from '../lib/siteLanguages';
import { statsText } from '../lib/bigGamesText';
import { cardFormats, cardDecimal, cardKinds, CARD_HEIGHTS, type BigGameCard, type CardFormat } from '../lib/bigGameCard';
import { getTeamCrest } from '../components/teamCrests';
import { drawOpponentPoster } from './drawOpponentPoster';

const BLUE = '#76aaff';
const PINK = '#ff6688';
const WHITE = '#f6f8ff';
const MUTED = '#c1cde1';
const TOP = -Math.PI / 2;
const TURN = Math.PI * 2;

async function loadImage(src: string | null) {
  if (!src) return null;
  const image = new Image();
  image.src = src;
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

function pitch(ctx: CanvasRenderingContext2D, y: number) {
  ctx.save();
  ctx.translate(1050, y);
  ctx.rotate(-Math.PI / 7.5);
  ctx.strokeStyle = 'rgba(164, 189, 255, 0.13)';
  ctx.lineWidth = 4;
  ctx.strokeRect(-345, -253, 690, 506);
  ctx.strokeRect(-345, -150, 134, 300);
  ctx.strokeRect(-345, -69, 51, 138);
  ctx.beginPath();
  ctx.moveTo(0, -253);
  ctx.lineTo(0, 253);
  ctx.moveTo(74, 0);
  ctx.arc(0, 0, 74, 0, TURN);
  ctx.moveTo(-211, -58);
  ctx.quadraticCurveTo(-151, 0, -211, 58);
  ctx.stroke();
  ctx.restore();
}

function ring(ctx: CanvasRenderingContext2D, card: BigGameCard, x: number, y: number, radius: number) {
  function arc(start: number, end: number, color: string) {
    ctx.beginPath();
    ctx.arc(x, y, radius, TOP + start, TOP + end);
    ctx.strokeStyle = color;
    ctx.lineWidth = radius * 0.186;
    ctx.stroke();
  }

  if (!card.contributions || card.goals === null || card.assists === null) {
    arc(0, TURN, '#394862');
  } else if (!card.goals || !card.assists) {
    arc(0, TURN, card.goals ? BLUE : PINK);
  } else {
    const split = TURN * card.goals / card.contributions;
    const gap = Math.min(0.02, split / 4, (TURN - split) / 4);
    arc(gap, split - gap, BLUE);
    arc(split + gap, TURN - gap, PINK);
  }
}

export async function renderBigGameCard(card: BigGameCard, format: CardFormat, through?: string, locale: SiteLanguage = 'en'): Promise<File> {
  const stats = statsText[locale];
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = CARD_HEIGHTS[format];
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const opponent = card.kind === 'Head-to-head' || card.kind === 'El Clásico';
  const [logo, crest, team, photo] = await Promise.all([
    loadImage('/yamal-logo.png'), loadImage(card.crest),
    loadImage(opponent ? getTeamCrest(card.team) : null),
    loadImage(opponent ? '/race/yamal-2026.png' : null),
    document.fonts.ready,
  ]);
  if (opponent) {
    drawOpponentPoster(ctx, card, { logo, crest, team, photo }, locale, through);
    const name = [card.name, card.scope].join('-').normalize('NFD').replace(/\p{M}/gu, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return pngFile(canvas, `yamalverse-vs-${name}-${locale}-${format.toLowerCase()}.png`);
  }
  const story = format === 'Story';
  const portrait = format === 'Portrait';
  const top = story ? 202 : portrait ? 110 : 84;
  const bottom = canvas.height - (story ? 235 : portrait ? 98 : 72);
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, '#17284a');
  gradient.addColorStop(0.53, '#101725');
  gradient.addColorStop(1, '#0c1527');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  pitch(ctx, top + 92);
  ctx.textBaseline = 'middle';

  const family = getComputedStyle(document.body).fontFamily;
  const text = (label: string, x: number, y: number, width: number, size: number,
    color = WHITE, align: CanvasTextAlign = 'left', weight = 600) => {
    ctx.font = `${weight} ${size}px ${family}`;
    ctx.textAlign = align;
    ctx.fillStyle = color;
    ctx.fillText(label, x, y, width);
  };

  const rule = (x: number, y: number, end = 1015) => {
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.fillRect(x, y, end - x, 2);
  };

  if (logo) ctx.drawImage(logo, 48, top - 41, 82, 82);
  text('Yamalverse', logo ? 134 : 65, top, 260, 40, WHITE, 'left', 700);
  text(card.context.toUpperCase(), 1015, top, 510, 30, MUTED, 'right');

  const titleY = top + (story ? 162 : portrait ? 185 : 151);
  text('Lamine Yamal', 65, titleY, 950, story ? 126 : 105, WHITE, 'left', 700);
  const subtitleY = titleY + (story ? 104 : 94);
  const count = card.appearances;
  const kind = cardKinds[locale][card.kind];
  const appearances = count === 1 ? (locale === 'en' ? 'appearance' : stats.single) : stats.appearances.toLowerCase();
  const subtitle = [kind, `${count} ${appearances}`, through].filter(Boolean).join('  /  ');
  text(subtitle, 65, subtitleY, 950, 40, MUTED, 'left', 500);
  if (card.opponent) {
    const y = subtitleY + 60;
    if (crest) {
      const scale = 46 / Math.max(crest.naturalWidth, crest.naturalHeight);
      const w = crest.naturalWidth * scale;
      const h = crest.naturalHeight * scale;
      ctx.drawImage(crest, 88 - w / 2, y - h / 2, w, h);
    }
    text(card.opponent, crest ? 126 : 65, y, 889, 37);
  }

  const centerX = story ? 540 : 302;
  const centerY = story ? 858 : portrait ? 800 : 663;
  const radius = story ? 249 : 217;
  ring(ctx, card, centerX, centerY, radius);
  text(String(card.contributions ?? '–'), centerX, centerY - 21, radius * 1.55, radius * 0.74, WHITE, 'center', 700);
  text(stats.ga, centerX, centerY + radius * 0.36, 200, story ? 46 : 38, MUTED, 'center');

  const rating = locale === 'en' ? 'Avg rating' : stats.rating;
  const rows = [
    [stats.goals, card.goals, BLUE],
    [stats.assists, card.assists, PINK],
    [stats.ga + ' / 90', cardDecimal(card.per90, locale), WHITE],
    [card.rated && card.rated < count ? `${rating} (${card.rated}/${count})` : rating,
      cardDecimal(card.average, locale), WHITE],
  ] as const;
  const rowHeight = story ? 104 : portrait ? 132 : 118;
  const left = story ? 110 : 606;
  const right = story ? 970 : 1015;
  rows.forEach(([label, value, color], index) => {
    const y = (story ? 1210 : centerY - rowHeight * 1.5) + index * rowHeight;
    text(label, left, y, right - left - 147, story ? 45 : 38, '#ccd4e4', 'left', 500);
    text(String(value ?? '–'), right, y, 138, story ? 65 : 58, color, 'right', 700);
    if (index < rows.length - 1) rule(left, y + rowHeight / 2, right);
  });

  rule(65, bottom - 56);
  text(card.criteria, 65, bottom, 664, 32, MUTED, 'left', 500);
  text('yamalverse.com', 1015, bottom, 270, 32, WHITE, 'right', 700);

  const suffix = cardFormats[locale][format];
  return pngFile(canvas, `yamalverse-${kind.toLowerCase().replaceAll(' ', '-')}-${suffix.toLowerCase()}.png`);
}

async function pngFile(canvas: HTMLCanvasElement, name: string) {
  const png = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('PNG encoding failed')), 'image/png');
  });
  return new File([png], name, { type: 'image/png' });
}
