const club = 'https://www.fcbarcelona.com/en/news/';
const federation = 'https://rfef.es/es/noticias/';

// Context for senior team sheets, not senior appearances or medical absences.
const otherReports = [
  { date: '2023-05-04', reason: 'spainU17', dates: ['2023-05-14'],
    url: federation + 'convocatoria-de-la-sub-17-para-el-europeo-de-hungria' },
  { date: '2023-05-15', reason: 'spainU17', dates: ['2023-05-20','2023-05-23'],
    url: federation + 'oficial-convocatoria-definitiva-para-el-europeo-de-hungria' },
  { date: '2023-05-27', reason: 'spainU17', dates: ['2023-05-28'],
    url: federation + 'cronica-semifinales-y-al-mundial-por-la-puerta-grande' },
  { date: '2023-06-03', reason: 'reserves', dates: ['2023-06-04'],
    url: club + '3529109/barca-atletic-4-2-real-madrid-castilla-great-start-in-the-tie/amp' },
  { date: '2024-01-07', reason: 'suspension', dates: ['2024-01-07'],
    url: club + '3850298/first-copa-del-rey-squad-of-the-2324-season' },
  { date: '2024-01-17', reason: 'suspension', dates: ['2024-01-18'],
    url: club + '3859995/copa-del-rey-squad-announced/amp' },
  { date: '2026-01-20', reason: 'suspension', dates: ['2026-01-21'],
    url: club + '4436778/to-prague-without-ferran-torres-or-lamine-yamal-but-with-raphinha/featured' },
] as const;

// Only the listed team sheets are annotated. These are publication dates,
// not inferred injury onset, medical clearance or projected return dates.
export const injuryReports = [
  { date: '2023-10-09', reason: 'hip', dates: ['2023-10-12','2023-10-15'],
    url: club + '3731723/lamine-yamal-iliopsoas-muscle-injury-in-left-leg/featured' },
  { date: '2024-10-14', reason: 'hamstring', dates: ['2024-10-15'],
    url: club + '4148804/lamine-yamal-injury-news/featured' },
  { date: '2024-11-10', reason: 'ankle', dates: ['2024-11-10','2024-11-15','2024-11-18','2024-11-23','2024-11-26'],
    url: club + '4166512/lamine-yamal-injury-news' },
  { date: '2024-12-16', reason: 'ankle', dates: ['2024-12-21','2025-01-04'],
    url: club + '4186872/lamine-yamal-injury-news/amp' },
  { date: '2025-09-13', reason: 'groin', dates: ['2025-09-14','2025-09-18','2025-09-21','2025-09-25'],
    url: club + '4362185/lamine-yamal-injury-news' },
  { date: '2025-10-03', reason: 'groin', dates: ['2025-10-05','2025-10-11','2025-10-14'],
    url: club + '4375425/lamine-yamal-injury-news' },
  { date: '2025-11-11', reason: 'groin', dates: ['2025-11-15','2025-11-18'],
    url: federation + 'lamine-yamal-desconvocado-para-jugar-contra-georgia-y-turquia' },
  { date: '2026-04-23', reason: 'hamstring', dates: ['2026-04-25','2026-05-02','2026-05-10','2026-05-13','2026-05-17','2026-05-23'],
    url: club + '4491939/lamine-yamal-injury-update' },
  { date: '2026-06-03', reason: 'recovery', dates: ['2026-06-04','2026-06-08'],
    url: federation + 'luis-de-la-fuente-veo-ilusion-y-compromiso-en-el-equipo',
    followUp: federation + 'puebla-punto-de-encuentro-entre-dos-continentes' },
  { date: '2026-11-11', reason: 'knee', dates: ['2026-11-12'],
    url: federation + 'solo-existe-el-partido-de-manana' },
  { date: '2026-11-23', reason: 'knock', dates: ['2026-11-25'],
    url: 'https://www.fcbarcelona.com/en/football/first-team/news/4613043/lamine-yamal-availability-news' },
  { date: '2026-12-03', reason: 'hamstring', dates: ['2026-12-05','2026-12-08','2026-12-12','2026-12-15','2026-12-19'],
    url: club + '4618367/lamine-yamal-medical-update' },
] as const;
export const reports = [...otherReports, ...injuryReports];
export type AvailabilityNote = typeof reports[number];
export const noteByDate = new Map<string, AvailabilityNote>();
for (const note of reports) for (const date of note.dates) noteByDate.set(date, note);
