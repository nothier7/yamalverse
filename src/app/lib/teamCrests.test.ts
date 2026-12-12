import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { getTeamCrest, getTeamInitials } from '../components/teamCrests.ts';
import { OPPONENT_PROFILES } from './opponents.ts';

test('match log names, aliases and public profiles resolve to the same local badge', () => {
  for (const profile of OPPONENT_PROFILES) {
    const crest = getTeamCrest(profile.name);
    assert.ok(crest);
    for (const name of profile.names) assert.equal(getTeamCrest(name), crest);
  }
  assert.equal(getTeamCrest('  Paris  S-G '), '/crests/paris-s-g.png');
  assert.equal(getTeamCrest('Atlético Madrid'), '/crests/atletico-madrid.png');
  assert.equal(getTeamCrest('Shakhtar Donetsk'), '/crests/shaktar.png');
  assert.equal(getTeamCrest('R. Racing Club'), '/crests/r-racing-club.png');
  assert.equal(getTeamCrest('FC Barcelona'), '/crests/barcelona.png');
  assert.equal(getTeamCrest('Spain'), '/spain.png');
  assert.notEqual(getTeamCrest('Deportivo Coruna'), getTeamCrest('Deportivo Alaves'));
});

test('the badge collection resolves from team names and includes national flags', () => {
  const labels = new Map([['paris-s-g.png', 'Paris S-G'], ['r-racing-club.png', 'R. Racing Club']]);
  for (const file of readdirSync('public/crests').filter((name) => name.endsWith('.png'))) {
    const label = labels.get(file) ?? file.slice(0, -4).replaceAll('-', ' ');
    assert.equal(getTeamCrest(label), '/crests/' + file);
  }
  for (const team of ['Spain', 'Barcelona', 'France', 'Colombia', 'Guadalajara', 'Real Zaragoza']) {
    const src = getTeamCrest(team);
    assert.ok(src && existsSync('public' + src), team);
  }
});

test('unknown opponents fall back to initials without guessing a URL', () => {
  assert.equal(getTeamCrest('Paris FC'), null);
  assert.equal(getTeamInitials('Paris FC'), 'PF');
  assert.equal(getTeamCrest(null), null);
  assert.equal(getTeamInitials(null), '??');
});
