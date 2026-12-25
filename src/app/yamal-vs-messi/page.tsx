import type { Metadata } from 'next';
import Link from 'next/link';
import { getMatchLog } from '../lib/queries/getMatchLog';
import { messiArchive } from '../lib/messiArchive';
import { readSelection, type Game } from '../lib/careerRace';
import Comparison from './Comparison';

const title = 'Lamine Yamal vs Lionel Messi: Same Age & Same Games';
const description = 'Compare Yamal and Messi at the exact same age or after the same number of matches. Explore goals, assists, playing time and milestones for Barça and country.';
const url = '/yamal-vs-messi';
const images = ['/og-image.jpeg'];
export const metadata: Metadata = {
  title, description, alternates: {canonical:url},
  openGraph: {title,description,url,images},
  twitter: {card:'summary_large_image',title,description,images},
};

export default async function Page({searchParams}: {
  searchParams: Promise<Record<string,string | string[] | undefined>>;
}) {
  const [rows,query]=await Promise.all([getMatchLog(),searchParams]);
  const params=new URLSearchParams();
  for(const [key,value] of Object.entries(query)) if(typeof value==='string') params.set(key,value);
  const games:Game[]=[];
  for(const {type,id,date,opponent,goals,assists,minutes} of rows??[]) {
    if(!type || !Number.isFinite(Date.parse(date))) break;
    games.push({type,id,date,opponent,goals,assists,minutes});
  }
  return <main className="mx-auto max-w-6xl px-4 pb-14 pt-7 text-white sm:px-6 sm:pt-10">
    {games.length && games.length===rows?.length ?
      <Comparison yamal={games} messi={messiArchive} initial={readSelection(params)} key={params.toString()}/> :
      <div><h1 className="text-3xl font-semibold">Lamine Yamal vs Lionel Messi</h1>
        <p role="alert" className="my-4">The match archive is unavailable. Please try again shortly.</p></div>}
    <section className="mt-10 max-w-3xl space-y-3 text-sm leading-6 text-slate-300">
      <h2 className="text-xl font-semibold text-white">How the comparison works</h2>
      <p>Same age counts every game up to and including the selected day of each player’s life. The latest cutoff is Yamal’s last recorded appearance, not today. Same games takes the first N appearances for each player after filtering by team.</p>
      <p>We count competitive Barcelona first-team matches and senior Spain or Argentina caps, including international friendlies. Club friendlies, youth, Olympic and reserve matches are excluded. Substitute appearances count once. Per 90 uses total minutes. A dash means there isn’t enough data.</p>
      <p>Yamal’s numbers come from the <Link href="/matches" className="underline">Yamalverse match log</Link>. Messi’s first 362 appearances come from <a className="underline" href="https://github.com/raulpcoelho/messi-stats/blob/745b0c919c4c9ebbfab1a7b4a0cb05de23c5be82/src/database/seeds/1732340454118-Matches.ts">Raul Coelho’s match archive</a> (<a className="underline" href="/licenses/messi-stats.txt">license</a>), with Argentina dates checked against <a className="underline" href="https://www.rsssf.org/miscellaneous/messi-intlg.html">RSSSF</a>. Substitution minutes may be rounded differently.</p>
      <p>We use <Link className="underline" href="/methodology#assists">Opta’s Goal Assist definition</Link> for both players. We checked Messi’s credits against the <a className="underline" href="https://www.messivsronaldo.app/messi-all-assists/">Opta-labeled assist list</a> and Yamal’s competitive totals against Opta Analyst’s <a className="underline" href="https://theanalyst.com/players/1403/lamine-yamal/career">Barcelona</a> and <a className="underline" href="https://theanalyst.com/players/1403/lamine-yamal/national/career">Spain</a> records through 2 December 2026. International friendlies count too.</p>
      <p>Birth dates: <a className="underline" href="https://www.fcbarcelona.com/en/football/first-team/players/129404">Yamal, 13 July 2007</a> and <a className="underline" href="https://players.fcbarcelona.com/en/player/548-messi-lionel-andres-messi-cuccitini">Messi, 24 June 1987</a>.</p>
      <Link className="inline-block font-medium text-indigo-200 hover:underline" href="/progression">Explore Yamal’s progression →</Link>
    </section>
  </main>;
}
