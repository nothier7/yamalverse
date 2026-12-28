import Link from 'next/link';
import corrections from '../../../scripts/backfills/reviewed-corrections-001.json';
import recovered from '../../../scripts/backfills/reviewed-corrections-002.json';
import touches from '../../../scripts/backfills/reviewed-corrections-003.json';
import progression from '../../../scripts/backfills/reviewed-corrections-004.json';
import shots from '../../../scripts/backfills/reviewed-corrections-006.json';
import defense from '../../../scripts/backfills/reviewed-corrections-005.json';
import { advancedEvidence, supplementalEvidence } from '../lib/advancedEvidence';
import { chanceGame } from '../lib/chanceCreationArchive';
import { analysis } from '../lib/reportLinks';
import type { fotmobExpected } from '../lib/expectedStats';
import { languageTag, localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { sources } from '../localizedGames/sourceLabels';
import type { readMatchAdvancedStats } from '../lib/matchAdvancedStats';
import type { presentMatchStats } from '../lib/matchConfidence';
import type { MatchDetail } from '../lib/queries/getMatchDetail';
import { ratingEvidence } from '../lib/ratingEvidence';

type Props = {
  locale: SiteLanguage;
  match: MatchDetail;
  stats: ReturnType<typeof presentMatchStats>;
  fotmob: ReturnType<typeof fotmobExpected>;
  advanced: ReturnType<typeof readMatchAdvancedStats>;
};

const link = 'rounded-sm font-medium text-indigo-200 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2';
const reviewed = [...corrections, ...recovered, ...touches, ...progression, ...defense, ...shots];

function Sources({ label, items }: { label: string; items: { name: string; url: string }[] }) {
  return (
    <p>
      {label}:{' '}
      {items.map(({ name, url }, index) => (
        <span key={url}>
          {index > 0 && ' · '}
          <a href={url} target="_blank" rel="noreferrer" className={link}>{name} ↗</a>
        </span>
      ))}
    </p>
  );
}

export default function MatchDataNotes({ locale, match, stats, fotmob, advanced }: Props) {
  const es = locale === 'es';
  const t = sources[locale];
  const language = languageTag[locale];
  const recoveryUrl = match.ball_recoveries_source_url;
  const recovery = match.ball_recoveries != null && recoveryUrl &&
    /^https:\/\/(?:www\.)?(fotmob\.com|fbref\.com)\/[^\s]+$/.exec(recoveryUrl);
  const rating = ratingEvidence(match);
  const report = advancedEvidence(match);
  const game = chanceGame(match);
  const attempts = new Map(game?.events.filter(event => event.outcome !== 'goals').map(event => [event.url, event.source]));
  if (game && !attempts.size) attempts.set(game.espn, 'ESPN');
  const supplements = supplementalEvidence(match);
  const labels = {
    big_chances_created: t.chances, key_passes: t.key, duels_attempted: t.duels,
    fouls_drawn: t.fouls, crosses_attempted: t.crosses, penalties_won: t.penalties,
  };
  const pairingOnly = report?.source.includes('/football/match/') && !report.source.includes('#id:');
  const reviewedSources = new Set(reviewed.filter(row => row.id === match.id && row.date === match.date &&
    row.team === match.team && row.opponent === match.opponent && row.competition === match.competition &&
    row.score === match.result_score?.replace('–', '-')).flatMap(row => row.sources));
  if (recovery) reviewedSources.delete(recovery[0]);
  if (fotmob) reviewedSources.delete(fotmob.url);
  const fields = [
    ['touches', t.touches], ['xg', 'xG'], ['npxg', t.npxg], ['xa', 'xA'],
  ] as const;
  const pending = fields.filter(([key]) => match[key] != null && stats[key] === null).map(([, name]) => name);
  if (game?.gap) pending.push(t.key);
  const expected = fotmob ? [
    fotmob.xg !== null && 'xG', fotmob.npxg !== null && 'npxG', fotmob.xa !== null && 'xA',
    recovery && recovery[0] === fotmob.url && t.recoveries,
  ].filter(Boolean).join(' · ') : '';
  const measures = ['key_passes', 'big_chances_created', 'duels_won', 'fouls_drawn', 'penalties_won', 'crosses_completed'] as const;
  const count = advanced.kind === 'recorded' ? measures.filter(key => advanced.stats[key] !== null).length : 0;
  const coverage = new Intl.NumberFormat(language, { style: 'percent' }).format(count / measures.length);

  return (
    <footer id="match-sources" className="mt-6 scroll-mt-20 space-y-2 border-t border-white/10 pt-4 text-sm leading-6 text-slate-300">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="font-semibold text-white">{t.heading}</h2>
        <p className="tabular-nums">
          {t.available}: {count}/{measures.length} ({coverage})
        </p>
      </div>
      <p>
        {t.dash}
        {pending.length > 0 && <span className="text-slate-100">
          {' '}{t.pending} ({t.archive}): {new Intl.ListFormat(language).format(pending)}.
        </span>}
      </p>
      {match.pitchapi_match_id && <p>
        <a href="https://pitchapi.dev/docs/metrics" className={link}>PitchAPI ↗</a>
        {' '}{t.different}
      </p>}
      {fotmob && <Sources label={expected} items={[{ name: 'FotMob', url: fotmob.url }]} />}
      {recovery && recovery[0] !== fotmob?.url && <Sources label={t.recoveries} items={[
        { name: recovery[1] === 'fotmob.com' ? 'FotMob' : 'FBref', url: recovery[0] },
      ]} />}
      {rating && <Sources label={t.rating} items={[
        { name: es ? rating.label.replace(' via ', ' vía ') : rating.label, url: rating.href },
      ]} />}
      {game && <p>
        {t.key}:{' '}
        <Link className={link} prefetch={false} href={localizedPath(analysis.chances.path, locale) ?? analysis.chances.path}>
          {analysis.chances[locale]}
        </Link>
        {Array.from(attempts, ([url, name]) => <span key={url}> · <a className={link} href={url}>{name} ↗</a></span>)}
      </p>}
      {advanced.kind === 'recorded' && <Sources label={t.advanced} items={[
        ...(report?.quotedBy ?? []).filter(item => !supplements.some(group => group.sources.some(source => source.url === item.url))),
        ...(pairingOnly ? [] : [{ name: 'Sofascore', url: advanced.stats.advanced_stats_source_url }]),
      ]} />}
      {supplements.map(group => <Sources key={group.fields.join(',')}
        label={group.fields.map(field => labels[field]).join(' · ')}
        items={group.sources.map(source => {
          if (source.name === 'StatMuse (Att.)') return { ...source, name: `StatMuse (${t.attempted})` };
          if (source.name === 'StatMuse (Comp.)') return { ...source, name: `StatMuse (${t.completed})` };
          return source;
        })} />)}
      {report && pairingOnly && <Sources label={t.h2h}
        items={[{ name: 'Sofascore', url: report.source }]} />}
      {reviewedSources.size > 0 && <Sources label={t.review} items={[...reviewedSources].map(url => ({
        name: url.startsWith('https://footydatalab.com/') ? 'FootyDataLab' : url.startsWith('https://www.statmuse.com/') ? 'StatMuse' :
          url.includes('/fbref.com/') ? 'FBref' : new URL(url).hostname.replace(/^www\./, '') + (url.includes('/news/') ? ` (${t.report})` : ''), url,
      }))} />}
      <p>{t.assists}</p>
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <Link className={link} href={localizedPath('/passing', locale) ?? '/passing'}>
          {t.passing} →
        </Link>
        <Link className={`py-2 ${link}`} href={localizedPath('/coverage', locale) ?? '/coverage'}>
          {t.coverage} →
        </Link>
        <Link className={`py-2 ${link}`} href={`/feedback?type=correction&match=${match.id}`} hrefLang="en">
          {t.correction} →
        </Link>
      </div>
    </footer>
  );
}
