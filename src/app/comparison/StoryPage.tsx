import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ageLabel, per90 } from '../lib/careerRace';
import { gameCount, labels, names, raceMatch, raceOpponent, racePath, rate, shortDate, teams } from '../lib/careerRaceLabels';
import { storyChart, storyPath, type ComparisonStory } from '../lib/comparisonStories';
import { storySlug } from '../lib/comparisonStorySlugs';
import { playerStyle } from '../lib/raceGraphic';
import { languageTag, ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import { SITE_ORIGIN } from '../lib/siteOrigin';
import PlayActions from '../playmaking/PlayActions';
import { Methodology, StoryLinks } from './RacePage';
import { copy } from './copy';
import { notes } from './notes';
import { storyCopy, storyDetail, storyPost, storySummary } from './storyCopy';
import { StoryShare } from './FindingShare';
import { getStory } from './storyData';

export type StoryProps = { params: Promise<{ milestone: string }> };
type View = { story: ComparisonStory; locale: SiteLanguage };

async function readStory(params: StoryProps['params'], locale: SiteLanguage) {
  const slug = storySlug((await params).milestone);
  if (!slug) notFound();
  const title = 'Yamal vs Messi vs Ronaldo: ' + storyCopy[locale].labels[slug];
  const story = await getStory(slug);
  const description = story ? storySummary(story, locale) : notes[locale].error;
  return { slug, title, story, description, image: storyChart(slug, locale) };
}

export async function storyMetadata(params: StoryProps['params'], locale: SiteLanguage): Promise<Metadata> {
  const { slug, story, title, description, image } = await readStory(params, locale);
  const alternates = siteAlternates(storyPath(slug, 'en'), locale);
  if (!story) return { title, description, alternates, robots: { index: false } };
  const images = [{ url: image, alt: description, type: 'image/png', width: 1200, height: 630 }];
  return {
    title, description, alternates,
    openGraph: {
      title, description, images, url: alternates.canonical, locale: ogLocale[locale],
      alternateLocale: ogAlternates(locale), siteName: 'Yamalverse', type: 'article',
    },
    twitter: { title, description, images, card: 'summary_large_image' },
  };
}

function Breakdown({ story, locale }: View) {
  const t = copy[locale];
  const text = names[locale];
  const games = story.mode === 'threshold';
  const columns = [
    { label: t.games, values: story.entries.map(e => e.games) },
    { label: t.minutes, values: story.entries.map(e => e.minutes?.toLocaleString(languageTag[locale]) ?? '—') },
    { label: text.goals, values: story.entries.map(e => e.goals) },
    { label: text.assists, values: story.entries.map(e => e.assists) },
    { label: t.ga, values: story.entries.map(e => e.ga) },
    { label: t.ga + ' / 90', values: story.entries.map(e => rate(per90(e.ga, e.minutes), locale)) },
  ];
  return <div className="grid border-y border-white/15 lg:grid-cols-[1.35fr_1fr]">
    <figure className="flex flex-col justify-between gap-5 bg-[#0c152d] p-4 sm:p-6">
      <figcaption className="font-semibold tracking-tight sm:text-lg">{games ? storyCopy[locale].threshold(story.at) : text.ga}</figcaption>
      {story.entries.map(({ player, games: count, goals, assists, age, value }) => {
        const color = playerStyle[player].color;
        return <div key={player}>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-semibold" style={{ color }}>{labels[player].first} {labels[player].name}</span>
            <strong className="text-2xl leading-none tabular-nums" style={{ color }}>{value}</strong>
          </div>
          <div aria-hidden className="mt-2 flex h-3 overflow-hidden rounded-sm bg-[#1b284a]">
            <div style={{ width: (games ? value : goals) / story.maximum * 100 + '%', backgroundColor: color }} />
            {!games && <div style={{ width: assists / story.maximum * 100 + '%',
              backgroundImage: 'repeating-linear-gradient(120deg, ' + color + ' 0 2px, transparent 2px 4px)' }} />}
          </div>
          <p className="mt-1.5 text-sm text-slate-300">
            {story.mode === 'age' ? gameCount(count, locale) : ageLabel(age, locale, player)}
            {' · '}{text.goals}: {goals} · {text.assists}: {assists}
          </p>
        </div>;
      })}
    </figure>
    <div className="flex items-center bg-[#121e3e] p-3 sm:p-6">
      <table className="w-full table-fixed text-center text-sm tabular-nums">
        <caption className="sr-only">{t.caption}</caption>
        <thead><tr>
          <th scope="col" className="w-[30%] pb-3 text-left text-xs font-medium text-slate-300">{t.stat}</th>
          {story.entries.map(({ player }) => <th key={player} scope="col" className="pb-3 text-xs sm:text-sm"
            style={{ color: playerStyle[player].color }}>{labels[player].name}</th>)}
        </tr></thead>
        <tbody>{columns.map(({ label, values }) =>
          <tr key={label} className="border-t border-white/10">
            <th scope="row" className="py-3 text-left text-xs font-medium text-slate-300 [overflow-wrap:anywhere] sm:text-sm">{label}</th>
            {values.map((value, i) => <td key={i} className="font-semibold">{value}</td>)}
          </tr>)}</tbody>
      </table>
    </div>
  </div>;
}

export async function StoryPage({ params, locale }: StoryProps & { locale: SiteLanguage }) {
  const { story, slug, title, description, image } = await readStory(params, locale);
  const t = copy[locale];
  const l = storyCopy[locale];
  const path = storyPath(slug, locale);
  const post = story && storyPost(story, locale);
  const schema = {
    '@context': 'https://schema.org', '@type': 'Article', headline: title, description,
    mainEntityOfPage: SITE_ORIGIN + path, image: SITE_ORIGIN + image, inLanguage: languageTag[locale],
    author: { '@type': 'Organization', name: 'Yamalverse', url: SITE_ORIGIN },
  };
  return <main lang={languageTag[locale]} className="mx-auto max-w-5xl px-4 pb-14 pt-7 text-white sm:px-6 sm:pt-10">
    <Link className="text-sm font-medium text-blue-200 hover:underline" href={racePath('both', locale)}>
      ← Yamal vs Messi vs Ronaldo
    </Link>
    <article>
      <header className="mb-6 mt-5">
        <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
          <span className="sr-only">Yamal vs Messi vs Ronaldo: </span>{l.labels[slug]}
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-7 text-slate-200 sm:text-lg">{description}</p>
      </header>
      {story && post && <>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium">{teams(locale, 'both').all} · {t.opta}</p>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <PlayActions key={path} locale={locale} url={post.url} image={image + '&format=square'}
              filename={'yamal-messi-ronaldo-' + slug + '-' + locale + '.png'} />
            <StoryShare key={post.url} post={post} locale={locale} />
          </div>
        </div>
        <Breakdown story={story} locale={locale} />
        <p className="mt-3 text-sm leading-6 text-slate-300">
          {story.mode === 'age' ? t.ageNote : story.mode === 'games' ? t.gamesNote : l.note(story.at)}
        </p>
        <p className="mt-6 max-w-3xl text-base leading-7 text-slate-100 sm:text-lg">{storyDetail(story, locale)}</p>
        <h2 className="mb-2 mt-8 text-lg font-semibold">{t.last}</h2>
        <ul className="divide-y divide-white/10 text-sm">
          {story.entries.map(({ player, last }) => {
            const match = 'vs ' + raceOpponent(last.opponent, locale);
            return <li key={player} className="grid grid-cols-[5rem_1fr] items-baseline gap-x-3 gap-y-1 py-3 sm:grid-cols-[8rem_1fr_auto]">
              <b style={{ color: playerStyle[player].color }}>{labels[player].name}</b>
              {last.id ? <Link className="font-medium hover:underline" href={raceMatch(last.id, locale)}>{match} ↗</Link> : <span>{match}</span>}
              <time dateTime={last.date} className="col-start-2 text-slate-300 sm:col-start-3">{shortDate(last.date, locale)}</time>
            </li>;
          })}
        </ul>
        <Link className="mt-4 inline-block font-semibold text-blue-200 hover:underline"
          href={racePath('both', locale) + '?' + story.query}>{l.open} →</Link>
      </>}
    </article>
    <StoryLinks locale={locale} current={slug} />
    <Methodology locale={locale} rival="both" story />
  </main>;
}
