import { getTeamInitials } from '../components/teamCrests';
import { cardDecimal, type OpponentCard } from '../lib/bigGameCard';
import { statsText } from '../lib/bigGamesText';
import { highlightLabels } from '../lib/matchCard';
import type { SiteLanguage } from '../lib/siteLanguages';

type Art = Record<'logo' | 'crest' | 'team' | 'photo', HTMLImageElement | null>;

const white = '#fafcff';
const muted = '#bfcee8';
const line = '#354969';

export function drawOpponentPoster(ctx: CanvasRenderingContext2D, card: OpponentCard,
  art: Art, locale: SiteLanguage, through?: string) {
  const t = statsText[locale];
  const singular = highlightLabels[locale];
  const { height, width } = ctx.canvas;
  const story = height === 1920;
  const square = height === 1080;
  const top = story ? 205 : square ? 74 : 92;
  const edge = story ? 940 : square ? 560 : 694;
  const bottom = height - (story ? 246 : square ? 69 : 88);
  const family = getComputedStyle(document.body).getPropertyValue('--font-geist-sans') || 'sans-serif';
  ctx.textBaseline = 'middle';
  function text(value: string, x: number, y: number, size: number, maxWidth: number,
    weight = 600, color = white, align: CanvasTextAlign = 'left') {
    ctx.font = `${weight} ${size}px ${family}`;
    const measured = ctx.measureText(value).width;
    if (measured > maxWidth) ctx.font = `${weight} ${Math.floor(size * maxWidth / measured)}px ${family}`;
    ctx.textAlign = align;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }
  function badge(image: HTMLImageElement, x: number, y: number, size: number) {
    const scale = size / Math.max(image.naturalWidth, image.naturalHeight);
    const w = image.naturalWidth * scale;
    const h = image.naturalHeight * scale;
    ctx.drawImage(image, x - w / 2, y - h / 2, w, h);
  }

  const background = ctx.createLinearGradient(0, 0, width, edge);
  background.addColorStop(0, '#101e40');
  background.addColorStop(.45, '#142f68');
  background.addColorStop(1, '#3551a1');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, edge);
  ctx.save();
  ctx.translate(810, edge * .7);
  ctx.rotate(.34);
  ctx.strokeStyle = 'rgba(185,212,255,0.16)';
  ctx.lineWidth = 3;
  ctx.strokeRect(-282, -600, 564, 1200);
  ctx.beginPath();
  ctx.arc(0, 0, 214, 0, Math.PI * 2);
  ctx.moveTo(-282, 0);
  ctx.lineTo(282, 0);
  ctx.stroke();
  ctx.restore();

  const hero = edge - top;
  const national = card.team === 'Spain';
  if (art.photo) {
    // For Spain use a close-up, keeping the club shirt outside the frame.
    const size = national ? hero * 2.55 : Math.min(1150, hero * 1.67);
    const y = national ? edge - size * .355 : top - 4;
    ctx.drawImage(art.photo, (national ? 830 : 802) - size * .49, y, size, size);
    const fade = ctx.createLinearGradient(0, edge - hero * .26, 0, edge);
    fade.addColorStop(0, 'rgba(8,19,41,0)');
    fade.addColorStop(1, 'rgba(8,19,41,.9)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, edge - hero * .26, width, hero * .26);
    const shade = ctx.createLinearGradient(390, 0, 730, 0);
    shade.addColorStop(0, '#101f41');
    shade.addColorStop(1, 'rgba(16,31,65,0)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 730, edge);
  }

  if (art.logo) badge(art.logo, 86, top, 76);
  text('Yamalverse', art.logo ? 130 : 62, top, 40, 285, 750);
  if (art.team) badge(art.team, 985, top, 60);
  text(card.context, art.team ? 934 : 1016, top, 30, 300, 600, white, 'right');

  const titleSize = square ? 116 : 132;
  const middle = top + hero * .4;
  ctx.letterSpacing = '-5px';
  text('Lamine', 58, middle - titleSize * .45, titleSize, 522, 800);
  text('Yamal', 58, middle + titleSize * .46, titleSize, 522, 800);
  ctx.letterSpacing = '0px';
  const vsY = top + hero * .80;
  const crestSize = square ? 105 : 126;
  const crestX = 62 + crestSize / 2;
  if (art.crest) badge(art.crest, crestX, vsY, crestSize);
  else {
    ctx.fillStyle = '#284480';
    ctx.beginPath();
    ctx.arc(crestX, vsY, crestSize / 2, 0, Math.PI * 2);
    ctx.fill();
    text(getTeamInitials(card.name), crestX, vsY, 42, crestSize * .8, 700, white, 'center');
  }
  const labelX = 86 + crestSize;
  const labelWidth = (art.photo ? square ? 605 : 550 : 1015) - labelX;
  ctx.font = `700 42px ${family}`;
  const words = card.opponent.split(' ');
  if (words.length > 2 && ctx.measureText(card.opponent).width > labelWidth) {
    // Keep “vs” with at least one word and give both lines the same type size.
    const lines = words.slice(2).map((_, i) => [words.slice(0, i + 2).join(' '), words.slice(i + 2).join(' ')]);
    const widest = (pair: string[]) => Math.max(...pair.map(value => ctx.measureText(value).width));
    const best = lines.reduce((a, b) => widest(a) <= widest(b) ? a : b);
    const size = Math.min(50, Math.floor(42 * labelWidth / widest(best)));
    best.forEach((value, i) => text(value, labelX, vsY + (i - .5) * size * 1.08, size, labelWidth, 700));
  } else {
    text(card.opponent, labelX, vsY, 54, labelWidth, 700);
  }

  ctx.fillStyle = '#081329';
  ctx.fillRect(0, edge, width, height - edge);
  const space = bottom - edge;
  const hasDetails = card.minutes != null || card.per90 != null || card.average != null;
  ctx.fillStyle = line;
  if (hasDetails) ctx.fillRect(65, edge + space * .48, 950, 2);
  ctx.fillRect(65, edge + space * .86, 950, 2);

  function row(metrics: [string, string, string][], primary: boolean) {
    const step = 960 / metrics.length;
    metrics.forEach(([value, label, color], index) => {
      const x = 60 + step * (index + .5);
      const y = edge + space * (primary ? hasDetails ? .195 : .37 : .62);
      text(value, x, y, primary ? square ? 104 : 127 : square ? 54 : 66,
        step - 28, 800, color, 'center');
      text(label, x, edge + space * (primary ? hasDetails ? .36 : .57 : .75),
        primary ? 36 : 31, step - 26, 500, muted, 'center');
    });
  }
  row([
    [String(card.appearances), card.appearances === 1 ? t.single[0].toUpperCase() + t.single.slice(1) : t.matches, white],
    [String(card.goals ?? '–'), card.goals === 1 ? singular.goal : t.goals, '#78baff'],
    [String(card.assists ?? '–'), card.assists === 1 ? singular.assist : t.assists, '#ff819e'],
  ], true);
  const detail: [string, string, string][] = [];
  if (card.minutes != null) detail.push([String(card.minutes), card.minutes === 1 ? singular.minute : t.minutes, white]);
  if (card.per90 != null) detail.push([cardDecimal(card.per90, locale) ?? '–', t.per90, white]);
  if (card.average != null) {
    const rating = card.rated < card.appearances ? `${t.rating} (${card.rated}/${card.appearances})` : t.rating;
    detail.push([cardDecimal(card.average, locale) ?? '–', rating, white]);
  }
  if (detail.length) row(detail, false);
  text([card.scope, through].filter(Boolean).join(' · '), 65, bottom, 29, 663, 500, muted);
  text('yamalverse.com', 1015, bottom, 31, 264, 750, white, 'right');
}
