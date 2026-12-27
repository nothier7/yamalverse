import { validEventId, type Fixture } from './matchday.ts';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';
import { SITE_ORIGIN } from './siteOrigin.ts';

export const calendarSource = '?utm_source=calendar&utm_medium=reminder';

export function fixtureHref(id: string, lang: SiteLanguage) {
  return (localizedPath('/calendar', lang) ?? '/calendar') + '/' + id;
}

export function countdown(kickoff: number, now: number) {
  const minutes = Math.ceil((kickoff - now) / 60_000);
  if (minutes <= 0) return null;
  return { days: Math.floor(minutes / 1440), hours: Math.floor(minutes / 60) % 24, minutes: minutes % 60 };
}

const timestamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

// Calendar clients unfold at CRLF + space. Never split a UTF-8 character.
function calendarText(key: string, text: string) {
  const encoder = new TextEncoder();
  let line = key + ':', length = line.length;
  for (const char of text.replace(/\\/g, '\\\\').replace(/[\r\n]+/g, ' ').replace(/[,;]/g, '\\$&')) {
    const size = encoder.encode(char).length;
    if (length + size > 75) {
      line += '\r\n ';
      length = 1;
    }
    line += char;
    length += size;
  }
  return line;
}

export function calendarFile(fixture: Fixture, title: string, now: number, lang: SiteLanguage = 'en') {
  const start = Date.parse(fixture.kickoff);
  if (!fixture.timed || !validEventId(fixture.id) || !Number.isFinite(start) || start <= now) return null;
  const url = SITE_ORIGIN + fixtureHref(fixture.id, lang) + calendarSource;
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Yamalverse//Matchday//EN', 'BEGIN:VEVENT',
    'UID:fixture-' + fixture.id + '@yamalverse.com', 'DTSTAMP:' + timestamp(now),
    'DTSTART:' + timestamp(start), 'DURATION:PT2H', calendarText('SUMMARY', title),
    calendarText('URL', url), calendarText('DESCRIPTION', 'Yamalverse · ' + url),
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT15M', calendarText('DESCRIPTION', title),
    'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}
