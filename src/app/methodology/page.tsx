import type { Metadata } from 'next';
import Link from 'next/link';
import { localeAlternates } from '../lib/locale';
import MatchCoverage from './MatchCoverage';

const title = 'Lamine Yamal Stats: Sources, Definitions & Coverage';
const description = 'Check which Lamine Yamal appearances have ratings, dribbles and advanced stats, how each rate is calculated and where to send a correction.';
const url = '/methodology';
const images = ['/og-image.jpeg'];
export const metadata: Metadata = {
  title, description, alternates: localeAlternates(url, 'en'),
  openGraph: { title, description, url, images, locale: 'en_US', alternateLocale: 'es_ES' },
  twitter: { card: 'summary_large_image', title, description, images },
};
export const revalidate = 300;

const notes = [
  ['Appearances and scores', 'The archive tracks competitive Barcelona appearances and senior Spain games, including international friendlies. A substitute who plays counts once. Unused substitutes are not appearances. Scores put Yamal’s team first, even away. A shootout can decide the result without changing a level match score.', '/matches', 'Match archive'],
  ['Goals and assists', 'G+A adds goals and assists. Per game divides by appearances. Per 90 divides by total minutes and multiplies by 90, so short substitute appearances have less weight. Competition rates are never averaged together.', '/per90', 'Compare rates'],
  ['Ratings and advanced stats', 'We use Sofascore ratings, including ratings quoted in match reports. Only rated appearances enter the average. Match pages link to the available reports. A dash is not a zero.', '/big-games', 'See rated matches'],
  ['Key passes and chances created', 'We follow the Opta definition: a key pass leads to a shot that does not score. An assist leads to a goal. Together they make up chances created. We check ESPN and LaLiga events against FotMob totals. When they disagree, we show the known attempts by teammate but leave that match out of key-pass totals and rates.', '/chance-creation', 'See chances by teammate'],
  ['Ball recoveries and blocks', 'FotMob records the loose balls Yamal wins back. We don’t add tackles and interceptions to estimate recoveries. FBref counts both blocked shots and blocked passes. If only shot blocks are available, we show a dash for the total.', '/defense', 'Compare defensive stats'],
  ['Which games qualify?', 'Big Games combines knockout matches with opponents that meet the selected ranking cutoff. A match in both groups counts once. The page links to the UEFA club or FIFA national-team ranking used for each ranked opponent.', '/big-games', 'Check the ranking sources'],
  ['Trophies', 'Team totals count competition wins, not individual honours. Club titles use the season ending year. National-team trophies use the calendar year. Each entry links to an official source.', '/honours', 'Trophies and sources'],
] as const;

export default function MethodologyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 text-slate-200">
      <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">How we count Yamal’s stats</h1>
      <p className="mt-3 leading-relaxed">Yamalverse is an independent fan archive. We add appearances after reviewing match data, not during live play.</p>
      <MatchCoverage locale="en" />
      <section className="mb-2">
        <h2 className="text-lg font-semibold text-white">What does a dash mean?</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300 sm:text-base">
          A zero counts toward coverage. A dash means a value is missing or still under review.
          Some older reports rounded expected goals to one decimal place. When we can’t tell a rounded zero from a missing value, we leave it out.
          An appearance with one advanced stat doesn’t necessarily have all six.
        </p>
        <p className="mt-2 text-sm leading-6 text-slate-300 sm:text-base">
          We cross-check passing and touch counts against player reports, including <a className="text-indigo-200 underline" href="https://statsroom.com/player/lamine-yamal-37656179/950023189">Stats Room</a>.
          Open a match to see the available sources and report a correction.
        </p>
      </section>
      <div className="divide-y divide-white/15">
        <section id="assists" className="scroll-mt-16 py-5">
          <h2 className="text-lg font-semibold text-white">What counts as an assist?</h2>
          <p className="my-2 text-sm leading-6 text-slate-300 sm:text-base">
            We use <a className="text-indigo-200 underline" href="https://www.statsperform.com/opta-event-definitions/">Opta’s Goal Assist definition</a> for all players.
            The scorer’s teammate gets credit for the final touch that sets up the goal. A deflection counts only if the ball was already going to the scorer.
          </p>
          <p className="text-sm leading-6 text-slate-300 sm:text-base">
            No credit for winning a penalty or free kick, forcing an own goal, rebounds from a shot, or the pass before the assist.
            Direct free kicks, direct corners and penalties scored by the taker have no assist. A penalty passed to a teammate who scores can qualify.
            This is the counting rule, not a claim that Opta supplies every match record.
          </p>
        </section>
        {notes.map(([heading, body, href, label]) => (
          <section className="py-5" key={heading}>
            <h2 className="text-lg font-semibold text-white">{heading}</h2>
            <p className="my-2 text-sm leading-6 text-slate-300 sm:text-base">{body}</p>
            <Link href={href} className="text-sm font-medium text-indigo-200 hover:underline">{label} →</Link>
          </section>
        ))}
        <section className="pt-5">
          <h2 className="text-lg font-semibold text-white">Spotted a mistake?</h2>
          <p className="mt-2 text-sm leading-6">Send the date, opponent, disputed stat and a link to the match report. We check the fixture and source before changing a record.</p>
          <Link href="/feedback?type=correction" className="mt-3 inline-block text-indigo-200 hover:underline">Report a correction →</Link>
        </section>
      </div>
    </main>
  );
}
