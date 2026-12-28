import type { CSSProperties } from 'react';
import type { ChanceCreationReport } from '../../lib/chanceCreation';
import { chanceScope } from '../../lib/chanceShare';
import { recipientPitch } from '../../lib/recipientPitch';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { gameDate } from '../../localizedGames/matchText';
import { frames } from '../../shot-map/geometry';
import { chanceLabels, chanceViewsCopy } from '../labels';
import { recipientMapLabels } from '../recipientMapLabels';
import { shotPaths, symbols } from '../shotSymbols';
import FinishingGraphic from './FinishingGraphic';
import QualityGraphic from './QualityGraphic';
import BigGraphic from './BigGraphic';
import KeeperGraphic from './KeeperGraphic';
import ScatterGraphic from './ScatterGraphic';
import AssistGraphic from './AssistGraphic';
import NetworkGraphic from './NetworkGraphic';
import ExpectationGraphic from './ExpectationGraphic';
import ZonesGraphic from './ZonesGraphic';

type Props = { report: ChanceCreationReport; locale: SiteLanguage; square: boolean };
const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const col: CSSProperties = { display: 'flex', flexDirection: 'column' };
const mint = '#5eead4', muted = '#bac9e0', rule = '1px solid #32415e';
const outcomes = ['goals', 'saved', 'blocked', 'woodwork', 'missed'] as const;

function PitchGraphic({ report, locale, square }: Props) {
  const { marks } = recipientPitch(report.shots);
  const paths = shotPaths(marks);
  const { lines } = frames.pitch;
  const t = chanceLabels[locale], stats = report.selected ?? report;
  return <div style={{ ...row, width: 1080, height: square ? 885 : 350,
    flexDirection: square ? 'column' : 'row' }}>
    <svg width={square ? 830 : 442} height={square ? 657 : 350} viewBox="0 0 720 570">
      <rect x="20" y="24" width="680" height="525" fill="#0e3044" />
      <path d={lines} stroke="#6799a6" strokeWidth="2" fill="none" />
      {outcomes.slice().reverse().map(result => paths[result] &&
        <path key={result} d={paths[result]} fill={symbols[result].color} stroke="#0b1932" strokeWidth="1.5" />)}
    </svg>
    <div style={{ ...col, width: square ? 1080 : 540 }}>
      <div style={{ ...row, fontSize: square ? 34 : 28, paddingBottom: 13, color: muted }}>
        <span>{recipientMapLabels[locale].mapped}</span>
        <span style={{ fontWeight: 800, color: mint }}>{marks.length} / {stats.chances}</span>
      </div>
      <div style={{ ...row, flexDirection: square ? 'row' : 'column', borderTop: rule }}>
        {outcomes.map(result => <div key={result} style={{
          ...row, flexDirection: square ? 'column-reverse' : 'row', width: square ? 210 : 540,
          height: square ? 119 : 55, ...(!square && { borderBottom: rule }), color: symbols[result].color,
        }}>
          <div style={{ ...row, fontSize: square ? 27 : 25 }}>
            <svg width="34" height="28" viewBox="-10 -10 25 20">
              <path d={'M0 0' + symbols[result].path} fill={symbols[result].color} />
            </svg>
            <span>{t[result]}</span>
          </div>
          <span style={{ fontSize: square ? 62 : 36, letterSpacing: '-0.04em', fontWeight: 800 }}>{stats[result]}</span>
        </div>)}
      </div>
    </div>
  </div>;
}

export default function AnalysisPoster(props: Props) {
  const { report, locale, square } = props;
  const { selected, filters } = report;
  const t = chanceLabels[locale], copy = chanceViewsCopy[locale];
  const subject = selected ? 'Lamine Yamal → ' + selected.name : t.title;
  const sources = new Set(report.expected?.kind === 'xa' ? ['Yamalverse'] : ['ESPN']);
  if (report.expected) sources.add(report.expected.model);
  if (report.expected?.kind !== 'xa' && filters.view !== 'assists' && filters.view !== 'network') sources.add('LaLiga');
  if (filters.view === 'big' || filters.view === 'keepers') sources.add('FotMob');
  if (['keepers', 'assists', 'map', 'zones'].includes(filters.view)) {
    for (const shot of report.shots) {
      if (shot.model && (filters.view !== 'assists' || shot.outcome === 'goals')) sources.add(shot.model);
    }
  }
  return <div style={{
    ...col, width: '100%', height: '100%', padding: square ? '34px 60px' : '25px 60px',
    backgroundColor: '#09142d', color: '#f8fbff', fontFamily: 'Geist, GeistExt', fontWeight: 500,
    justifyContent: 'space-between', whiteSpace: 'nowrap',
  }}>
    <div style={col}>
      <div style={{ ...row, fontSize: square ? 30 : 24, fontWeight: 800 }}>
        <span style={{ color: mint, letterSpacing: '0.08em' }}>{copy[filters.view].toUpperCase()}</span>
        <span>yamalverse.com</span>
      </div>
      <span style={{ fontSize: subject.length > 34 ? 46 : 54, fontWeight: 800,
        marginTop: 9, lineHeight: 1.12, letterSpacing: '-0.04em' }}>{subject}</span>
      <span style={{ color: muted, fontSize: square ? 26 : 23, marginTop: 8 }}>{chanceScope(locale, report)}</span>
    </div>
    {filters.view === 'map' && <PitchGraphic {...props} />}
    {filters.view === 'quality' && <QualityGraphic {...props} />}
    {filters.view === 'big' && <BigGraphic {...props} />}
    {filters.view === 'keepers' && <KeeperGraphic {...props} />}
    {filters.view === 'scatter' && <ScatterGraphic {...props} />}
    {filters.view === 'assists' && <AssistGraphic {...props} />}
    {filters.view === 'network' && <NetworkGraphic {...props} />}
    {filters.view === 'expected' && <ExpectationGraphic {...props} />}
    {filters.view === 'zones' && <ZonesGraphic {...props} />}
    {filters.view === 'finishing' && <FinishingGraphic {...props} />}
    <div style={{ ...row, paddingTop: 14, borderTop: rule, fontSize: square ? 23 : 20, color: muted }}>
      <span>{[...sources].join(' · ')}</span>
      <span>{t.through} {gameDate(report.through, locale, true)}</span>
    </div>
  </div>;
}
