import type { CSSProperties } from 'react';
import { ageLabel } from '../lib/careerRace';
import { cutoff, labels, names, teams } from '../lib/careerRaceLabels';
import { plot, previewPlot } from '../lib/comparisonPreview';
import type { ChartProps } from './Timeline';

const ink = '#0e1431';
const secondary = '#c2cfea';
const row: CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center' };
const strong: CSSProperties = { display: 'flex', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1 };
const tick: CSSProperties = { position: 'absolute', display: 'flex', height: 32, alignItems: 'center' };

function chart({ race, score, stat, locale }: ChartProps) {
  const { ticks, levels, paths } = previewPlot(race, score, stat);
  const { left, right, top, bottom } = plot;
  return <div style={{ display: 'flex', width: 700, height: 392, color: secondary, fontSize: 22 }}>
    <svg width="700" height="392" viewBox="0 0 700 392">
      {levels.map(level => <path key={level.value} d={'M' + left + ' ' + level.y + 'H' + right}
        stroke="#344568" strokeWidth="2" />)}
      {ticks.map(t => <path key={t.value} d={'M' + t.x + ' ' + top + 'V' + bottom}
        stroke="#344568" strokeWidth="1.5" strokeDasharray="5 8" />)}
      {paths.map(({ player, d }) => <path key={player} d={d} stroke={labels[player].color}
        strokeWidth="5" fill="none" strokeLinejoin="round" />)}
      {paths.map(({ player, end }) => end && <circle key={player} cx={right} cy={end.y}
        r={end.radius} fill={labels[player].color} stroke={ink} strokeWidth="3" />)}
    </svg>
    {levels.map(level => <div key={level.value} style={{ ...tick, top: level.y - 16, left: -10, width: 46,
      justifyContent: 'flex-end' }}>{level.value}</div>)}
    {ticks.map(t => <div key={t.value} style={{ ...tick, top: bottom + 18, left: t.x - 35, width: 70,
      justifyContent: 'center' }}>{t.value}{race.mode === 'age' ? (locale === 'es' ? ' a' : 'y') : ''}</div>)}
  </div>;
}

export function comparisonPoster(props: ChartProps) {
  const { race, score, stat, locale } = props;
  const es = locale === 'es';
  const trio = race.rival === 'both';
  const sources = ['Yamalverse'];
  if (race.rival !== 'ronaldo') sources.push('messi-stats');
  if (race.rival !== 'messi') sources.push('Messi vs Ronaldo');
  sources.push('RSSSF');
  return <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: 1200,
    height: 630, padding: '35px 52px 28px', fontFamily: 'Geist', fontWeight: 500, color: 'white', backgroundColor: ink }}>
    <div style={{ ...row, alignItems: 'flex-start' }}>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ ...strong, fontSize: 57 }}>{names[locale][stat]}</div>
        <div style={{ display: 'flex', marginTop: 11, color: secondary, fontSize: 31 }}>
          {cutoff(race.mode, score.at, locale)} · {teams(locale, race.rival)[race.team]}
        </div>
      </div>
      <div style={{ ...strong, marginTop: 10, fontSize: 33 }}>yamalverse.com</div>
    </div>
    <div style={row}>
      {chart(props)}
      <div style={{ display: 'flex', width: 357, flexDirection: 'column' }}>
        {score.entries.map(({ player, line }, i) => {
          const { color, first, name } = labels[player];
          const context = race.mode === 'games' && line.age !== undefined
            ? ageLabel(line.age, locale, player)
            : line.games + (es ? line.games === 1 ? ' partido' : ' partidos' : line.games === 1 ? ' game' : ' games');
          return <div key={player} style={{ ...row, height: trio ? 119 : 144,
            borderTop: i ? '2px solid #344568' : 'none' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ ...strong, fontSize: 25, color }}>{first} {name}</div>
              <div style={{ display: 'flex', fontSize: 22, color: secondary, marginTop: 9 }}>{context}</div>
            </div>
            <div style={{ ...strong, fontSize: 66, color }}>{line[stat] ?? '—'}</div>
          </div>;
        })}
      </div>
    </div>
    <div style={{ ...row, borderTop: '2px solid #344568', paddingTop: 17, color: secondary, fontSize: 20 }}>
      <div style={{ display: 'flex' }}>{es ? 'Fuentes: ' : 'Sources: '}{sources.join(' · ')}</div>
      <div style={{ display: 'flex' }}>{es ? 'Asistencias según el criterio de Opta' : 'Assists follow Opta’s definition'}</div>
    </div>
  </div>;
}
