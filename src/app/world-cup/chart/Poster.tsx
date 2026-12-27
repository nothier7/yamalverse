import type { CSSProperties } from 'react';
import type { Locale } from '../../lib/locale';
import { gameLabels, type WorldCupRun } from '../../lib/worldCup';
import { getTeamInitials } from '../../components/teamCrests';

const gold = '#ffda78';
const muted = '#b9c9e9';
const ice = '#84dfff';
const line = '1px solid #344569';
const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const heavy: CSSProperties = { display: 'flex', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.08 };

function badge(src: string | null, name: string, size: number) {
  return src
    // eslint-disable-next-line @next/next/no-img-element -- embedded PNG for ImageResponse
    ? <img width={size} height={size} src={src} style={{ objectFit: 'contain' }} alt="" />
    : <span style={{ ...heavy, width: size, fontSize: size / 2.2 }}>{getTeamInitials(name)}</span>;
}

export function tournamentPoster(run: WorldCupRun, locale: Locale, square: boolean, crests: (string | null)[]) {
  const es = locale === 'es';
  const { games, year, totals, ratings, won } = run;
  const metrics = [
    [es ? 'Partidos' : 'Games', totals.appearances],
    [es ? 'Goles' : 'Goals', totals.goals], [es ? 'Asistencias' : 'Assists', totals.assists],
    [es ? 'Minutos' : 'Minutes', totals.minutes],
    [es ? 'Nota media' : 'Avg. rating', ratings.average?.toFixed(2).replace('.', es ? ',' : '.')],
  ];
  const country = es ? 'España' : 'Spain';
  const tournament = es ? 'Mundial ' + year : 'World Cup ' + year;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', backgroundColor: '#0c1330',
      color: 'white', fontFamily: 'Geist', fontWeight: 500, padding: square ? '52px 64px' : '36px 48px' }}>
      <div style={{ ...row, fontSize: square ? 32 : 26 }}>
        <div style={{ ...heavy, color: gold }}>{country} · {tournament}</div>
        <div style={heavy}>yamalverse.com</div>
      </div>
      <div style={{ ...row, marginTop: square ? 34 : 18 }}>
        <div style={{ ...heavy, fontSize: square ? 82 : 68 }}>Lamine Yamal</div>
        <div style={{ ...row, color: gold }}>
          {won && <div style={{ ...heavy, fontSize: 32, marginRight: 20 }}>{es ? 'Campeón' : 'Champion'}</div>}
          {badge(crests[0], country, square ? 88 : 72)}
        </div>
      </div>
      <div style={{ ...row, marginTop: square ? 40 : 22, padding: square ? '24px 0' : '18px 0', borderTop: line, borderBottom: line }}>
        {metrics.map(([label, value]) => <div key={label} style={{ display: 'flex', flexDirection: 'column', width: '19%' }}>
          <div style={{ display: 'flex', fontSize: square ? 25 : 21, color: muted }}>{label}</div>
          <div style={{ ...heavy, fontSize: square ? 58 : 46 }}>{value ?? '–'}</div>
        </div>)}
      </div>
      {square ? <div style={{ display: 'flex', flex: 1, flexDirection: 'column', marginTop: 16 }}>
        {games.map((game, i) => {
          const { opponent, stage, score, rating } = gameLabels(game, locale);
          const highlight = Boolean(game.match.goals);
          return <div key={game.match.id} style={{ ...row, flex: 1, borderBottom: line, fontSize: 26 }}>
            <div style={{ display: 'flex', width: 260, color: muted }}>{stage}</div>
            {badge(crests[i + 1], opponent, 42)}
            <div style={{ ...heavy, width: 215, fontSize: 28 }}>{opponent}</div>
            <div style={{ ...heavy, width: 92, fontSize: 31 }}>{score}</div>
            <div style={{ display: 'flex', width: 86, color: muted }}>{game.match.minutes ?? '–'}′</div>
            {run.peakSpeed !== null && <div style={{ display: 'flex', width: 140, fontSize: 23, color: muted }}>
              {game.moment?.fifa.topSpeed.toFixed(1).replace('.', es ? ',' : '.')} km/h
            </div>}
            <div style={{ ...heavy, width: 96, fontSize: 23, color: gold }}>{highlight ? game.match.goals + (es ? ' GOL' : ' GOAL') : ''}</div>
            <div style={{ ...heavy, color: ice, width: 70, justifyContent: 'flex-end', fontSize: 32 }}>{rating}</div>
          </div>;
        })}
      </div> :
        <div style={{ ...row, flex: 1 }}>
          {games.map((game, i) => {
            const { opponent, score, rating } = gameLabels(game, locale);
            const color = game.match.goals ? gold : ice;
            return <div key={game.match.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 108 }}>
              <div style={{ display: 'flex', height: 105, flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', marginBottom: 14 }}>
                <div style={{ ...heavy, fontSize: 32, color, marginBottom: 8 }}>{rating}</div>
                <div style={{ display: 'flex', backgroundColor: color, width: 10, height: Math.max(0, ((game.rating ?? 0) - 5) * 12), borderRadius: 4 }} />
              </div>
              {badge(crests[i + 1], opponent, 48)}
              <div style={{ ...heavy, marginTop: 9, fontSize: 26 }}>{score}</div>
            </div>;
          })}
        </div>}
      <div style={{ ...row, fontSize: 22, color: muted, marginTop: square ? 24 : 0 }}>
        <div>{square && run.peakSpeed !== null
          ? es ? 'Velocidad punta · FIFA' : 'Top speed · FIFA'
          : es ? 'Marcador de España primero' : 'Spain’s score first'}</div>
        <div>{es ? 'Valoraciones de Sofascore' : 'Sofascore ratings'}</div>
      </div>
    </div>
  );
}
