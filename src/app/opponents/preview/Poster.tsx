import type { HeadToHead } from '../../lib/headToHead';
import { teamEs, type Locale } from '../../lib/locale';
import type { OpponentProfile } from '../../lib/opponents';
import { opponentTimeline } from '../../lib/opponentTimeline';

const gold = '#ffce7a', sky = '#81dafa', grey = '#bccae0';
const col = { display: 'flex', flexDirection: 'column' } as const;
const row = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' } as const;

export function poster(profile: OpponentProfile, report: HeadToHead, locale: Locale, square: boolean) {
  const es = locale === 'es';
  const { appearances, goals, assists } = report.totals;
  const meetings = opponentTimeline(report.matches);
  const peak = Math.max(1, ...meetings.map(m => m.total ?? 0));
  const height = (square ? 480 : 155) / peak;
  const width = Math.min(80, 720 / meetings.length);
  const stats = [
    [es ? 'Partidos' : 'Matches', appearances, 'white'],
    [es ? 'Goles' : 'Goals', goals ?? '–', gold],
    [es ? 'Asistencias' : 'Assists', assists ?? '–', sky],
  ] as const;

  return <div style={{ ...col, width: '100%', height: '100%', padding: square ? 64 : 48, justifyContent: 'space-between',
    background: '#0b1330', color: 'white', fontFamily: 'Geist, GeistExt', fontWeight: 800 }}>
    <div style={{ fontSize: square ? 58 : 56 }}>{'Lamine Yamal vs ' + (es ? teamEs(profile.name) : profile.name)}</div>
    <div style={{ ...row }}>
      {stats.map(([label, value, color]) => <div key={label} style={{ display: 'flex', color, alignItems: 'center' }}>
        <span style={{ fontSize: square ? 90 : 64 }}>{value}</span>
        <span style={{ fontSize: square ? 34 : 28, marginLeft: 12 }}>{label}</span>
      </div>)}
    </div>
    <div style={{ ...row, alignItems: 'flex-end' }}>
      {meetings.map((m, i) => <div key={m.id} style={{ ...col, width: 100 / meetings.length + '%', alignItems: 'center' }}>
        <span style={{ fontSize: 30, marginBottom: 6 }}>{m.total ?? '–'}</span>
        {m.total !== null && !!m.assists && <div style={{ width, height: m.assists * height, background: sky }} />}
        {m.total !== null && !!m.goals && <div style={{ width, height: m.goals * height, background: gold }} />}
        <div style={{ display: 'flex', justifyContent: 'center', color: grey, borderTop: '2px solid #40547b',
          fontSize: 21, paddingTop: 15, width: '100%' }}>
          {i % Math.ceil(meetings.length / 15) === 0 ? m.date.slice(5, 7) + '/' + m.date.slice(2, 4) : '·'}
        </div>
      </div>)}
    </div>
    <div style={{ ...row, fontSize: 26 }}>
      <span style={{ color: grey }}>{es ? 'Goles + asistencias por partido' : 'Goals + assists by match'}</span>
      <span>yamalverse.com</span>
    </div>
  </div>;
}
