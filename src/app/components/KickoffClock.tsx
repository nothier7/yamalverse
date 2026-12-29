'use client';

import { CalendarPlus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { calendarFile, countdown } from '../lib/kickoff';
import type { Fixture } from '../lib/matchday';
import { languageTag, type SiteLanguage } from '../lib/siteLanguages';

const copy = {
  en: ['Your time', 'Add to calendar', 'Scheduled kickoff has passed', 'd'],
  es: ['Tu hora', 'Añadir al calendario', 'Ya pasó la hora de inicio prevista', 'd'],
  fr: ['Heure locale', 'Ajouter au calendrier', 'Heure de coup d’envoi dépassée', 'j'],
  pt: ['Seu horário', 'Adicionar ao calendário', 'O horário previsto já passou', 'd'],
  ca: ['Hora local', 'Afegeix al calendari', 'Ja ha passat l’hora prevista', 'd'],
};

export default function KickoffClock({ fixture, lang, title, initial, reminder }: {
  fixture: Fixture; lang: SiteLanguage; title: string; initial: number; reminder?: string;
}) {
  const router = useRouter();
  const [clock, setClock] = useState<number | null>(null);
  const lastRefresh = useRef(initial);
  const followUntil = useRef(0);
  const start = Date.parse(fixture.kickoff);
  const [local, calendar, elapsed, unit] = copy[lang];
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    lastRefresh.current = Math.max(lastRefresh.current, initial);
    function tick() {
      clearTimeout(timer);
      if (document.hidden) return;
      const now = Date.now();
      setClock(now);
      // Keep an open tab current through the post-match import,
      // even after the schedule rolls over to the following fixture.
      const atKickoff = now >= start && lastRefresh.current < start;
      if (atKickoff) followUntil.current = start + 3 * 3600_000;
      if (now > start + 24 * 3600_000) return;
      const inWindow = now >= start - 4 * 3600_000 || now < followUntil.current;
      if (atKickoff || (inWindow && now - lastRefresh.current >= 300_000)) {
        lastRefresh.current = now;
        router.refresh();
      }
      timer = setTimeout(tick, now < start ? (start - now) % 60000 || 60000 : 60000);
    }
    tick();
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [start, initial, router]);

  function save() {
    const ics = calendarFile(fixture, title, Date.now(), lang);
    if (!ics) return;
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'yamalverse-' + fixture.id + '.ics';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  const left = countdown(start, clock ?? initial);
  if (!left) return <p className="py-2 text-sm text-slate-300">{elapsed}</p>;
  const time = clock === null ? null : new Date(start).toLocaleString(languageTag[lang], {
    weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'short',
  });
  return <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 border-t border-white/10 text-xs">
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 py-2">
      <span role="timer" className="font-semibold tabular-nums text-blue-200">
        {clock === null && process.env.NEXT_PUBLIC_HOSTING_PLATFORM === 'cloudflare'
          ? null
          : <>{left.days > 0 && left.days + unit + ' '}{left.hours}h {left.minutes}m</>}
      </span>
      {time && <span className="text-slate-300">{local} · {time}</span>}
    </span>
    <button className="inline-flex min-h-10 items-center gap-1.5 font-medium text-indigo-200 hover:underline" onClick={save}>
      <CalendarPlus size={15} aria-hidden/>
      <span className="text-left">{calendar}
        {reminder && <span className="block text-xs font-normal text-slate-300">{reminder}</span>}
      </span>
    </button>
  </div>;
}
