import type { CSSProperties } from 'react';
import type { Evolution } from '../../lib/shotEvolution';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { names } from '../../shot-map/labels';
import { labels } from '../labels';
import { copy, distance, metrics, scope } from './labels';
import { pitch } from './Pitch';

const row: CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center' };
const column: CSSProperties = { display: 'flex', flexDirection: 'column' };

export function poster(report: Evolution, locale: SiteLanguage, square: boolean) {
  const t = copy(locale), l = labels[locale];
  const size = square ? 538 : 394;
  return <div style={{ ...column, width: '100%', height: '100%', justifyContent: 'space-between', color: 'white',
    backgroundColor: '#0b1330', padding: square ? '50px 44px' : '24px 48px', fontFamily: 'Geist', fontWeight: 500,
    fontSize: square ? 28 : 21 }}>
    <div style={column}>
      <div style={{ ...row, fontWeight: 800, fontSize: square ? 46 : 36 }}>
        <span>Lamine Yamal</span><span style={{ color: '#81dafa' }}>{t.title}</span>
      </div>
      <span style={{ color: '#bfd0eb' }}>{scope(report, locale)}</span>
    </div>
    <div style={row}>
      {[report.from, report.to].map(p => <div key={p.key} style={{ ...column, alignItems: 'center', width: '49%' }}>
        <div style={{ ...row, fontSize: square ? 46 : 32, width: size, fontWeight: 800 }}>
          <span>{p.key}</span><span style={{ color: '#81dafa' }}>{distance(p, locale)}</span>
        </div>
        {pitch(p, size)}
        <div style={{ ...row, width: size }}>
          <span>{l.shots}: {p.attempts}</span><span style={{color:'#ffce7a'}}>{l.goals}: {p.goals}</span>
        </div>
        <span style={{color:'#bfd0eb'}}>{names[locale].coverage}: {p.covered}/{p.games.length}</span>
      </div>)}
    </div>
    {square && <div style={column}>{metrics(report, locale).slice(0,4).map(m =>
      <div key={m.label} style={{ ...row, borderTop: '1px solid #374767', padding: '12px 0', fontSize: 31 }}>
        <span style={{width:'25%'}}>{m.left}</span><span>{m.label}</span>
        <span style={{display:'flex', width:'25%', justifyContent:'flex-end'}}>{m.right}</span>
      </div>)}</div>}
    <div style={{ ...row, color: '#bfd0eb', borderTop: '1px solid #374767', paddingTop: 14 }}>
      <span>FotMob · {t.distance}</span><span style={{fontWeight:800}}>yamalverse.com</span>
    </div>
  </div>;
}
