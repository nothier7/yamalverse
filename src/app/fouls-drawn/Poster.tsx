import type { CSSProperties } from 'react';
import type { SiteLanguage } from '../lib/siteLanguages';
import { teamName } from '../lib/footballNames';
import type { PressureReport } from '../lib/pressure';
import { plotLabels, pressurePlot } from '../lib/pressurePlot';
import { context, format, games, rate, text } from './labels';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const column: CSSProperties = { display: 'flex', flexDirection: 'column' };
const bold: CSSProperties = { display: 'flex', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1 };
const muted = '#bfcae3';
const accent = '#5eead4';

export function poster(report: PressureReport, locale: SiteLanguage) {
  const { opponents, filters } = report;
  const t = text[locale];
  const point = opponents.find(p => p.slug === filters.opponent) ?? opponents[0];
  const plot = pressurePlot(opponents);
  const dots = plot.dots.map(p => ({ ...p, name: teamName(p.name, locale) }));
  const width = 640, height = 294;
  const labels = plotLabels({ ...plot, dots }, point?.slug ?? '', width, height, 18, 6);
  const ticks = [0, 1, 2, 3, 4];
  return (
    <div style={{ ...column, width: 1200, height: 630, padding: '34px 48px', backgroundColor: '#0e1431', color: 'white', fontFamily: 'Geist', fontWeight: 500, justifyContent: 'space-between' }}>
      <div style={{ ...row, alignItems: 'flex-start' }}>
        <div style={column}>
          <div style={{ ...bold, fontSize: t.title.length > 37 ? 42 : 47 }}>{t.title}</div>
          <div style={{ display: 'flex', color: muted, fontSize: 24, marginTop: 12 }}>{context(filters, locale)}</div>
        </div>
        <div style={{ ...bold, fontSize: 28, marginTop: 6 }}>yamalverse.com</div>
      </div>
      {!point ? <div style={{ display: 'flex', fontSize: 36 }}>{t.none}</div> : (
        <div style={{ ...row, height: 396 }}>
          <div style={{ ...column, width: width + 32 }}>
            <span style={{ color: muted, fontSize: 20 }}>{t.fouls + ' / 90'}</span>
            <div style={{ display: 'flex', marginLeft: 32, marginTop: 18, position: 'relative', width, height }}>
              {ticks.map(tick => (
                <div key={tick} style={{ ...row, position: 'absolute', width, top: height * (1 - tick / 4), borderTop: '1px solid #344568' }}>
                  <div style={{ display: 'flex', position: 'absolute', right: width + 9, top: -12, color: muted, fontSize: 17 }}>{plot.maxY * tick / 4}</div>
                </div>
              ))}
              {ticks.map(tick => (
                <div key={tick} style={{ ...column, alignItems: 'center', position: 'absolute', height, top: 0, left: width * tick / 4, borderLeft: '1px solid #344568' }}>
                  <div style={{ display: 'flex', position: 'absolute', top: height + 4, color: muted, fontSize: 17 }}>{plot.maxX * tick / 4}</div>
                </div>
              ))}
              {labels.map(label => (
                <div key={label.slug} style={{ ...row, position: 'absolute', width: 300, justifyContent: 'center',
                  top: Math.round(label.top * height) - 11, left: Math.round(label.left * width) - 150,
                  color: label.slug === point.slug ? accent : muted, fontSize: 18 }}>{label.name}</div>
              ))}
              {dots.toSorted((a, b) => Number(a.slug === point.slug) - Number(b.slug === point.slug)).map(dot => {
                const active = dot.slug === point.slug;
                const size = active ? 20 : 14;
                return (
                  <div key={dot.slug} style={{ display: 'flex', position: 'absolute', top: Math.round(dot.top * height - size / 2),
                    left: Math.round(dot.left * width - size / 2), height: size, width: size, borderRadius: size,
                    backgroundColor: active ? accent : '#a5b4fc', border: '2px solid #0e1431' }} />
                );
              })}
            </div>
            <div style={{ ...row, justifyContent: 'flex-end', marginTop: 29, fontSize: 20, color: muted }}>{t.dribbles + ' / 90'}</div>
          </div>
          <div style={{ ...column, width: 365 }}>
            <div style={{ ...bold, color: accent, fontSize: teamName(point.name, locale).length > 15 ? 31 : 38 }}>{teamName(point.name, locale)}</div>
            <div style={{ display: 'flex', color: muted, fontSize: 21, marginTop: 8, marginBottom: 16 }}>
              {point.covered + '/' + point.games + ' ' + games(point.games, locale) + ' · ' + point.minutes + ' min'}
            </div>
            {[[t.fouls + ' / 90', format(point.y, locale)], [t.dribbles + ' / 90', format(point.x, locale)], [t.duels, rate(point.winRate, locale)]].map(([label, value]) => (
              <div key={label} style={{ ...row, height: 82, borderTop: '1px solid #344568' }}>
                <span style={{ maxWidth: 236, fontSize: 20 }}>{label}</span>
                <span style={{ ...bold, fontSize: 40 }}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <div style={{ ...row, borderTop: '1px solid #344568', paddingTop: 14, color: muted, fontSize: 21 }}>
        <span>{t.opponents + ': ' + opponents.length + ' · ' + t.minimum + ': ' + filters.min}</span>
        <span>{t.paired}</span>
      </div>
    </div>
  );
}
