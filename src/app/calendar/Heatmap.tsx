'use client';

import { useRef, useState } from 'react';
import { teamName } from '../lib/footballNames';
import { calendarLevel, calendarMonths, calendarScale, type CalendarMatch, type CalendarStat } from '../lib/performanceCalendar';
import { languageTag, type SiteLanguage } from '../lib/siteLanguages';
import { gameDate } from '../localizedGames/matchText';
import { labels } from './labels';
import MatchDialog from './MatchDialog';

const shades = {
  off: 'bg-[#131f37] text-[#8998b1]',
  missing: 'bg-[repeating-linear-gradient(135deg,#29283e_0_4px,#493753_4px_6px)] text-amber-100 ring-1 ring-inset ring-amber-300',
  0: 'bg-[#51658d] text-white',
  1: 'bg-[#4099c0] text-[#060a1c]',
  2: 'bg-[#38d1c0] text-[#05142a]',
  3: 'bg-[#adffca] text-[#061b2d]',
};

function Legend({ stat, lang }: { stat: CalendarStat; lang: SiteLanguage }) {
  const t = labels[lang];
  const [first, second, third] = calendarScale[stat];
  const range = (low: number, high: number) => {
    if (stat === 'rating') return low + ' – < ' + high;
    return low === high - 1 ? String(low) : low + '–' + (high - 1);
  };
  const captions = { off: t.noGame, missing: t.missing, 0: stat === 'ga' ? '0' : '< ' + first,
    1: range(first, second), 2: range(second, third), 3: third + '+' };
  return <div className="flex flex-wrap items-center justify-between gap-3 pb-5 text-xs text-slate-300">
    <ul aria-label={t[stat]} className="flex flex-wrap gap-x-4 gap-y-2 tabular-nums">
      {(['off', 'missing', 0, 1, 2, 3] as const).map(level => (
        <li key={level} className="flex items-center gap-1.5">
          <span aria-hidden className={'size-3.5 rounded-[3px] ' + shades[level] + (level === 'off' ? ' ring-1 ring-slate-500' : '')} />
          {captions[level]}
        </li>
      ))}
    </ul>
    <p>{t.open}</p>
  </div>;
}

export default function Heatmap({ matches, lang, stat, year }: {
  matches: CalendarMatch[]; lang: SiteLanguage; stat: CalendarStat; year: number;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, select] = useState(matches.length - 1);
  const locale = languageTag[lang];
  const month = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' });
  const shortMonth = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' });
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' });
  const weekdays = Array.from({ length: 7 }, (_, i) => weekday.format(Date.UTC(2024, 0, i + 1)).slice(0, 2));
  const number = new Intl.NumberFormat(locale, { minimumFractionDigits: stat === 'rating' ? 1 : 0 });
  const months = calendarMonths(year, matches);
  const t = labels[lang];
  return <>
    <Legend lang={lang} stat={stat} />
    <nav aria-label={String(year)} className="mb-4 grid grid-cols-6 gap-1 sm:grid-cols-12 min-[820px]:hidden">
      {months.map(({ first, count }) => (
        <a href={'#month-' + first.getUTCMonth()} key={first.getUTCMonth()}
          aria-label={month.format(first) + ' · ' + t.matches + ': ' + count}
          className="grid min-h-10 place-items-center rounded-md bg-slate-800 text-xs font-medium text-slate-100 hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-teal-200">
          {shortMonth.format(first)}
        </a>
      ))}
    </nav>
    <div data-fixtures={matches.length} className="grid gap-x-6 gap-y-7 min-[540px]:grid-cols-2 min-[820px]:grid-cols-3 min-[1080px]:grid-cols-4">
      {months.map(({ first, offset, days, count }) => (
        <section key={first.getUTCMonth()} id={'month-' + first.getUTCMonth()} tabIndex={-1}
          className="min-w-0 scroll-mt-20 border-t border-slate-700 pt-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-200">
          <header className="mb-3 flex items-baseline justify-between">
            <h2 className="text-base font-semibold text-white first-letter:uppercase">{month.format(first)}</h2>
            <p className="text-xs tabular-nums text-slate-300">{t.matches} · {count}</p>
          </header>
          <div className="grid grid-cols-7 gap-1 text-center text-xs tabular-nums">
            {weekdays.map(label => <span key={label} aria-hidden className="mb-1 text-[11px] font-medium text-slate-400">{label}</span>)}
            {days.map(({ day, games }) => {
              const style = day === 1 ? { gridColumnStart: offset + 1 } : undefined;
              const cell = 'grid min-h-7 place-items-center rounded-[5px] max-[539px]:min-h-10 ';
              if (!games.length) return <span key={day} style={style} aria-hidden className={cell + shades.off}>{day}</span>;
              return <div key={day} style={style} className="grid gap-1">
                {games.map(match => {
                  const value = match[stat];
                  const description = [gameDate(match.date, lang, true), teamName(match.team, lang) + ' – ' + teamName(match.opponent, lang),
                    t[stat] + ': ' + (value === null ? t.missing : number.format(value))].join(' · ');
                  return <button key={match.id} type="button" id={'calendar-match-' + match.id} data-match-id={match.id} aria-haspopup="dialog"
                    title={description} aria-label={description}
                    className={cell + shades[calendarLevel(stat, value)] + ' scroll-mt-20 cursor-pointer font-bold hover:outline-2 hover:outline-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white'}
                    onKeyDown={event => {
                      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
                      const index = matches.indexOf(match);
                      let target;
                      switch (event.key) {
                        case 'ArrowLeft': target = matches[index - 1]; break;
                        case 'ArrowRight': target = matches[index + 1]; break;
                        case 'Home': target = matches[0]; break;
                        case 'End': target = matches.at(-1); break;
                        default: return;
                      }
                      event.preventDefault();
                      if (target) document.getElementById('calendar-match-' + target.id)?.focus();
                    }}
                    onClick={() => {
                      select(matches.indexOf(match));
                      dialog.current?.showModal();
                    }}>{day}</button>;
                })}
              </div>;
            })}
          </div>
        </section>
      ))}
    </div>
    <MatchDialog dialog={dialog} matches={matches} index={selected} select={select} lang={lang} />
  </>;
}
