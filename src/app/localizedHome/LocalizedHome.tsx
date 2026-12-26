import Image from 'next/image';
import Link from 'next/link';
import { LatestMatch, MatchRow } from '../components/RecentFormSection';
import TeamCrest from '../components/TeamCrest';
import { getTeamTitleCount } from '../honours/honoursData';
import type { ExtraLanguage } from '../lib/extraRoutes';
import { teamName } from '../lib/footballNames';
import { getMatchLog } from '../lib/queries/getMatchLog';
import { reportLinks } from '../lib/reportLinks';
import { languageTag, localizedPath } from '../lib/siteLanguages';
import { getTeamPeriods, summarizeTeamMatches } from '../lib/teamStats';
import { gameLabels } from '../localizedGames/labels';
import { cardText, gameDate } from '../localizedGames/matchText';
import { localizedMetadata } from '../localizedGames/metadata';
import { homeLabels } from './labels';

export function homeMetadata(lang: ExtraLanguage) {
  const { title, description } = homeLabels[lang];
  return localizedMetadata('/', lang, title, description);
}

const link = 'inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-medium text-indigo-200 transition-colors hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-indigo-300';
const heading = 'mb-3 text-xl font-semibold tracking-tight';

export default async function LocalizedHome({ lang }: { lang: ExtraLanguage }) {
  const home = homeLabels[lang];
  const reports = reportLinks(lang);
  const game = gameLabels[lang];
  const archive = localizedPath('/matches', lang);
  const defense = localizedPath('/defense', lang);
  const rows = await getMatchLog();
  const latest = rows?.at(-1);
  if (!rows || !latest || !archive || !defense) throw new Error(game.error);

  const previous = rows.slice(-5, -1).reverse();
  const seasons = getTeamPeriods(rows, 'Club');
  const rate = new Intl.NumberFormat(languageTag[lang], { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function metrics(stats: ReturnType<typeof summarizeTeamMatches>) {
    return [
      { label: game.archive, value: stats.appearances },
      { label: game.goals, value: stats.goals },
      { label: home.shortAssists, value: stats.assists },
      { label: home.contributions, value: stats.contributions },
      { label: home.contributions + '/90', value: stats.per90 === null ? null : rate.format(stats.per90) },
    ];
  }
  function metricLabel(label: string) {
    return label === home.shortAssists ? <abbr className="no-underline" title={game.assists}>{label}</abbr> : label;
  }
  const totals = metrics(summarizeTeamMatches(rows));

  return (
    <main lang={languageTag[lang]} className="mx-auto w-full max-w-5xl px-4 pt-7 pb-16 font-[family-name:var(--font-geist-sans)] text-white sm:px-6 sm:pt-11">
      <header className="grid items-center gap-4 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
        <div>
          <div className="flex items-center gap-3 sm:gap-5">
            <Image src="/yamal-logo.png" alt="" width={88} height={88} loading="eager" className="size-16 shrink-0 sm:size-22" />
            <div>
              <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">Lamine Yamal</h1>
              <p className="mt-1 text-sm text-slate-300 sm:text-base">
                {home.teams} · <time dateTime={latest.date}>{gameDate(latest.date, lang, true)}</time>
              </p>
            </div>
          </div>
          <nav aria-label={game.more} className="mt-2 flex flex-wrap gap-x-5">
            <Link href={archive} className={link}>{game.archive} <span aria-hidden="true">→</span></Link>
            <Link href={defense} className={link}>{game.defense} <span aria-hidden="true">→</span></Link>
            {reports.items.map(({ href, label }) => (
              <Link key={href} href={href} className={link}>{label} <span aria-hidden="true">→</span></Link>
            ))}
          </nav>
        </div>
        <LatestMatch match={latest} locale={lang} loading={false} />
      </header>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
        <div className="min-w-0">
          <section aria-labelledby="career">
            <h2 id="career" className={heading}>{home.career}</h2>
            <dl className="grid grid-cols-5 divide-x divide-white/10 border-y border-white/10 py-4 text-center">
              {totals.map(({ label, value }) => (
                <div key={label} className="flex flex-col-reverse items-center gap-1">
                  <dt className="text-[11px] text-slate-300 min-[370px]:text-xs sm:text-sm">{metricLabel(label)}</dt>
                  <dd className="text-xl font-semibold tabular-nums sm:text-3xl">{value ?? '–'}</dd>
                </div>
              ))}
            </dl>
            <ul className="divide-y divide-white/10">
              {['Barcelona', 'Spain'].map(team => {
                const stats = summarizeTeamMatches(rows.filter(row => row.team === team));
                return (
                  <li key={team} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <div className="flex items-center gap-2">
                      <TeamCrest team={team} size={24} />
                      <div>
                        <Link href={archive + '?team=' + (team === 'Spain' ? 'international' : 'club')}
                          className="font-semibold hover:underline focus-visible:outline-2 focus-visible:outline-indigo-300">
                          {teamName(team, lang)}
                        </Link>
                        <p className="mt-0.5 text-xs text-slate-300">
                          {game.archive} {stats.appearances} · {home.titles} {getTeamTitleCount(team)}
                        </p>
                      </div>
                    </div>
                    <div className="text-end text-xs leading-5 text-slate-300 tabular-nums sm:text-sm">
                      <p>{game.goals} <strong className="text-white">{stats.goals ?? '–'}</strong></p>
                      <p>{game.assists} <strong className="text-white">{stats.assists ?? '–'}</strong></p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
          {seasons.length > 0 && (
            <section aria-labelledby="seasons" className="mt-7">
              <h2 id="seasons" className={heading}>{home.seasons}</h2>
              <div className="overflow-x-auto">
                <table aria-labelledby="seasons" className="w-full text-right text-xs tabular-nums sm:text-sm">
                  <thead className="text-[11px] text-slate-300 sm:text-xs">
                    <tr>
                      <th scope="col" className="pb-2 text-left font-medium">{home.season}</th>
                      {totals.map(({ label }) => (
                        <th scope="col" key={label} className="pb-2 pl-1 font-medium">{metricLabel(label)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 border-y border-white/10">
                    {seasons.map(({ label, matches }) => (
                      <tr key={label} className="text-slate-300 first:font-semibold first:text-white">
                        <th scope="row" className="py-2 text-left font-medium">{label}</th>
                        {metrics(summarizeTeamMatches(matches)).map(cell => (
                          <td key={cell.label} className="py-2 pl-1">{cell.value ?? '–'}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs leading-5 text-slate-300">{home.legend}</p>
            </section>
          )}
        </div>
        {previous.length > 0 && (
          <section aria-labelledby="previous" className="min-w-0">
            <h2 id="previous" className={heading}>{home.previous}</h2>
            <ul className="divide-y divide-white/10 border-y border-white/10">
              {previous.map(match => <MatchRow key={match.id} match={match} locale={lang} />)}
            </ul>
            <Link href={archive} className={link}>{cardText[lang].all} <span aria-hidden="true">→</span></Link>
          </section>
        )}
      </div>
    </main>
  );
}
