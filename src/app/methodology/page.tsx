import type { Metadata } from 'next';
import Link from 'next/link';
import { ARCHIVE_FIELDS, archiveHealth, type ArchiveRow } from '../lib/archiveHealth';
import { formatMatchDate, matchHref } from '../lib/matchSummary';
import supabase from '../lib/supabaseClient';

const title = 'Lamine Yamal Stats: Sources, Definitions & Coverage';
const description = 'Check which Lamine Yamal appearances have ratings, dribbles and advanced stats, how each rate is calculated and where to send a correction.';
const url = '/methodology';
const images = ['/og-image.jpeg'];
export const metadata: Metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { title, description, url, images },
  twitter: { card: 'summary_large_image', title, description, images },
};
export const revalidate = 300;

const notes = [
  ['Appearances and scores', 'The archive tracks competitive Barcelona appearances and senior Spain games, including international friendlies. A substitute who plays counts once. Unused substitutes are not appearances. Scores put Yamal’s team first, even away. A shootout can decide the result without changing a level match score.', '/matches', 'Match archive'],
  ['Goals and assists', 'G+A adds goals and assists. Per game divides by appearances. Per 90 divides by total minutes and multiplies by 90, so short substitute appearances have less weight. Competition rates are never averaged together.', '/per90', 'Compare rates'],
  ['Ratings and advanced stats', 'We use Sofascore ratings, including ratings quoted in match reports. Only rated appearances enter the average. Match pages link to reports for additional fields such as key passes and duels. Coverage varies by match. A dash is not a zero.', '/big-games', 'See rated matches'],
  ['Which games qualify?', 'Big Games combines knockout matches with opponents that meet the selected ranking cutoff. A match in both groups counts once. The page links to the UEFA club or FIFA national-team ranking used for each ranked opponent.', '/big-games', 'Check the ranking sources'],
  ['Trophies', 'Team totals count competition wins, not individual honours. Club titles use the season ending year. National-team trophies use the calendar year. Each entry links to an official source.', '/honours', 'Trophies and sources'],
] as const;

async function getCoverage() {
  const rows: ArchiveRow[] = [];
  for (let start = 0; ; start += 500) {
    const { data, error } = await supabase.from('yamal_matches').select(ARCHIVE_FIELDS)
      .order('id').range(start, start + 499).returns<ArchiveRow[]>();
    if (error) throw new Error('Match coverage unavailable');
    rows.push(...data);
    if (data.length < 500) return archiveHealth(rows);
  }
}

export default async function MethodologyPage() {
  const { latest, appearances, rated, advanced, awards, scoring, dribbling } = await getCoverage();
  const counts = [['Goals, assists and minutes', scoring], ['Dribbles attempted and completed', dribbling],
    ['Player rating', rated], ['Player of the match decision', awards], ['At least one advanced stat', advanced]] as const;
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 text-slate-200">
      <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">How we count Yamal’s stats</h1>
      <p className="mt-3 leading-relaxed">Yamalverse is an independent fan archive. We add appearances after reviewing match data, not during live play.</p>
      <section className="my-7 rounded-xl border border-white/15 bg-slate-950/60 p-5">
        <h2 className="text-lg font-semibold text-white">Match coverage</h2>
        {latest ? <>
          <Link href={matchHref(latest.id)} className="mt-1 block text-sm leading-relaxed text-indigo-200 hover:underline">
            Latest appearance on file: {latest.team} vs {latest.opponent} · {formatMatchDate(latest.date, 'full')} →
          </Link>
          <dl className="mt-4 space-y-4">
            {counts.map(([label, value]) => (
              <div key={label} className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 text-sm">
                <dt>{label}</dt><dd className="font-medium tabular-nums text-white">{value} / {appearances}</dd>
                <div aria-hidden="true" className="col-span-2 h-1 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full bg-sky-300" style={{ width: `${value * 100 / appearances}%` }} />
                </div>
              </div>
            ))}
          </dl>
        </> : <p>There are no logged appearances yet.</p>}
      </section>
      <div className="divide-y divide-white/15">
        <section id="assists" className="scroll-mt-16 py-5">
          <h2 className="text-lg font-semibold text-white">What counts as an assist?</h2>
          <p className="my-2 text-sm leading-6 text-slate-300 sm:text-base">
            We use <a className="text-indigo-200 underline" href="https://www.statsperform.com/opta-event-definitions/">Opta’s Goal Assist definition</a> for both players.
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
