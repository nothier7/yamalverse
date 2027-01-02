'use client';

import { Share2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import ShareChartDialog from '../components/ShareChartDialog';
import TeamCrest from '../components/TeamCrest';
import { shareUrl } from '../lib/engagement';
import { competitionEs, teamEs, type Locale } from '../lib/locale';
import { getTeamTitleCount, teamHonours, type TeamName } from './teamHonours';

const teams: TeamName[] = ['Barcelona', 'Spain'];
const shelves = teams.map(team => ({
  team, count: getTeamTitleCount(team), trophies: teamHonours.filter(item => item.team === team),
}));
const total = shelves.reduce((sum, shelf) => sum + shelf.count, 0);

const competitionClues: Record<string, Record<Locale, string>> = {
  'La Liga': { en: 'Spain’s top division', es: 'Primera División' },
  'Copa del Rey': { en: 'Spain’s knockout cup', es: 'Copa nacional por eliminatorias' },
  'Spanish Super Cup': { en: 'Four clubs from league and cup', es: 'Cuatro clubes de Liga y Copa' },
  'FIFA World Cup': { en: 'World champions', es: 'Campeones del mundo' },
  'UEFA EURO': { en: 'European champions', es: 'Campeones de Europa' },
};

type Display = 'page' | 'poster';

function Cup({ title, display }: { title: string; display: Display }) {
  const brass = `url(#${display}-trophy-brass)`;
  const silver = `url(#${display}-trophy-silver)`;
  if (title === 'FIFA World Cup') return (
    <g fill={brass}>
      <circle cx="32" cy="19" r="16" />
      <path d="M16 19H48M32 3Q14 19 32 35Q50 19 32 3" fill="none" stroke="#af7120" strokeWidth="1.5" />
      <path d="M14 17Q28 44 50 16C47 40 26 48 44 68H20C34 47 13 43 14 17" />
      <path d="M17 23Q31 42 48 21M42 32Q24 46 34 61" fill="none" stroke="#ffe799" strokeWidth="2" />
      <path d="M19 65H45L47 76H17Z" />
      <path d="M18 72H46" stroke="#0c624d" strokeWidth="3" />
    </g>
  );
  if (title === 'Spanish Super Cup') return (
    <g fill={silver}>
      <path d="M14 7Q17 49 29 55L24 67H40L35 55Q47 49 50 7Z" />
      <path d="M14 8Q-5 4 24 41M50 8Q69 4 40 41" fill="none" stroke="#c7d8eb" strokeWidth="3" />
      <rect x="18" y="66" width="28" height="10" rx="1" />
      <path d="M13 7H51M18 67H46" stroke="#ffe2a0" strokeWidth="3" />
    </g>
  );
  if (title === 'UEFA EURO') return (
    <g fill={silver}>
      <path d="M22 20C-6-5 6 41 21 46M42 20C70-5 58 41 43 46" fill="none" stroke="#bacedf" strokeWidth="4" />
      <path d="M17 5H47C25 25 65 38 36 59L39 66L47 70V76H17V70L25 66L28 59C-1 38 39 25 17 5Z" />
      <path d="M17 6H47M17 71H47" stroke="#e0eff9" strokeWidth="3" />
    </g>
  );
  const liga = title === 'La Liga';
  return (
    <g fill={silver}>
      <path d="M14 18C-2 4 2 34 21 37M50 18C66 4 62 34 43 37" fill="none" stroke="#bbd2e7" strokeWidth="4" />
      <path d={liga ? 'M11 14H53Q53 37 36 42L36 56L46 62H18L28 56L28 42Q11 37 11 14'
        : 'M12 12H52Q49 43 36 48L35 54L44 60H20L29 54L28 48Q15 43 12 12'} />
      <path d="M17 60H47L50 76H14Z" fill={liga ? brass : '#667589'} />
      <path d="M11 13H53M16 61H48" stroke="#e8f2ff" strokeWidth="3" />
      <path d={liga ? 'M14 25H50M26 47H38' : 'M17 12Q32-4 47 12Z'} fill="#e9bc68" stroke="#e9bc68" strokeWidth="3" />
      <rect x="24" y="66" width="16" height="6" fill={liga ? '#794a13' : '#e0edf9'} />
    </g>
  );
}

function Metals({ display }: { display: Display }) {
  return (
    <defs>
      <linearGradient id={`${display}-trophy-silver`}>
        <stop stopColor="#68819f" /><stop offset=".3" stopColor="#fff" /><stop offset=".66" stopColor="#859eb8" /><stop offset="1" stopColor="#e0ebff" />
      </linearGradient>
      <linearGradient id={`${display}-trophy-brass`}>
        <stop stopColor="#c48522" /><stop offset=".34" stopColor="#fff2ae" /><stop offset=".7" stopColor="#c18a38" /><stop offset="1" stopColor="#ffe090" />
      </linearGradient>
    </defs>
  );
}

function CabinetPoster({ es }: { es: boolean }) {
  return (
    <>
      <Metals display="poster" />
      <rect width="720" height="720" fill="#0b132b" />
      <path d="M0 0H720V140H0Z" fill="#142044" />
      <path d="M430 140L570 0H610L470 140ZM500 140L640 0H680L540 140Z" fill="#1d2e54" />
      <text x="35" y="50" fontSize="18" letterSpacing="3" fontWeight="600" fill="#ffe090">
        {es ? 'PALMARÉS' : 'TROPHY CABINET'}
      </text>
      <text x="32" y="108" fontSize="50" fontWeight="750" letterSpacing="-2">Lamine Yamal</text>
      <text x="635" y="88" fontSize="78" fontWeight="750" textAnchor="middle" fill="#ffe090">{total}</text>
      <text x="635" y="114" fontSize="19" textAnchor="middle">{es ? 'títulos' : 'titles'}</text>
      {shelves.map(({ team, count, trophies }, index) => (
        <g key={team} transform={`translate(0 ${175 + index * 245})`}>
          <path d="M32 0H47" stroke={team === 'Spain' ? '#f0c353' : '#508dff'} strokeWidth="20" />
          <path d="M47 0H62" stroke={team === 'Spain' ? '#f0494a' : '#af335f'} strokeWidth="20" />
          <text x="74" y="8" fontSize="24" fontWeight="700">{es ? teamEs(team) : team}</text>
          <text x="688" y="8" fontSize="22" textAnchor="end" fill="#ffe090">{count} {es ? 'títulos' : 'titles'}</text>
          <path d="M32 132H688" stroke="#526580" strokeWidth="3" />
          {trophies.map(({ seasons, title }, i) => {
            const width = 656 / trophies.length;
            const size = Math.min(72, width / seasons.length);
            return (
              <g key={title} transform={`translate(${32 + width * (i + .5)} 0)`}>
                {seasons.map((period, j) => (
                  <g key={period} transform={`translate(${size * (j - seasons.length / 2)} ${130 - size * 76 / 64}) scale(${size / 64})`}>
                    <Cup title={title} display="poster" />
                  </g>
                ))}
                <text y="166" fontSize="20" textAnchor="middle" fontWeight="650">{es ? competitionEs(title) : title}</text>
                <text y="194" fontSize="16" textAnchor="middle" fill="#bac9e3">{seasons.join(' · ')}</text>
              </g>
            );
          })}
        </g>
      ))}
      <path d="M32 652H688" stroke="#324469" />
      <text x="32" y="694" fontSize="17" fill="#bac9e3">FC Barcelona · FIFA · UEFA</text>
      <text x="688" y="694" fontSize="18" fontWeight="650" textAnchor="end">yamalverse.com</text>
    </>
  );
}

export default function TrophyCabinet({ locale, summary }: { locale: Locale; summary: string }) {
  const [open, setOpen] = useState(false);
  const es = locale === 'es';
  const url = shareUrl(es ? '/es/palmares' : '/honours', new URLSearchParams());
  return (
    <section aria-labelledby="trophy-cabinet" className="mt-5 mb-7 overflow-hidden rounded-xl border border-white/10 bg-slate-950/60 sm:mb-9">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3 py-2 sm:px-5">
        <h2 id="trophy-cabinet" className="font-semibold text-white">{es ? 'Vitrina' : 'Trophy cabinet'}</h2>
        <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-amber-100 px-3 text-sm font-semibold text-slate-950 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200">
          <Share2 aria-hidden="true" className="size-4" /> {es ? 'Compartir vitrina' : 'Share cabinet'}
        </button>
      </div>
      <dl className="grid grid-cols-1 divide-y divide-white/10 md:grid-cols-[3fr_2fr] md:divide-x md:divide-y-0">
        {shelves.map(({ team, trophies, count }) => (
          <div key={team} className="grid grid-cols-[1fr_auto] px-3 py-4 sm:px-5 sm:py-5 md:row-span-5 md:grid-rows-subgrid">
            <dt className="flex items-center gap-2 font-semibold text-white">
              <TeamCrest team={team} size={26} /> {es ? teamEs(team) : team}
            </dt>
            <dd className="flex items-baseline gap-1.5 text-sm text-slate-300">
              <strong className="text-2xl font-semibold tabular-nums text-amber-100">{count}</strong>
              {es ? 'títulos' : 'titles'}
            </dd>
            <dd className="col-span-full md:row-span-4 md:grid md:grid-rows-subgrid">
              <ul className={`grid grid-cols-2 text-center md:row-span-4 md:grid-rows-subgrid ${trophies.length === 3 ? 'min-[30rem]:grid-cols-3 max-[30rem]:[&>li:first-child]:col-span-full' : ''}`}>
                {trophies.map(({ title, seasons }) => (
                  <li key={title} className="row-span-4 grid min-w-0 grid-rows-subgrid">
                    <span aria-hidden="true" className="mt-3 flex h-14 items-end justify-center border-b border-slate-400/60 px-1 lg:h-16">
                      {seasons.map(period => (
                        <svg key={period} viewBox="0 0 64 76" className="h-auto w-11 min-w-0 lg:w-12">
                          <Cup title={title} display="page" />
                        </svg>
                      ))}
                    </span>
                    <strong className="mt-2 px-1 text-sm font-semibold text-balance text-white">
                      {es ? competitionEs(title) : title}
                    </strong>
                    <span className="mt-0.5 px-1 text-xs text-balance text-slate-300">
                      {competitionClues[title]?.[locale]}
                    </span>
                    <span className="mt-1.5 flex flex-wrap justify-center gap-x-2 text-xs font-medium text-amber-100 tabular-nums">
                      {seasons.map(period => <span key={period}>{period}</span>)}
                    </span>
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        ))}
      </dl>
      <svg width="0" height="0" aria-hidden="true" className="absolute"><Metals display="page" /></svg>
      <Link href={es ? '/es/finales' : '/finals'} className="flex min-h-11 items-center border-t border-white/10 px-3 text-sm text-indigo-200 hover:underline sm:px-5">
        {es ? 'Ver su rendimiento en finales' : 'Stats in finals'} →
      </Link>
      {open ? (
        <ShareChartDialog locale={locale} filename="lamine-yamal-trophy-cabinet.png" title={summary}
          text={summary + ' ' + url} post={{ caption: summary, url }} close={() => setOpen(false)}>
          <CabinetPoster es={es} />
        </ShareChartDialog>
      ) : null}
    </section>
  );
}
