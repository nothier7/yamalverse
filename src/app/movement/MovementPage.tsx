import { versionedChart } from '../lib/chartCache';
import Link from 'next/link';
import TeamCrest from '../components/TeamCrest';
import { shareUrl } from '../lib/engagement';
import { teamName } from '../lib/footballNames';
import { cupGames, movementHref, movementImage, movementQuery, type Movement } from '../lib/movement';
import { languageTag, localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { gameDate, gameHref } from '../localizedGames/matchText';
import PlayActions from '../playmaking/PlayActions';
import { selection, type MovementProps } from './data';
import labels, { context } from './labels';
import Direction from './Direction';

type Panel = { data: Movement; locale: SiteLanguage };
const link = 'font-medium text-sky-200 hover:underline';
const separator = 'border-t border-white/10 pt-5';
const ceiling = Math.max(...cupGames.map(g => g.offers.total));

function Timeline({ data, locale }: Panel) {
  const t = labels[locale];
  return <nav aria-label={t.matches} className="min-w-0">
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-200">
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[2px] bg-[#647aa5]" />{t.offers}</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[2px] bg-sky-300" />{t.found}</span>
      </div>
      <Link href={movementHref(locale)} scroll={false} prefetch={false} aria-current={!data.game}
        className="inline-flex min-h-10 items-center rounded-md px-2 text-sky-200 hover:bg-white/5 aria-current:bg-sky-300/10 aria-current:text-white">
        {t.all}
      </Link>
    </div>
    <div className="mt-2 grid grid-cols-8">
      {cupGames.map(({ id, date, opponent, offers, code }) => {
        const name = teamName(opponent, locale);
        const description = [name, gameDate(date, locale), t.offers + ': ' + offers.total, t.found + ': ' + offers.received].join(' · ');
        return <Link key={id} prefetch={false} scroll={false} href={movementHref(locale, id)}
          title={description} aria-label={description} aria-current={data.game?.id === id}
          className="group min-w-0 rounded-md border-b-2 border-transparent pb-2 text-center text-xs text-slate-200 transition-colors hover:bg-white/5 aria-current:border-amber-200 aria-current:bg-white/10 motion-reduce:transition-none">
          <div className="relative my-2 flex h-32 items-end justify-center border-b border-white/20 pt-5 sm:h-40">
            <div className="absolute inset-x-0 bottom-[calc(50%-10px)] border-b border-dashed border-white/15" />
            <div className="relative w-2/3 max-w-10 rounded-t bg-[#647aa5]" style={{ height: offers.total / ceiling * 100 + '%' }}>
              <span className="absolute inset-x-0 bottom-full mb-1 text-center font-semibold group-aria-current:text-amber-200">{offers.total}</span>
              <span className="absolute inset-x-0 bottom-0 flex items-start justify-center bg-sky-300 pt-px text-[11px] font-bold text-slate-950 sm:text-xs"
                style={{ height: offers.received / offers.total * 100 + '%' }}>
                {offers.received}
              </span>
            </div>
          </div>
          <TeamCrest team={opponent} size={24} className="mx-auto" />
          <span className="mt-1 block text-[11px] font-semibold sm:text-xs">{code}</span>
        </Link>;
      })}
    </div>
  </nav>;
}

function Offers({ data, locale }: Panel) {
  const t = labels[locale];
  const share = Math.round(data.received * 100 / data.total);
  const top = Math.max(...data.moves.map(m => m.count));
  const game = data.game;
  return <section aria-label={t.offers} className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1533] px-3 py-4 sm:p-6">
    <div className="grid gap-4 lg:grid-cols-[31%_1fr] lg:gap-8">
      <div aria-live="polite" className="flex flex-col justify-center">
        <h2 className="font-semibold text-amber-200">{context(data, locale)}</h2>
        <div className="my-2 flex items-baseline gap-3 font-semibold tracking-tighter">
          <span className="text-5xl text-sky-200 sm:text-6xl">{data.received}<span className="ml-1 text-3xl text-slate-300">/{data.total}</span></span>
          <span className="text-xl">{share}%</span>
        </div>
        <p className="text-sm leading-relaxed text-slate-100">{t.summary(data)}</p>
        {game && <Link href={gameHref(game.id, locale)} className={link + ' mt-2 text-sm'}>{gameDate(game.date, locale, true)} · {game.score.replace('-', '–')} ↗</Link>}
      </div>
      <Timeline data={data} locale={locale} />
    </div>
    <div className={separator + ' mt-5'}>
      <h3 className="font-semibold">{t.moves}</h3>
      <dl className="mt-3 grid gap-x-10 gap-y-3 md:grid-cols-2 md:grid-flow-col md:grid-rows-3">
        {data.moves.map(({ key, count }) => <div key={key} className="grid grid-cols-[42%_1fr] items-center gap-2 text-sm">
          <dt className="text-slate-200">{t[key]}</dt>
          <dd className="flex items-center justify-end gap-3 font-semibold">
            <div className="h-2 grow overflow-hidden rounded-sm bg-white/10">
              <div className="h-full rounded-sm bg-sky-300 transition-[width] duration-300 motion-reduce:transition-none"
                style={{ width: count / data.total * 100 + '%' }} />
            </div>
            <span className={'w-7 text-right' + (count === top ? ' text-sky-200' : '')}>{count}</span>
          </dd>
        </div>)}
      </dl>
      <p className="mt-4 text-sm leading-relaxed text-slate-300">{t.note}</p>
    </div>
  </section>;
}

function LineBreaks({ data, locale }: Panel) {
  const t = labels[locale];
  return <section className="mt-7">
    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
      <h2 className="text-xl font-semibold sm:text-2xl">{t.breaks}</h2>
      <span className="text-xl font-semibold text-amber-200">{data.completed} / {data.attempted}</span>
    </div>
    <p className="mt-1 text-sm leading-relaxed text-slate-200">{t.detail(data)} {t.definition}</p>
    <div className={separator + ' mt-4 grid gap-6 md:grid-cols-2 md:gap-10'}>
      <div>
        <h3 className="font-semibold">{t.paths}</h3>
        <dl className="mt-3 grid grid-cols-3 gap-2">
          {data.directions.map(({ key, count }) => <div key={key} className="text-center">
            <dt className="text-xs text-slate-200 sm:text-sm"><Direction route={key} />{t[key]}</dt>
            <dd className="mt-1 text-xl font-semibold text-amber-200">{count}</dd>
          </div>)}
        </dl>
      </div>
      <div>
        <h3 className="font-semibold">{t.types}</h3>
        <dl className="mt-3 space-y-3">
          {data.deliveries.map(({ key, count }) => <div key={key}>
            <dt className="float-left text-sm text-slate-200">{t[key]}</dt>
            <dd className="text-right text-sm font-semibold">{count}
              <div className="mt-1 h-2 overflow-hidden rounded-sm bg-white/10">
                <div className="h-full rounded-sm bg-amber-200 transition-[width] duration-300 motion-reduce:transition-none"
                  style={{ width: count / data.attempted * 100 + '%' }} />
              </div>
            </dd>
          </div>)}
        </dl>
      </div>
    </div>
  </section>;
}

function Sources({ data, locale }: Panel) {
  const t = labels[locale];
  const worldCup = localizedPath('/world-cup', locale);
  const speed = localizedPath('/speed', locale);
  const games = data.game ? [data.game] : cupGames;
  return <section className="mt-8">
    <h2 className="text-lg font-semibold">{t.sources}</h2>
    <table className="mt-2 w-full table-fixed text-right text-xs [overflow-wrap:anywhere] sm:text-sm">
      <thead className="text-slate-300"><tr>
        <th scope="col" className="w-2/5 py-2 text-left font-medium">{t.match}</th>
        <th scope="col" className="font-medium">{t.found} / {t.offers}</th>
        <th scope="col" className="pl-1 font-medium">{t.breaks}</th>
      </tr></thead>
      <tbody>{games.map(g => <tr key={g.id} className="border-t border-white/10">
        <th scope="row" className="text-left font-medium">
          <Link prefetch={false} href={gameHref(g.id, locale)} className="flex min-h-12 items-center gap-2 hover:underline">
            <TeamCrest team={g.opponent} size={20} />{teamName(g.opponent, locale)}
          </Link>
        </th>
        <td><a href={g.offersPdf} className={link + ' inline-block py-3'}>{g.offers.received}/{g.offers.total} ↗</a></td>
        <td><a href={g.breaksPdf} className={link + ' inline-block py-3'}>{g.breaks.completed}/{g.breaks.attempted} ↗</a></td>
      </tr>)}</tbody>
    </table>
    <nav className={separator + ' flex flex-wrap gap-x-5 gap-y-2 text-sm'}>
      {worldCup && <Link href={worldCup + (data.game ? '?fixture=' + data.game.id : '') + '#world-cup-2026'} className={link}>{t.cup} →</Link>}
      {speed && <Link href={speed + '?source=fifa'} className={link}>{t.speed} →</Link>}
    </nav>
  </section>;
}

export default async function MovementPage({ locale, searchParams }: MovementProps & { locale: SiteLanguage }) {
  const data = await selection(searchParams);
  const id = data.game?.id;
  const url = shareUrl(movementHref(locale), movementQuery(id));
  const t = labels[locale];
  return <main lang={languageTag[locale]} className="mx-auto max-w-5xl px-4 pb-16 pt-6 tabular-nums text-white sm:px-6 sm:pt-8">
    <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="mb-1 text-sm font-medium text-sky-200">Lamine Yamal · {t.cup}</p>
        <h1 className="text-balance text-2xl font-semibold tracking-tight sm:text-4xl">{t.page}</h1>
      </div>
      <PlayActions key={url} locale={locale} url={url} image={versionedChart(movementImage(locale, id, true), cupGames)}
        filename={'lamine-yamal-movement-' + (id ?? '2026') + '.png'} />
    </header>
    <Offers data={data} locale={locale} />
    <LineBreaks data={data} locale={locale} />
    <Sources data={data} locale={locale} />
  </main>;
}
