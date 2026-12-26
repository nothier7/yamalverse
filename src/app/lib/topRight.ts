export const pairs = {
  dribbles: ['dribbles', 'created'],
  shots: ['shots', 'created'],
  goals: ['goals', 'assists'],
  progression: ['carries', 'passes'],
} as const;

export const labels = {
  dribbles: 'Successful dribbles',
  created: 'Chances created',
  goals: 'Goals',
  assists: 'Assists',
  shots: 'Shots',
  passes: 'Progressive passes',
  carries: 'Progressive carries',
};
export const yamalId = 'p_2e0FPo';
export const seasons = {'2026':'2026/27','2025':'2025/26'} as const;
export type Season = keyof typeof seasons;
export const floors = [270, 450, 900, 1200] as const;
export const competitions = ['Top 5 leagues','La Liga'] as const;
export type Player = Record<keyof typeof labels, number> & {
  id: string; name: string; team: string; league: string; seconds: number; attacking: boolean;
};

export type Snapshot = {
  season: Season; cutoff: string; matches: number; players: Player[]; exclusions: number;
};

export type View = {
  season: Season;
  league: typeof competitions[number];
  chart: 'scatter'|'radar';
  pair: keyof typeof pairs;
  minutes: typeof floors[number];
  attackers: boolean;
  totals: boolean;
  pin: string | null;
};

export function readView(params: URLSearchParams): View {
  const pair = params.get('pair');
  const id = params.get('pin');
  return {
    chart: params.get('chart') === 'radar' ? 'radar' : 'scatter',
    season: params.get('season') === '2025' ? '2025' : '2026',
    league: competitions.find(l => l === params.get('league')) ?? competitions[0],
    pair: pair === 'shots' || pair === 'goals' || pair === 'progression' ? pair : 'dribbles',
    minutes: floors.find(n => String(n) === params.get('minutes')) ?? 450,
    attackers: params.get('group') === 'attackers',
    totals: params.get('mode') === 'totals',
    pin: id && /^p_[\w-]{1,48}$/.test(id) && id !== yamalId ? id : null,
  };
}

export function viewQuery(view: View) {
  const params = new URLSearchParams({season:view.season, chart:view.chart, pair:view.pair,
    league:view.league, minutes:String(view.minutes), group:view.attackers ? 'attackers' : 'outfield',
    mode:view.totals ? 'totals' : 'per90'});
  if (view.pin) params.set('pin', view.pin);
  return params;
}

export function inGroup(p: Player, view: View) {
  return p.seconds >= view.minutes * 60 && (!view.attackers || p.attacking) &&
    (view.league === competitions[0] || p.league === view.league);
}

type Metric = keyof typeof labels;
export const radarAxes = ['goals','assists','created','passes','carries','dribbles'] as const;

function score(player: Player, key: Metric, totals: boolean) {
  return totals ? player[key] : player[key] * 5400 / player.seconds;
}

export function radarProfile(group: Player[], player: Player, totals: boolean, metrics = labels) {
  return radarAxes.map(metric => {
    const value = score(player,metric,totals);
    const below = group.filter(p => score(p,metric,totals) < value).length;
    const percentile = group.length < 2 ? 0 : below === group.length - 1
      ? 100 : Math.min(99.9, Math.round(1000 * below / (group.length - 1)) / 10);
    return {metric, label: metrics[metric], percentile, value};
  });
}

function axis(label: string, values: number[], cutoff: number, totals: boolean) {
  const sorted = values.sort((a, b) => b - a);
  const mid = Math.floor(sorted.length / 2);
  const ranks = new Map<number, number>();
  sorted.forEach((v, i) => { if (!ranks.has(v)) ranks.set(v, i + 1); });
  return {
    label,
    title: label + (totals ? '' : ' / 90'),
    median: sorted.length ? (sorted[mid] + sorted[sorted.length - 1 - mid]) / 2 : 0,
    max: sorted[0] ?? 0,
    threshold: sorted[cutoff - 1] ?? 0,
    rank: (v: number) => ranks.get(v)!,
  };
}

export function comparePlayers(players: Player[], focusId: string, view: View, display = { metrics: labels, locale: 'en' }) {
  const [horizontal, vertical] = pairs[view.pair];
  const eligible = players.filter(p => inGroup(p, view));
  const values = eligible.map(p => ({...p, x:score(p,horizontal,view.totals), y:score(p,vertical,view.totals)}));
  const cutoff = Math.ceil(values.length / 10);
  const x = axis(display.metrics[horizontal], values.map(p => p.x), cutoff, view.totals);
  const y = axis(display.metrics[vertical], values.map(p => p.y), cutoff, view.totals);
  const showZone = values.length >= 50 && x.threshold > 0 && y.threshold > 0;
  const rows = values.map(p => ({
    ...p, rankX: x.rank(p.x), rankY: y.rank(p.y),
    inside: showZone && p.x >= x.threshold && p.y >= y.threshold,
  })).sort((a,b) => Math.max(a.rankX, a.rankY) - Math.max(b.rankX, b.rankY) ||
    a.rankX + a.rankY - b.rankX - b.rankY || a.name.localeCompare(b.name, 'en'));
  const focus = rows.find(p => p.id === focusId);
  const decimal = new Intl.NumberFormat(display.locale, { useGrouping: false, maximumFractionDigits: 2 });
  const per90 = new Intl.NumberFormat(display.locale, { useGrouping: false, minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return {
    rows, focus, x, y, cutoff, showZone,
    inBox: rows.filter(p => p.inside),
    ahead: focus ? rows.filter(p => p.x > focus.x && p.y > focus.y) : [],
    tick: decimal.format,
    fmt: view.totals ? decimal.format : per90.format,
  };
}

export type Comparison = ReturnType<typeof comparePlayers>;
export type Point = Comparison['rows'][number];
