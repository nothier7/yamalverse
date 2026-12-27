import type { CSSProperties } from 'react';
import { pitchAccent, pitchColor, type PitchReport } from '../../lib/pitchMaps';
import type { SiteLanguage } from '../../lib/siteLanguages';
import PitchLines from '../PitchLines';
import { context, labels } from '../labels';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const col: CSSProperties = { display: 'flex', flexDirection: 'column' };
const bold: CSSProperties = { display: 'flex', fontWeight: 800, lineHeight: 1.08, letterSpacing: '-0.04em' };
const text = '#bfcee5';

function grid(report: PitchReport, locale: SiteLanguage, square: boolean) {
  const { map, filters } = report;
  if (!map) return <div style={{ display: 'flex', width: square ? 980 : 608, fontSize: square ? 54 : 40, color: text }}>
    {labels[locale].noMap}
  </div>;
  const width = square ? 1050 : 630;
  const height = square ? 680 : 408;
  return <div style={{ display: 'flex', width, height, position: 'relative', overflow: 'hidden', borderRadius: 10 }}>
    {map.cells.map((value, i) => <div key={i} style={{
      position: 'absolute', left: (i % 6) * width / 6, top: Math.floor(i / 6) * height / 3,
      ...bold, ...pitchColor(filters.metric, value, map.peak), width: width / 6, height: height / 3,
      alignItems: 'center', justifyContent: 'center', fontSize: square ? 52 : 32, border: '1px solid #102037',
    }}>{value}</div>)}
    {PitchLines({ width, height })}
  </div>;
}

export function pitchPoster(report: PitchReport, locale: SiteLanguage, square: boolean) {
  const { filters, total, count, covered, map } = report;
  const t = labels[locale];
  const accent = pitchAccent(filters.metric);
  const scope = context(report, locale);
  const lines = report.match ? scope.split(' · ') : [scope];
  const details: [string, number | string][] = [[t.total, total ?? '–']];
  if (map) {
    if (covered !== count) details.push([t.mapped, map.mapped]);
    for (const [key, value] of map.split) details.push([t[key], value]);
  }
  return <div style={{ ...col, fontFamily: 'Geist', backgroundColor: '#0b1330', color: 'white',
    width: '100%', height: '100%', padding: square ? '58px 75px' : '30px 56px', fontWeight: 500 }}>
    <div style={{ ...row, fontSize: square ? 34 : 27, color: text }}>
      <span style={{ ...bold, color: accent }}>Lamine Yamal</span>
      <span style={bold}>yamalverse.com</span>
    </div>
    <div style={{ ...row, marginTop: square ? 30 : 12 }}>
      <span style={{ ...bold, fontSize: square ? 52 : 40 }}>{t[filters.metric]}</span>
      <div style={{ ...col, alignItems: 'flex-end', color: text, fontSize: square ? 26 : 22, lineHeight: 1.15 }}>
        {lines.map(line => <span key={line}>{line}</span>)}
      </div>
    </div>
    <div style={{ ...row, flexDirection: square ? 'column' : 'row', flex: 1, paddingTop: square ? 40 : 22,
      paddingBottom: square ? 24 : 16 }}>
      {grid(report, locale, square)}
      <div style={{ ...row, flexDirection: square ? 'row' : 'column', width: square ? '100%' : 395 }}>
        {details.map(([label, value], index) => <div key={label} style={{
          ...row, width: square ? 'auto' : '100%', alignItems: square ? 'flex-start' : 'center',
          flexDirection: square ? 'column-reverse' : 'row', padding: '14px 0',
          borderTop: !square && index > 0 ? '1px solid #35456a' : '0px solid transparent',
        }}>
          <span style={{ display: 'flex', color: text, fontSize: square ? 26 : 24 }}>{label}</span>
          <span style={{ ...bold, fontSize: square ? 72 : 44, color: index === 0 ? accent : 'white' }}>{value}</span>
        </div>)}
      </div>
    </div>
    <div style={{ ...row, borderTop: '1px solid #35456a', paddingTop: square ? 22 : 16, color: text, fontSize: square ? 26 : 22 }}>
      <span style={{ display: 'flex' }}>UEFA · {t.coverage}: {covered}/{count}</span>
      {map && <div style={{ ...row }}>
        <span>{t.direction}</span>
        <svg width="48" height="24" viewBox="0 0 48 24">
          <path d="M10 12H46M36 2L46 12L36 22" fill="none" stroke={accent} strokeWidth="3" />
        </svg>
      </div>}
    </div>
  </div>;
}
