import reports from '../../../scripts/backfills/fifa-progression.json' with { type: 'json' };
import { worldCupMoments } from '../competitions/worldCupMoments.ts';
import { isSiteLanguage, localizedPath, type SiteLanguage } from './siteLanguages.ts';

export const movements = ['in_behind', 'in_between', 'in_front', 'out_to_in', 'in_to_out', 'no_movement'] as const;
export const routes = ['through', 'around', 'over'] as const;
export const methods = ['pass', 'cross', 'ball_progression'] as const;

export const cupGames = worldCupMoments.map(({ id, date, opponent, fifa, score }) => {
  const record = reports.find(r => r.id === id && r.document === fifa.document);
  if (!record) throw Error('Missing FIFA movement report for ' + id);
  const { offers, line_breaks: breaks, source } = record;
  const code = fifa.document.split('-').find(part => part.length === 3 && part !== 'ESP' && /^[A-Z]+$/.test(part));
  if (!code) throw Error('Missing FIFA team code for ' + id);
  return { id, date, opponent, score, code, offers, breaks,
    offersPdf: source + '#page=' + offers.page, breaksPdf: source + '#page=' + breaks.page };
});

type Game = (typeof cupGames)[number];

function summarize(games: Game[]) {
  const sum = (get: (game: Game) => number) => games.reduce((n, game) => n + get(game), 0);
  return {
    total: sum(g => g.offers.total),
    received: sum(g => g.offers.received),
    attempted: sum(g => g.breaks.attempted),
    completed: sum(g => g.breaks.completed),
    moves: movements.map(key => ({ key, count: sum(g => g.offers.movement[key]) })),
    directions: routes.map(key => ({ key, count: sum(g => g.breaks.direction[key]) })),
    deliveries: methods.map(key => ({ key, count: sum(g => g.breaks.distribution[key]) })),
  };
}

const tournament = summarize(cupGames);

export function movementReport(fixture?: string | string[]) {
  if (fixture === undefined) return { game: null, ...tournament };
  const game = cupGames.find(g => String(g.id) === fixture);
  return game ? { game, ...summarize([game]) } : null;
}
export type Movement = NonNullable<ReturnType<typeof movementReport>>;

export function movementQuery(id?: number) {
  return new URLSearchParams(id === undefined ? {} : { fixture: String(id) });
}

export function movementHref(locale: SiteLanguage, id?: number) {
  const path = localizedPath('/movement', locale) ?? '/movement';
  return id === undefined ? path : path + '?' + movementQuery(id);
}

export function movementImage(locale: SiteLanguage, id?: number, square = false) {
  const params = movementQuery(id);
  params.set('locale', locale);
  if (square) params.set('format', 'square');
  return '/movement/chart?' + params;
}

export function readMovementChart(url: URL) {
  const params = url.searchParams;
  const locale = params.get('locale');
  const square = params.get('format') === 'square';
  const fixture = params.get('fixture');
  if (url.search.length > 100 || !isSiteLanguage(locale) ||
    params.size !== 1 + Number(square) + Number(fixture !== null)) return { status: 400 } as const;
  const report = movementReport(fixture ?? undefined);
  if (!report) return { status: 404 } as const;
  return { status: 200, report, locale, square } as const;
}
