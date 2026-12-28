import { deliveries, finishes, type Anatomy, type Delivery, type Finish } from '../lib/assistAnatomy.ts';

export const flowColors = {
  cross: '#5eead4', through: '#8abaff', cutback: '#fdd678', other: '#efabcb', unknown: '#99a6bf',
};

function bands<Key extends string>(keys: readonly Key[], count: (key: Key) => number, unit: number) {
  const rows = keys.map(key => ({ key, count: count(key) })).filter(row => row.count > 0);
  const spacing = 240 / rows.length;
  let y = 0;
  return rows.map(row => {
    const height = unit * row.count, top = y + spacing / 2;
    y += spacing + height;
    return { ...row, height, top, center: top + height / 2 };
  });
}

// Ribbon widths use a common scale on both sides. Reserve vertical space
// separately for the labels so even a single assist is selectable.
export function assistFlow({ events }: Anatomy, { pass, finish }: { pass?: Delivery; finish?: Finish }) {
  const unit = 160 / Math.max(1, events.length);
  const left = bands(deliveries, k => events.filter(e => e.pass === k).length, unit);
  const right = bands(finishes, k => events.filter(e => e.finish === k).length, unit);
  const ends = right.map(row => row.top);
  const round = (n: number) => Math.round(100 * n) / 100;
  const ribbons = left.flatMap(from => {
    let start = from.top;
    return right.flatMap((to, index) => {
      const count = events.filter(e => e.pass === from.key && e.finish === to.key).length;
      if (!count) return [];
      const a = round(start), b = round(ends[index]);
      start += count * unit;
      ends[index] += count * unit;
      const c = round(start), d = round(ends[index]);
      const active = (!pass || pass === from.key) && (!finish || finish === to.key);
      return [{ from: from.key, to: to.key, count, active,
        path: 'M0 ' + a + ' C184 ' + a + ' 216 ' + b + ' 400 ' + b + ' V' + d +
          ' C216 ' + d + ' 184 ' + c + ' 0 ' + c + ' Z' }];
    });
  });
  return { left, right, ribbons };
}
