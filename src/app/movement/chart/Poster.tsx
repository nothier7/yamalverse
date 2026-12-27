import type { CSSProperties } from 'react';
import { cupGames, type Movement } from '../../lib/movement';
import type { SiteLanguage } from '../../lib/siteLanguages';
import labels, { context } from '../labels';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const col: CSSProperties = { display: 'flex', flexDirection: 'column' };
const bold: CSSProperties = { display: 'flex', fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1.08 };
const rule = '1px solid #334365';
const muted = '#c1cfe9';
const blue = '#7dd3fc';
const gold = '#ffe08a';

function printBars(title: string, series: { name: string; count: number }[], total: number, fill: string) {
  return <div style={{ ...col, width: 504 }}>
    <div style={{ ...bold, fontSize: 29, marginBottom: 10 }}>{title}</div>
    {series.map(({ name, count }) => <div key={name} style={{ ...row, height: 58, borderBottom: rule, fontSize: 22 }}>
      <span style={{ display: 'flex', width: 242 }}>{name}</span>
      <div style={{ display: 'flex', height: 10, width: 194, backgroundColor: '#253762' }}>
        {count > 0 && <div style={{ display: 'flex', width: 194 * count / total, height: 10, backgroundColor: fill }} />}
      </div>
      <span style={{ ...bold, width: 56, fontSize: 26, justifyContent: 'flex-end' }}>{count}</span>
    </div>)}
  </div>;
}

export function movementPoster(data: Movement, locale: SiteLanguage, square: boolean) {
  const t = labels[locale];
  const fraction = Math.round(data.received * 100 / data.total) + '%';
  const ceiling = Math.max(...cupGames.map(g => g.offers.total));
  const height = square ? 244 : 196;
  return <div style={{ ...col, height: '100%', width: '100%', fontFamily: 'Geist', fontWeight: 500,
    padding: '40px 56px', backgroundColor: '#0b1333', color: '#fff' }}>
    <div style={{ ...row, paddingBottom: 20, borderBottom: rule, fontSize: 30 }}>
      <span style={{ ...bold, color: blue }}>Lamine Yamal</span>
      <span style={bold}>{t.cup}</span>
    </div>
    <div style={{ ...row, marginTop: square ? 44 : 34, marginBottom: square ? 54 : 30 }}>
      <div style={{ ...col, width: 380 }}>
        <div style={{ ...bold, fontSize: 33, color: gold }}>{context(data, locale)}</div>
        <div style={{ ...row, justifyContent: 'flex-start', alignItems: 'baseline', marginTop: 18 }}>
          <div style={{ ...bold, color: blue, fontSize: 100 }}>{data.received}</div>
          <div style={{ ...bold, fontSize: 78, color: muted }}>/{data.total}</div>
        </div>
        <div style={{ display: 'flex', color: muted, fontSize: 25 }}>{t.found} · {fraction}</div>
        <div style={{ ...bold, marginTop: 38, fontSize: 44 }}>{data.completed} / {data.attempted}</div>
        <div style={{ display: 'flex', marginTop: 6, color: muted, fontSize: 25 }}>{t.breaks}</div>
      </div>
      <div style={{ ...col, width: 662 }}>
        <div style={{ ...row, justifyContent: 'flex-start', fontSize: 22, marginBottom: 22 }}>
          <div style={{ display: 'flex', marginRight: 10, backgroundColor: '#647aa5', width: 18, height: 18 }} />
          <span style={{ display: 'flex', marginRight: 26 }}>{t.offers}</span>
          <div style={{ display: 'flex', marginRight: 10, backgroundColor: blue, width: 18, height: 18 }} />
          <span>{t.found}</span>
        </div>
        <div style={{ ...row, borderBottom: rule }}>
          {cupGames.map(g => {
            const selected = data.game?.id === g.id;
            return <div key={g.id} style={{ ...col, width: 76, alignItems: 'center', opacity: !data.game || selected ? 1 : 0.62 }}>
              <div style={{ ...col, height: height + 36, justifyContent: 'flex-end', alignItems: 'center' }}>
                <span style={{ ...bold, fontSize: 24, marginBottom: 6 }}>{g.offers.total}</span>
                <div style={{ ...col, height: height * g.offers.total / ceiling, width: 50, borderRadius: '5px 5px 0 0', backgroundColor: '#647aa5', justifyContent: 'flex-end' }}>
                  <div style={{ ...bold, color: '#07142b', justifyContent: 'center', fontSize: 21, paddingTop: 2,
                    backgroundColor: blue, height: height * g.offers.received / ceiling }}>{g.offers.received}</div>
                </div>
              </div>
              <div style={{ ...bold, fontSize: 22, height: 48, alignItems: 'center', color: selected ? gold : '#fff',
                borderBottom: selected ? '4px solid ' + gold : '4px solid transparent' }}>{g.code}</div>
            </div>;
          })}
        </div>
      </div>
    </div>
    {square && <div style={{ ...row, alignItems: 'flex-start', borderTop: rule, paddingTop: 40 }}>
      {printBars(t.moves, data.moves.map(m => ({ name: t[m.key], count: m.count })), data.total, blue)}
      <div style={{ ...col }}>
        {printBars(t.types, data.deliveries.map(m => ({ name: t[m.key], count: m.count })), data.attempted, gold)}
        <div style={{ display: 'flex', height: 22 }} />
        {printBars(t.paths, data.directions.map(m => ({ name: t[m.key], count: m.count })), data.attempted, gold)}
      </div>
    </div>}
    <div style={{ ...row, borderTop: rule, marginTop: 'auto', paddingTop: 20, fontSize: 24 }}>
      <span style={{ color: muted }}>{t.sources}</span>
      <span style={bold}>yamalverse.com/movement</span>
    </div>
  </div>;
}
