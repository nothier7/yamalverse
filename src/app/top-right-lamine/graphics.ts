// Shared by the interactive plots and their standalone PNGs.
export const chartColors = {
  sheet: '#fcfdff', title: '#101e3b', muted: '#475c78', grid: '#dce4ee', axis: '#9aacbf',
  base: '#5788bd', focus: '#124acc', peer: '#bd1d51', gold: '#ffc933', box: '#bd870b',
};

export function scaleFor(max: number, totals: boolean) {
  // Fractional labels have two decimal places; never round two ticks to the same text.
  const magnitude = Math.max(totals ? 1 : 0.01, 10 ** Math.floor(Math.log10((max || 1) / 4)));
  const steps = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map(step => Math.round(step * magnitude * 100) / 100);
  const step = steps.find(n => (!totals || Number.isInteger(n)) && n * 5 >= max) ?? 1;
  const ticks = Array.from({ length: Math.max(1, Math.ceil(max / step)) + 1 }, (_, i) => i * step);
  return { ticks, limit: Math.max(step * (ticks.length - 1), max * 1.035) };
}

export function shortName(name: string, maxLength: number) {
  if (name.length <= maxLength) return name;
  const words = name.split(' ');
  const short = words.length <= 1 ? name : words[0][0] + '. ' + words.at(-1);
  return short.length > maxLength ? short.slice(0, maxLength - 1) + '…' : short;
}
