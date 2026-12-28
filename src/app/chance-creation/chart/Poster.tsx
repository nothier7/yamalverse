import type { CSSProperties } from 'react';
import { chanceConversionMinimum, type ChanceCreationReport } from '../../lib/chanceCreation';
import { chanceLeaders, chanceScope } from '../../lib/chanceShare';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { gameDate } from '../../localizedGames/matchText';
import { percent } from '../../shooting/labels';
import { chanceLabels } from '../labels';
import AnalysisPoster from './AnalysisPoster';

const copy = {
  en: { verified: 'Documented chances', partners: 'Teammates' },
  es: { verified: 'Ocasiones documentadas', partners: 'Compañeros' },
  fr: { verified: 'Occasions documentées', partners: 'Coéquipiers' },
  pt: { verified: 'Chances documentadas', partners: 'Companheiros' },
  ca: { verified: 'Ocasions documentades', partners: 'Companys' },
};

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const col: CSSProperties = { display: 'flex', flexDirection: 'column' };
const strong: CSSProperties = { display: 'flex', fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.045em' };
const mint = '#59f0ca';
const sky = '#97bafb';
const light = '#f8fbff';
const dim = '#bac9e0';
const rule = '1px solid #32415e';

function pass() {
  return <svg width="102" height="44" viewBox="0 0 102 44">
    <circle cx="14" cy="32" r="7" fill={mint} />
    <path d="M28 30Q46 3 82 14" fill="none" stroke={mint} strokeWidth="4" strokeDasharray="7 5" />
    <path d="M79 4L94 18L73 24" fill={mint} />
  </svg>;
}

export function chancePoster(report: ChanceCreationReport, locale: SiteLanguage, square: boolean) {
  const { selected, filters } = report;
  if (filters.view !== 'partners') return <AnalysisPoster report={report} locale={locale} square={square} />;
  const focus = selected ?? report;
  const t = chanceLabels[locale], c = copy[locale];
  const players = chanceLeaders(report, square);
  const max = Math.max(...players.map(p => p.chances));
  const smallSample = players.some(p => p.chances < chanceConversionMinimum);
  const rate = (goals: number, chances: number) =>
    percent(100 * goals / chances, locale) + (chances < chanceConversionMinimum ? '*' : '');
  const metrics = [
    { label: t.chances, value: focus.chances, color: light },
    { label: t.goals, value: focus.goals, color: mint },
    { label: t.unconverted, value: focus.unconverted, color: sky },
    { label: t.conversion, value: rate(focus.goals, focus.chances), color: light },
  ];
  const recipient = selected?.name ?? c.partners;
  const missed = filters.sort === 'missed';
  const width = { goals: 95, unconverted: 160, missed: missed ? 117 : 0, conversion: 174 };
  const barWidth = 1104 - 42 - 300 - 81 - width.goals - width.unconverted - width.missed - width.conversion;
  const number = (width: number, color: string): CSSProperties => ({
    display: 'flex', width, justifyContent: 'flex-end', alignItems: 'center', color,
  });
  const heading = (metric: typeof filters.sort, width: number, color = dim) =>
    <span style={{ ...number(width, color), fontWeight: filters.sort === metric ? 800 : 500 }}>
      {filters.sort === metric && <svg width="20" height="12" viewBox="0 0 20 12">
        <path d="M0 2H14L7 10Z" fill={color} />
      </svg>}
      {t[metric]}
    </span>;

  return <div style={{
    ...col, width: '100%', height: '100%', padding: square ? '42px 48px' : '22px 48px',
    backgroundColor: '#09142d', color: light, fontFamily: 'Geist, GeistExt', fontWeight: 500,
    justifyContent: 'space-between', whiteSpace: 'nowrap',
  }}>
    <div style={col}>
      <div style={{ ...row, fontSize: square ? 29 : 22, fontWeight: 800 }}>
        <span style={{ color: mint, letterSpacing: '0.09em' }}>{c.verified.toUpperCase()}</span>
        <span>yamalverse.com</span>
      </div>
      <div style={{ ...row, ...strong, justifyContent: 'flex-start', marginTop: square ? 28 : 8,
        fontSize: square && recipient.length < 15 ? 72 : 54 }}>
        <span>Lamine Yamal</span>{pass()}<span style={{ color: mint }}>{recipient}</span>
      </div>
      <span style={{ color: dim, fontSize: square ? 27 : 23, marginTop: square ? 13 : 4 }}>{chanceScope(locale, report)}</span>
    </div>
    <div style={{ ...row, height: square ? 166 : 102, borderTop: rule, borderBottom: rule }}>
      {metrics.map(({ label, value, color }) => <div key={label} style={col}>
        <span style={{ ...strong, color, fontSize: square ? 84 : 53 }}>{value}</span>
        <span style={{ fontSize: square ? 29 : 21, marginTop: 3, color }}>{label}</span>
      </div>)}
    </div>
    <div style={{ ...col, fontSize: square ? 31 : 26 }}>
      <div style={{ ...row, fontSize: square ? 23 : 20, paddingBottom: square ? 15 : 8, color: dim }}>
        <span style={{ width: 42 }}>#</span>
        <span style={{ flex: 1 }}>{t.player}</span>
        {heading('chances', 140)}
        {heading('goals', width.goals, mint)}
        {heading('unconverted', width.unconverted, sky)}
        {missed && heading('missed', width.missed)}
        {heading('conversion', width.conversion)}
      </div>
      {players.map(p => {
        const active = p.slug === selected?.slug;
        return <div key={p.slug} style={{ ...row, height: square ? 70 : 50, fontWeight: 800,
          borderTop: rule, ...(active && { margin: '0 -12px', padding: '0 12px', backgroundColor: '#123a49' }) }}>
          <span style={{ width: 42, fontSize: square ? 24 : 20, color: active ? mint : dim }}>{p.rank}</span>
          <span style={{ width: 300, color: active ? mint : light, letterSpacing: '-0.025em',
            fontSize: square && p.name.length <= 16 ? 31 : 26 }}>{p.name}</span>
          <div style={{ display: 'flex', width: barWidth, height: square ? 19 : 14 }}>
            <div style={{ width: barWidth * p.goals / max, backgroundColor: mint }} />
            <div style={{ width: barWidth * p.unconverted / max, backgroundColor: sky }} />
          </div>
          <span style={number(81, light)}>{p.chances}</span>
          <span style={number(width.goals, mint)}>{p.goals}</span>
          <span style={number(width.unconverted, sky)}>{p.unconverted}</span>
          {missed && <span style={number(width.missed, light)}>{p.missed}</span>}
          <span style={number(width.conversion, light)}>{rate(p.goals, p.chances)}</span>
        </div>;
      })}
    </div>
    <div style={{ ...row, borderTop: rule, paddingTop: square ? 20 : 12, fontSize: square ? 21 : 19, color: dim }}>
      <span>ESPN · LaLiga</span>
      {!!report.gaps.length && <span>{t.gaps} (FotMob): {report.gaps.length}</span>}
      {smallSample && <span>* &lt; {chanceConversionMinimum} {t.chances.toLowerCase()}</span>}
      <span>{t.through} {gameDate(report.through, locale, true)}</span>
    </div>
  </div>;
}
