import Link from 'next/link';
import { getRaceData } from './raceData';
import { readRaceQuery, type RaceQuery } from '../lib/raceSocial';
import { messiArchive } from '../lib/messiArchive';
import { ronaldoArchive } from '../lib/ronaldoArchive';
import { rivals } from '../lib/careerRaceLabels';
import type { Matchup } from '../lib/careerRace';
import Comparison from './Comparison';
import { languageTag, localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { teamName } from '../lib/footballNames';
import { notes } from './notes';
import { copy } from './copy';
import { storyPath } from '../lib/comparisonStories';
import { storySlugs, type StorySlug } from '../lib/comparisonStorySlugs';
import { storyCopy } from './storyCopy';

const sources = {
  ronaldo:'https://www.fpf.pt/Portals/0/Documentos/Noticias/Sele%C3%A7%C3%B5es/Sele%C3%A7%C3%A3o%20A/Mundial%202014/Media%20Guide/MediaGuide%20v1306.pdf#page=16',
  history:'https://www.messivsronaldo.app/match-histories/ronaldo-match-history/',
  criteria:'https://www.messivsronaldo.app/assist-faqs/',
  portugal:'https://www.rsssf.org/miscellaneous/cronaldo-intlg.html',
  archive: 'https://github.com/raulpcoelho/messi-stats/blob/745b0c919c4c9ebbfab1a7b4a0cb05de23c5be82/src/database/seeds/1732340454118-Matches.ts',
  license: '/licenses/messi-stats.txt',
  rsssf: 'https://www.rsssf.org/miscellaneous/messi-intlg.html',
  assists: 'https://www.messivsronaldo.app/messi-all-assists/',
  barcelona: 'https://theanalyst.com/players/1403/lamine-yamal/career',
  spain: 'https://theanalyst.com/players/1403/lamine-yamal/national/career',
  yamal: 'https://www.fcbarcelona.com/en/football/first-team/players/129404',
  messi: 'https://players.fcbarcelona.com/en/player/548-messi-lionel-andres-messi-cuccitini',
};

export type RacePageProps = {
  searchParams: Promise<RaceQuery>;
};

export default async function RacePage({searchParams,locale,rival}: RacePageProps & {locale: SiteLanguage; rival: Matchup}) {
  const title = rival === 'both' ? 'Lionel Messi vs Cristiano Ronaldo' : rivals[rival].first + ' ' + rivals[rival].name;
  const [data, query] = await Promise.all([getRaceData(rival), searchParams]);
  const initial = readRaceQuery(query);
  return <main lang={languageTag[locale]} className="mx-auto max-w-6xl px-4 pb-14 pt-7 text-white sm:px-6 sm:pt-10">
    {data ?
      <Comparison locale={locale} yamal={data.yamal} {...data.opponents} initial={initial} key={rival+':'+JSON.stringify(initial)}/> :
      <div><h1 className="text-3xl font-semibold">Lamine Yamal vs {title}</h1>
        <p role="alert" className="my-4">{notes[locale].error}</p></div>}
    {rival === 'both' && <StoryLinks locale={locale} />}
    <Methodology locale={locale} rival={rival} />
  </main>;
}

export function StoryLinks({ locale, current }: { locale: SiteLanguage; current?: StorySlug }) {
  const heading = { en: 'Milestone stories', es: 'Historias de sus hitos', fr: 'Moments clés', pt: 'Marcos da carreira', ca: 'Fites destacades' }[locale];
  return <nav aria-label={heading} className="mt-8 border-y border-white/15 py-4">
    <h2 className="font-semibold">{heading}</h2>
    <div className="mt-1 flex flex-wrap gap-x-5 text-sm font-medium">
      {storySlugs.filter(slug => slug !== current).map(slug =>
        <Link key={slug} href={storyPath(slug, locale)} data-milestone-story prefetch={false}
          className="inline-flex min-h-11 items-center text-blue-200 transition-colors hover:text-white hover:underline">
          {storyCopy[locale].labels[slug]} →
        </Link>)}
    </div>
  </nav>;
}

export function Methodology({ locale, rival, story = false }: { locale: SiteLanguage; rival: Matchup; story?: boolean }) {
  const t = notes[locale];
  const messi = rival !== 'ronaldo';
  const ronaldo = rival !== 'messi' && ronaldoArchive.at(-1);
  const and = copy[locale].and;
  const barcelona = teamName('Barcelona', locale);
  const spain = teamName('Spain', locale);
  const argentina = teamName('Argentina', locale);
  const clubs = ronaldo ? `${barcelona}, Sporting CP ${and} Manchester United` : barcelona;
  const countries = rival === 'both'
    ? `${spain}, ${argentina} ${and} Portugal`
    : `${spain} ${and} ${messi ? argentina : 'Portugal'}`;
  const methodology = localizedPath('/methodology', locale);
  const progression = localizedPath(locale === 'es' ? '/seasons' : '/progression', locale);
  const date = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : languageTag[locale], { dateStyle:'long', timeZone:'UTC' });
  return (
    <section className="mt-10 max-w-3xl space-y-3 text-sm leading-6 text-slate-300">
      <h2 className="text-xl font-semibold text-white">{t.heading}</h2>
      {!story && <><p>{t.age}</p><p>{t.games}</p></>}
      <p>{t.scope(clubs, countries)}</p>
      <p id={locale === 'es' ? 'asistencias' : 'assists'} className="scroll-mt-20">
        {t.opta} <Link className="underline" href={(methodology ?? '/methodology')+'#assists'}>
          {t.definition}{methodology ? '' : ' (EN)'}
        </Link>{t.exclusions}
      </p>
      <h3 className="pt-2 font-semibold text-white">{t.sources}</h3>
      <ul className="space-y-3 [&_a]:underline">
        <li>
          <a href={sources.yamal}>Lamine Yamal</a> ({date.format(new Date('2007-07-13'))}) ·{' '}
          <Link href={localizedPath('/matches', locale) ?? '/matches'}>{t.log}</Link>. {t.verified}{' '}
          <a href={sources.barcelona}>{barcelona}</a> {and} <a href={sources.spain}>{spain}</a>.
        </li>
        {messi && <li>
          <a href={sources.messi}>Lionel Messi</a> ({date.format(new Date('1987-06-24'))}) ·{' '}
          {t.messi(messiArchive.length)} <a href={sources.archive}>Raul Coelho</a> (<a href={sources.license}>{t.license}</a>).{' '}
          {t.argentina} <a href={sources.rsssf}>RSSSF</a>. <a href={sources.assists}>{t.assists}</a>.
        </li>}
        {ronaldo && <li>
          <a href={sources.ronaldo}>Cristiano Ronaldo</a> ({date.format(new Date('1985-02-05'))}) ·{' '}
          {t.ronaldo(ronaldoArchive.length, date.format(new Date(ronaldo.date)))} <a href={sources.history}>Messi vs Ronaldo</a>.{' '}
          {t.independent} <a href={sources.criteria}>{t.criteria}</a>. {t.portugal} <a href={sources.portugal}>RSSSF</a>.
        </li>}
      </ul>
      <p>{t.rounding}</p>
      <p className="text-xs text-slate-300">
        {({en:'Photos',es:'Fotos',ca:'Fotos',fr:'Photos',pt:'Fotos'})[locale]}:{' '}
        <a className="underline" href="/photos.txt">
          {[rival !== 'ronaldo' && 'Kirill Venediktov', rival !== 'messi' && 'Anna Nessy'].filter(Boolean).join(' · ')} / Soccer.ru
        </a>{' · '}<a className="underline" href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>
      </p>
      <Link className="inline-block font-medium text-indigo-200 hover:underline" href={progression ?? '/progression'}>
        {t.progression}{progression ? '' : ' (EN)'} →
      </Link>
    </section>
  );
}
