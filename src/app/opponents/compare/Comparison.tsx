import Link from 'next/link';
import { ArrowLeft, ArrowLeftRight } from 'lucide-react';
import TeamCrest from '../../components/TeamCrest';
import { shareUrl } from '../../lib/engagement';
import { teamName } from '../../lib/footballNames';
import { localeAlternates, type Locale } from '../../lib/locale';
import { compareQuery, comparisonImage, comparisonPath, type Rivalry } from '../../lib/opponentCompare';
import PlayActions from '../../playmaking/PlayActions';
import Filter from '../../shooting/Filter';
import { OpponentMatchRow } from '../ui/OpponentHistory';
import { readComparison, type Props } from './data';
import { comparisonText } from './presentation';

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';

export default async function Comparison({ searchParams, locale }: Props & { locale: Locale }) {
  const report = await readComparison(searchParams);
  const es = locale === 'es';
  if (!report) return <main className="mx-auto max-w-4xl p-8 text-white">
    <h1>{es ? 'No hay suficientes rivales para comparar.' : 'Not enough opponents to compare.'}</h1>
  </main>;
  const { left, right, filters, choices, periods } = report;
  const { title, career, all, knockouts, rows, coverage, summary, names } = comparisonText(report, locale);
  const path = localeAlternates(comparisonPath, locale).canonical;
  const href = (change: Partial<Rivalry['filters']>) => path + '?' + compareQuery({ ...filters, ...change });
  const link = shareUrl(path, compareQuery(filters));
  const sides = [left, right];
  const international = filters.team === 'international';
  const options = choices.map(({ name, slug }) => ({ name: teamName(name, locale), slug }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
  const picker = (side: 'left' | 'right') => {
    const first = side === 'left';
    const other = first ? right : left;
    const rival = first ? left : right;
    return (
      <div className="flex min-w-0 flex-col items-center gap-2 sm:flex-row sm:gap-3">
        <TeamCrest team={rival.name} size={44} />
        <Filter label={es ? (first ? 'Primer rival' : 'Segundo rival') : (first ? 'First opponent' : 'Second opponent')}
          value={href({})} choices={options.filter(item => item.slug !== other.slug)
            .map(({ name, slug }) => ({ name, href: href({ [side]: slug }) }))} />
      </div>
    );
  };
  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-16 pt-5 text-white sm:px-6 sm:pt-8">
      <Link className={'inline-flex min-h-10 items-center gap-2 text-sm text-indigo-200 hover:underline ' + focus}
        href={es ? '/es/rivales' : '/opponents'}>
        <ArrowLeft aria-hidden size={16} /> {es ? 'Todos los rivales' : 'All opponents'}
      </Link>
      <h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      <div className="my-4 flex flex-wrap items-center justify-between gap-3">
        <nav className="flex gap-1 rounded-lg bg-slate-950/60 p-1" aria-label={es ? 'Equipo' : 'Team'}>
          {['Barcelona', 'Spain'].map(team => <Link key={team} prefetch={false} scroll={false}
            href={team === 'Barcelona' ? path : path + '?team=international'}
            aria-current={(team === 'Spain') === international ? 'true' : undefined}
            className={'flex min-h-10 items-center gap-2 rounded-md px-3 text-sm font-medium text-slate-300 hover:bg-white/10 aria-current:bg-slate-700 aria-current:text-white ' + focus}>
            <TeamCrest team={team} size={18} /> {teamName(team, locale)}
          </Link>)}
        </nav>
        <div className="grid w-full grid-cols-2 gap-2 sm:w-auto">
          <Filter label={international ? es ? 'Año' : 'Year' : es ? 'Temporada' : 'Season'} value={href({})}
            choices={[null, ...periods].map(period => ({ name: period ?? career, href: href({ period }) }))} />
          <Filter label={es ? 'Fase' : 'Stage'} value={href({})}
            choices={[{ name: all, href: href({ knockouts: false }) }, { name: knockouts, href: href({ knockouts: true }) }]} />
        </div>
      </div>
      <section aria-label={es ? 'Comparación de rivales' : 'Opponent comparison'} className="overflow-hidden rounded-xl border border-white/10 bg-[#0c152d]">
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-1 bg-[#121e3e] px-2 py-4 sm:gap-5 sm:px-6">
          {picker('left')}
          <Link prefetch={false} scroll={false} href={href({ left: right.slug, right: left.slug })}
            aria-label={es ? 'Intercambiar rivales' : 'Swap opponents'}
            className={'grid size-11 place-items-center rounded-full text-indigo-200 hover:bg-white/10 ' + focus}>
            <ArrowLeftRight aria-hidden size={18} />
          </Link>
          {picker('right')}
        </div>
        <div className="px-3 sm:px-6">
          <table className="w-full table-fixed text-center tabular-nums">
            <caption className="sr-only">{summary}</caption>
            <thead>
              <tr>
                <th scope="col" className="py-3 text-left text-sm font-semibold text-[#76b4ff] sm:text-lg">{names[0]}</th>
                <td className="w-26 sm:w-40" />
                <th scope="col" className="py-3 text-right text-sm font-semibold text-[#ffcf59] sm:text-lg">{names[1]}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => {
                const cell = (side: 'left' | 'right') => {
                  const first = side === 'left';
                  return (
                    <td className={'py-2.5 text-lg font-semibold sm:text-xl ' + (first ? 'text-left' : 'text-right')}>
                      {row[side].text}
                      <div aria-hidden className={'mt-1 flex h-1.5 overflow-hidden rounded-sm bg-white/10 ' + (first ? 'justify-end' : '')}>
                        <span className={'motion-safe:transition-[width] ' + (first ? 'bg-[#76b4ff]' : 'bg-[#ffcf59]')}
                          style={{ width: row[side].length * 100 + '%' }} />
                      </div>
                    </td>
                  );
                };
                return <tr key={row.label} className="border-t border-white/10">
                  {cell('left')}
                  <th scope="row" className="text-xs font-medium text-slate-200 sm:text-sm">{row.label}</th>
                  {cell('right')}
                </tr>;
              })}
            </tbody>
          </table>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 py-4">
            <p className="text-xs text-slate-300 sm:text-sm">{coverage}</p>
            <PlayActions key={link} url={link} image={comparisonImage(filters, locale)} locale={locale}
              filename={'lamine-yamal-vs-' + left.slug + '-and-' + right.slug + '.png'} />
          </div>
        </div>
      </section>
      <p className="mt-3 text-sm leading-6 text-slate-300">
        {es ? 'G+A / 90: goles y asistencias por 90 minutos. Las notas medias solo incluyen partidos con valoración.'
          : 'G+A / 90 is goals plus assists per 90 minutes. Only rated matches count toward the average.'}
      </p>
      <div className="mt-7 grid items-start gap-6 sm:grid-cols-2">
        {sides.map(({ name, slug, matches }, i) => (
          <section key={slug}>
            <h2 className="flex items-center gap-2 border-b border-white/10 pb-3 text-lg font-semibold">
              <TeamCrest team={name} size={23} /> {names[i]}
              <span className="ml-auto text-sm font-medium tabular-nums text-slate-300">{matches.length}</span>
            </h2>
            {matches.length === 0
              ? <p className="mt-3 text-sm text-slate-300">{es ? 'Sin partidos con estos filtros.' : 'No appearances with these filters.'}</p>
              : <ol className="divide-y divide-white/10">
                {matches.map(match => <OpponentMatchRow key={match.id} match={match} opponent={name} locale={locale}
                  result={match.result_outcome} stage={match.round?.trim() || undefined} />)}
              </ol>}
          </section>
        ))}
      </div>
    </main>
  );
}
