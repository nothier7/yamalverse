import type { CSSProperties } from 'react';
import { ageLabel, per90 } from '../lib/careerRace';
import { gameCount, labels, names, rate, teams } from '../lib/careerRaceLabels';
import { chartColors as c } from '../lib/chartColors';
import type { ComparisonStory } from '../lib/comparisonStories';
import { playerStyle } from '../lib/raceGraphic';
import { languageTag, type SiteLanguage } from '../lib/siteLanguages';
import { copy } from './copy';
import { storyCopy } from './storyCopy';

const row: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };
const column: CSSProperties = { display: 'flex', flexDirection: 'column' };
const bold: CSSProperties = { display: 'flex', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1 };

export function storyPoster(story: ComparisonStory, locale: SiteLanguage, square: boolean) {
  const t = copy[locale];
  const l = storyCopy[locale];
  const text = names[locale];
  const games = story.mode === 'threshold';
  const title = games ? l.threshold(story.at) : l.labels[story.slug];
  const subtitle = games ? teams(locale, 'both').all : text.ga + ' · ' + teams(locale, 'both').all;
  return <div style={{ ...column, width: 1200, height: square ? 1200 : 630, justifyContent: 'space-between',
    backgroundColor: c.sheet, color: c.title, fontFamily: 'Geist', fontWeight: 500, paddingBottom: square ? 42 : 24 }}>
    <div style={{ ...column, backgroundColor: c.header, padding: square ? '46px 52px' : '24px 52px' }}>
      <div style={{ ...row, fontSize: square ? 30 : 22, color: c.muted }}>
        <div style={{ ...row, ...bold, color: c.title }}>
          <svg width="60" height="22" viewBox="0 0 60 22">
            <path d="M0 21L20 1H34L14 21Z" fill={c.gold} />
            <path d="M22 21L42 1H56L36 21Z" fill={c.focus} />
          </svg>yamalverse.com
        </div>
        <div style={{ display: 'flex' }}>{subtitle}</div>
      </div>
      <div style={{ ...bold, fontSize: games ? 42 : square ? 74 : 56, marginTop: square ? 42 : 20 }}>{title}</div>
    </div>
    <div style={{ ...column, padding: '0 52px' }}>
      {story.entries.map(({ player, games: count, goals, assists, age, value }) => {
        const color = playerStyle[player].color;
        const width = 956 * value / story.maximum;
        const solid = games ? width : 956 * goals / story.maximum;
        const height = square ? 32 : 17;
        const context = story.mode === 'age' ? gameCount(count, locale) : ageLabel(age, locale, player);
        return <div key={player} style={{ ...row, height: square ? 182 : 123 }}>
          <div style={{ ...column, width: 956 }}>
            <div style={{ ...row, marginBottom: square ? 24 : 13 }}>
              <div style={{ ...bold, color, fontSize: square ? 40 : 33 }}>{labels[player].first} {labels[player].name}</div>
              <div style={{ display: 'flex', fontSize: square ? 26 : 22 }}>
                {context} · {text.goals}: {goals} · {text.assists}: {assists}
              </div>
            </div>
            <div style={{ display: 'flex', width: 956, height, backgroundColor: c.grid }}>
              <div style={{ display: 'flex', width: solid, backgroundColor: color }} />
              {width > solid && <div style={{ display: 'flex', width: width - solid, backgroundColor: color, opacity: 0.48 }} />}
            </div>
          </div>
          <div style={{ ...bold, color, fontSize: square ? 72 : 62 }}>{value}</div>
        </div>;
      })}
    </div>
    {square && <div style={{ ...column, margin: '0 52px', borderTop: '2px solid ' + c.grid, paddingTop: 18 }}>
      {[['', t.games, t.minutes, t.ga, t.ga + ' / 90'], ...story.entries.map(e => [
        labels[e.player].name, e.games, e.minutes?.toLocaleString(languageTag[locale]) ?? '—', e.ga, rate(per90(e.ga, e.minutes), locale),
      ])].map((values, i) => <div key={i} style={{ ...row, height: 60, color: i ? c.title : c.muted, fontSize: i ? 32 : 24, fontWeight: i ? 800 : 500 }}>
        {values.map((value, j) => <div key={j} style={{ display: 'flex', width: 212, justifyContent: j ? 'flex-end' : 'flex-start' }}>{value}</div>)}
      </div>)}
    </div>}
    <div style={{ ...row, margin: '0 52px', borderTop: '2px solid ' + c.grid, paddingTop: 17, color: c.muted, fontSize: square ? 20 : 18 }}>
      <div style={{ display: 'flex' }}>Yamalverse · messi-stats · Messi vs Ronaldo · RSSSF</div>
      <div style={{ display: 'flex' }}>{t.opta}</div>
    </div>
  </div>;
}
