import type { CSSProperties } from 'react';
import { getTeamInitials } from '../../components/teamCrests';
import { dateEs, type Locale } from '../../lib/locale';
import { formatMatchDate } from '../../lib/matchSummary';
import { gameLabels, metricName, metricText, tournamentName, type Timeline } from '../../lib/uefaTimeline';

const muted = '#b9c9e9';
const gold = '#ffda78';
const blue = '#8bdcff';
const line = '1px solid #354773';
const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const bold: CSSProperties = { display: 'flex', fontWeight: 800, lineHeight: 1.08, letterSpacing: '-0.03em' };

function opponent(src: string | null, name: string | null) {
  return src
    // eslint-disable-next-line @next/next/no-img-element -- Embedded image used by ImageResponse.
    ? <img width={42} height={42} src={src} style={{ objectFit: 'contain' }} alt="" />
    : <span style={{ ...bold, fontSize: 22, height: 42 }}>{getTeamInitials(name)}</span>;
}

export function uefaPoster(view: Timeline, locale: Locale, square: boolean, crests: (string | null)[]) {
  const { game, index, run, metric, values, heights } = view;
  const es = locale === 'es';
  const { team, score, stage, opponent: rival } = gameLabels(game, locale);
  const { match, report } = game;
  const width = 1104;
  const step = width / run.games.length;
  const range = square ? 170 : 96;
  const graphHeight = range + 64;
  const y = (h: number) => 44 + (1 - h) * range;
  const x = (i: number) => (i + .5) * step;
  const stats = [
    [es ? 'Minutos' : 'Minutes', match.minutes ?? '–'], [es ? 'Goles' : 'Goals', match.goals ?? '–'],
    [es ? 'Asistencias' : 'Assists', match.assists ?? '–'],
    [metricName('rating', locale), metricText(game.rating, 'rating', locale)],
    [es ? 'Pases' : 'Passing', report ? report.passing.completed + '/' + report.passing.attempted : '–'],
    [metricName('speed', locale), metricText(report?.speed ?? null, 'speed', locale, true)],
    [metricName('distance', locale), metricText(report?.distance ?? null, 'distance', locale, true)],
    [metricName('sprints', locale), report?.sprints ?? '–'],
  ];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', backgroundColor: '#0c1330',
      color: 'white', fontFamily: 'Geist', fontWeight: 500, padding: square ? '54px 48px' : '32px 48px' }}>
      <div style={{ ...row, fontSize: square ? 34 : 27 }}>
        <div style={{ ...bold, color: blue }}>{tournamentName(run, locale)}</div>
        <div style={bold}>yamalverse.com</div>
      </div>
      <div style={{ ...row, marginTop: square ? 46 : 22 }}>
        <div style={{ ...bold, fontSize: square ? 84 : 72 }}>Lamine Yamal</div>
        <div style={{ ...bold, color: gold, fontSize: square ? 62 : 52 }}>{metricText(values[index], metric, locale, true)}</div>
      </div>
      <div style={{ ...row, marginTop: 8, fontSize: square ? 32 : 27 }}>
        <div style={bold}>{team} {score} {rival}</div>
        <div style={{ ...bold, color: muted }}>{metricName(metric, locale)}</div>
      </div>
      <div style={{ display: 'flex', marginTop: 6, fontSize: square ? 26 : 21, color: muted }}>
        {stage} · {es ? dateEs(match.date, 'full') : formatMatchDate(match.date, 'full')}
      </div>
      <div style={{ display: 'flex', position: 'relative', width, height: graphHeight + 106, marginTop: square ? 44 : 16, borderTop: line, borderBottom: line }}>
        <svg viewBox={'0 0 ' + width + ' ' + graphHeight} width={width} height={graphHeight} style={{ position: 'absolute', left: 0, top: 0 }}>
          {[0, .5, 1].map(h => <line key={h} x1={0} x2={width} y1={y(h)} y2={y(h)} stroke="#283955" strokeWidth={2} />)}
          {heights.map((h, i) => {
            const prev = heights[i - 1];
            return h !== null && prev != null && <line key={i} x1={x(i - 1)} y1={y(prev)} x2={x(i)} y2={y(h)} stroke={blue} strokeWidth={4} />;
          })}
        </svg>
        {run.games.map((item, i) => {
          const selected = i === index;
          const h = heights[i];
          const color = selected ? gold : blue;
          const top = y(h ?? .5);
          return <div key={item.match.id} style={{ display: 'flex', position: 'relative', flexDirection: 'column',
            alignItems: 'center', width: step, backgroundColor: selected ? 'rgba(255,218,120,.09)' : 'transparent',
            borderBottom: selected ? '4px solid ' + gold : 'none' }}>
            <div style={{ ...bold, color: selected ? gold : 'white', position: 'absolute', top: top - 38, fontSize: step < 100 ? 22 : 25 }}>
              {metricText(values[i], metric, locale)}
            </div>
            {h !== null && <div style={{ position: 'absolute', top: top - 9, width: 18, height: 18, borderRadius: 9, backgroundColor: color, border: '3px solid #0c1330' }} />}
            <div style={{ display: 'flex', marginTop: graphHeight }}>{opponent(crests[i], item.match.opponent)}</div>
            <div style={{ ...bold, color: selected ? gold : 'white', marginTop: 10, fontSize: 23 }}>{gameLabels(item, locale).score}</div>
          </div>;
        })}
      </div>
      {square && <div style={{ display: 'flex', flex: 1, alignContent: 'space-around', flexWrap: 'wrap', padding: '36px 0' }}>
        {stats.map(([key, value]) => <div key={key} style={{ display: 'flex', flexDirection: 'column', width: '25%' }}>
          <div style={{ display: 'flex', color: muted, fontSize: 27 }}>{key}</div>
          <div style={{ ...bold, fontSize: 44, marginTop: 6 }}>{value}</div>
        </div>)}
      </div>}
      <div style={{ ...row, marginTop: 'auto', color: muted, fontSize: square ? 24 : 21 }}>
        <div style={{ display: 'flex' }}>{team}{es ? ' primero en el marcador' : '’s score first'}</div>
        <div style={{ display: 'flex' }}>{es ? 'Valoraciones: Sofascore · Datos físicos y pases: UEFA' : 'Ratings: Sofascore · Running & passing: UEFA'}</div>
      </div>
    </div>
  );
}
