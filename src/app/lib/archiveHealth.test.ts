import assert from 'node:assert/strict';
import test from 'node:test';
import { archiveHealth, type ArchiveRow } from './archiveHealth.ts';
import { matchAward, otherWinners } from './awardEvidence.ts';
import uefa from '../../../scripts/backfills/uefa-match-stats.json' with { type: 'json' };
import sheets from '../../../scripts/backfills/team-sheets-2023-26.json' with { type: 'json' };
import recoveries from '../../../scripts/backfills/recoveries-fotmob.json' with { type: 'json' };
import unresolved from '../../../scripts/backfills/whoscored-awards-unresolved.json' with { type: 'json' };

const row: ArchiveRow = {
  id: 1, team: 'Spain', type: 'International', competition: 'FIFA World Cup', opponent: 'Uruguay',
  date: '2026-06-26', year: 2026, result_score: '1–0', result_outcome: 'W', minutes: 76,
  assists: 0, goals: 0, rating: null, motm: false, take_ons_successful: 0, take_ons_attempted: 0,
  advanced_stats_source_url: null,
};

test('counts genuine zeros, skips missing ratings and accepts shootouts', () => {
  const report = archiveHealth([row, { ...row, id: 2, date: '2026-03-01', rating: '7.1', result_score: '2-2', motm: null }]);
  assert.equal(report.rated, 1);
  assert.equal(report.scoring, 2);
  assert.equal(report.dribbling, 2);
  assert.equal(report.awards, 1);
  assert.equal(report.latest?.id, 1);
  assert.deepEqual(report.issues, []);
  assert.equal(archiveHealth([]).latest, null);
});

test('two explicit WhoScored winners resolve only the exact Georgia qualifiers', () => {
  assert.deepEqual(otherWinners.map(r => r.winner), ['Álvaro Morata', 'Ferran Torres']);
  for (const evidence of otherWinners) {
    const sheet = sheets.find(s => s.id === evidence.id);
    const official = uefa.find(s => s.id === evidence.id);
    assert.ok(sheet && official);
    assert.equal(sheet.selection, 'substitute');
    assert.equal(official.url, 'https://matchstats.uefa.com/v1/player-statistics/' + evidence.uefaId);
    const match = { ...row, id: evidence.id, team: sheet.team, opponent: sheet.opponent,
      competition: sheet.competition, date: sheet.date, year: 2023, result_score: sheet.score, motm: null };
    assert.equal(matchAward(match), false);
    assert.equal(archiveHealth([{ ...match, result_score: sheet.score.replace('-', '–') }]).awards, 1);
    assert.equal(matchAward({ ...match, motm: true }), true);
    for (const mismatch of [{ id: 134 }, { team: 'Barcelona' }, { opponent: 'Cyprus' }, { date: '2023-09-09' },
      { competition: 'UEFA Euro' }, { result_score: '1-7' }]) {
      assert.equal(matchAward({ ...match, ...mismatch }), null);
    }
  }
});

test('verified fixture identities alone cannot resolve a WhoScored award', () => {
  assert.equal(unresolved.length, 20);
  assert.equal(new Set(unresolved.map(r => r.id)).size, unresolved.length);
  for (const { id, date, team, opponent, competition, score, espn, fotmob, uefa: report } of unresolved) {
    for (const [archive, url] of [[sheets, espn], [recoveries, fotmob]] as const) {
      const fixture = archive.find(r => r.id === id);
      assert.ok(fixture, `Missing source for #${id}`);
      assert.deepEqual([fixture.date, fixture.team, fixture.opponent, fixture.competition, fixture.score, fixture.url],
        [date, team, opponent, competition, score, url]);
    }
    if (competition === 'UEFA Euro Qualifying') {
      const official = uefa.find(r => r.id === id);
      assert.ok(official);
      assert.equal(report, `https://www.uefa.com/newsfiles/EURO/2024/${official.url.split('/').at(-1)}_FR.pdf`);
    }
    assert.equal(matchAward({ id, date, team, opponent, competition, result_score: score, motm: null }), null);
  }
});

test('rejects negative and fractional counts even if the score is plausible', () => {
  for (const goals of [-1, 0.5]) {
    assert.deepEqual(archiveHealth([{ ...row, goals }]).issues, [{ id: 1, reason: 'Invalid stat count' }]);
  }
});

test('flags reversed scores, duplicate dates, invalid ratings and impossible counts', () => {
  const report = archiveHealth([row, { ...row, id: 2, result_score: '0-1', goals: 1, rating: 0, take_ons_successful: 1 }]);
  assert.deepEqual(report.issues.map(i => i.reason), ['Possible duplicate team/date',
    'Team-first score conflicts with outcome', 'Contributions exceed team goals', 'Invalid take-ons', 'Invalid rating']);
});
