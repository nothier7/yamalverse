import type { PressureOpponent } from './pressure';

export function pressurePlot(points: readonly PressureOpponent[]) {
  const maxX = Math.max(4, ...points.map(p => Math.ceil(p.x / 4) * 4));
  const maxY = Math.max(4, ...points.map(p => Math.ceil(p.y / 4) * 4));
  return {
    maxX, maxY,
    dots: points.map(p => ({ slug: p.slug, name: p.name, left: p.x / maxX, top: 1 - p.y / maxY })),
  };
}

type Plot = ReturnType<typeof pressurePlot>;
type Box = { x: number; y: number; w: number; h: number };
const intersects = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// Work in the minimum available plot size, then position proportionally on wider screens.
export function plotLabels({ dots }: Plot, selected: string, width: number, height: number, size: number, limit: number) {
  const targets = dots.map(dot => ({ ...dot, x: dot.left * width, y: dot.top * height }));
  const blocked: Box[] = targets.map(({ x, y }) => ({ x: x - 10, y: y - 10, w: 20, h: 20 }));
  const labels = [];
  const first = targets.find(p => p.slug === selected);
  const order = first ? [first, ...targets.filter(p => p !== first)] : targets;
  for (const dot of order) {
    const w = (dot.name.length * .69 + .5) * size, h = size * 1.48;
    const offsets = [[11, -h / 2], [-w - 11, -h / 2], [-w / 2, -11 - h], [-w / 2, 11]];
    const box = offsets.map(([dx, dy]) => ({ x: dot.x + dx, y: dot.y + dy, w, h }))
      .find(b => b.x >= 0 && b.y >= 0 && b.x + w <= width && b.y + h <= height && !blocked.some(other => intersects(b, other)));
    if (!box) continue;
    blocked.push(box);
    labels.push({ ...dot, left: (box.x + w / 2) / width, top: (box.y + h / 2) / height });
    if (labels.length === limit) break;
  }
  return labels;
}
