import type { CSSProperties } from 'react';
import { ageLabel } from '../lib/careerRace';
import { copy } from './copy';
import { cutoff, gameCount, labels, names, teams, yearSuffix } from '../lib/careerRaceLabels';
import { plot, previewPlot } from '../lib/comparisonPreview';
import type { ChartProps } from './Timeline';

import { chartColors as c } from '../lib/chartColors';
import { playerStyle, raceStandings } from '../lib/raceGraphic';
const row: CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center' };
const strong: CSSProperties = { display: 'flex', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1 };
const tick: CSSProperties = { position: 'absolute', display: 'flex', height: 32, alignItems: 'center' };

function chart({ race, score, stat, locale }: ChartProps) {
  const { ticks, levels, paths } = previewPlot(race, score, stat);
  const { left, right, top, bottom } = plot;
  return <div style={{ display: 'flex', width: 700, height: 392, color: c.muted, fontSize: 22 }}>
    <svg width="700" height="392" viewBox="0 0 700 392">
      {levels.map(level => <path key={level.value} d={'M' + left + ' ' + level.y + 'H' + right}
        stroke={level.value ? c.grid : c.axis} strokeWidth="2" />)}
      {ticks.map(t => <path key={t.value} d={'M' + t.x + ' ' + top + 'V' + bottom}
        stroke={c.grid} strokeWidth="1.5" strokeDasharray="5 8" />)}
      {paths.map(({ player, d }) => <path key={player} d={d} stroke={playerStyle[player].color} strokeDasharray={playerStyle[player].dash}
        strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
      {paths.map(({ player, end }) => end && <circle key={player} cx={right} cy={end.y}
        r={end.radius} fill={playerStyle[player].color} stroke={c.sheet} strokeWidth="3" />)}
    </svg>
    {levels.map(level => <div key={level.value} style={{ ...tick, top: level.y - 16, left: -10, width: 46,
      justifyContent: 'flex-end' }}>{level.value}</div>)}
    {ticks.map(t => <div key={t.value} style={{ ...tick, top: bottom + 18, left: t.x - 35, width: 70,
      justifyContent: 'center' }}>{t.value}{race.mode === 'age' ? yearSuffix[locale] : ''}</div>)}
  </div>;
}

export function comparisonPoster(props: ChartProps) {
  const { race, score, stat, locale } = props;
  const t = copy[locale];
  const trio = race.rival === 'both';
  const sources = ['Yamalverse'];
  if (race.rival !== 'ronaldo') sources.push('messi-stats');
  if (race.rival !== 'messi') sources.push('Messi vs Ronaldo');
  sources.push('RSSSF');
  return <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: 1200,
    height: 630, paddingBottom: 24, fontFamily: 'Geist', fontWeight: 500, color: c.title, backgroundColor: c.sheet }}>
    <div style={{ ...row, alignItems: 'flex-start', backgroundColor: c.header, padding: '25px 48px' }}>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ ...strong, fontSize: 51 }}>{names[locale][stat]}</div>
        <div style={{ display: 'flex', marginTop: 11, color: '#d0ddf3', fontSize: 28 }}>
          {cutoff(race.mode, score.at, locale)} · {teams(locale, race.rival)[race.team]}
        </div>
      </div>
      <div style={{ ...strong, alignItems: 'center', marginTop: 10, fontSize: 30 }}>
        <svg width="62" height="24" viewBox="0 0 62 24">
          <path d="M0 22L20 2H34L14 22Z" fill={c.gold}/>
          <path d="M22 22L42 2H56L36 22Z" fill="#699eff"/>
        </svg>
        yamalverse.com
      </div>
    </div>
    <div style={{ ...row, padding: '0 48px' }}>
      {chart(props)}
      <div style={{ display: 'flex', width: 357, flexDirection: 'column' }}>
        {raceStandings(score, stat).map(({ player, line, proportion }) => {
          const { first, name } = labels[player];
          const { color, dash } = playerStyle[player];
          const context = race.mode === 'games' && line.age !== undefined
            ? ageLabel(line.age, locale, player)
            : gameCount(line.games, locale);
          return <div key={player} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: trio ? 126 : 160 }}>
            <div style={row}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <div style={{ ...strong, fontSize: 25, color, alignItems: 'center' }}>
                  <svg width="40" height="12" viewBox="0 0 40 12">
                    <path d="M2 6h30" stroke={color} strokeWidth="4" strokeLinecap="round" strokeDasharray={dash}/>
                  </svg>
                  {first} {name}
                </div>
                <div style={{ display: 'flex', fontSize: 22, color: c.muted, marginTop: 9 }}>{context}</div>
              </div>
              <div style={{ ...strong, fontSize: 66, color }}>{line[stat] ?? '—'}</div>
            </div>
            {proportion !== null && <div style={{ display: 'flex', backgroundColor: c.grid, height: 7, marginTop: 14, borderRadius: 4 }}>
              {proportion > 0 && <div style={{ display: 'flex', width: 357 * proportion, backgroundColor: color, borderRadius: 4 }}/>}
            </div>}
          </div>;
        })}
      </div>
    </div>
    <div style={{ ...row, margin: '0 48px', borderTop: '2px solid ' + c.grid, paddingTop: 15, color: c.muted, fontSize: 18 }}>
      <div style={{ display: 'flex' }}>{t.sources} {sources.join(' · ')}</div>
      <div style={{ display: 'flex' }}>{t.opta}</div>
    </div>
  </div>;
}
