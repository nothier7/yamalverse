import assert from 'node:assert/strict';
import test from 'node:test';
import { derby } from './matchday.ts';
import { calendarFile, countdown } from './kickoff.ts';
import { fixtureGuide } from './fixtureGuide.ts';
import type { MatchLogRow } from './queries/getMatchLog';

test('countdown rounds up and calendar stops at kickoff or without an official time', () => {
  const at = Date.parse(derby.kickoff);
  assert.deepEqual(countdown(at,at-90_000_000), {days:1,hours:1,minutes:0});
  assert.deepEqual(countdown(at,at-1), {days:0,hours:0,minutes:1});
  assert.equal(countdown(at,at), null);
  assert.equal(calendarFile(derby,'test',at), null);
  assert.equal(calendarFile({...derby,timed:false},'test',at-1000), null);
});

test('calendar is UTC, UTF-8 folded, and cannot insert fields through a team name', () => {
  const result = calendarFile(derby,'Barça, A;B\r\nATTENDEE:'+'é'.repeat(80),Date.UTC(2026,11,22));
  assert.ok(result);
  assert.ok(result.includes('DTSTART:20270102T200000Z\r\n'));
  assert.ok(result.includes('SUMMARY:Barça\\, A\\;B ATTENDEE:'));
  assert.ok(result.split('\r\n').every(line=>Buffer.byteLength(line)<=75));
  assert.ok(result.endsWith('END:VCALENDAR\r\n'));
});

test('away fixture finds only appearances for the right team; incomplete assists hide the G+A target', () => {
  const match: MatchLogRow = {
    id:1,team:'Barcelona',type:'Club',opponent:'Espanyol',date:'2026-01-02',
    goals:50, assists:48, minutes:90, season:null, year:null, round:null, rating:null,
    result_outcome:null, result_score:null, competition:null, location:null, yellow_cards:null,
    red_cards:null, take_ons_attempted:null, take_ons_successful:null,
  };
  const guide = fixtureGuide(derby,[match,{...match,id:2,team:'Spain',type:'International',goals:0,assists:0}]);
  assert.equal(guide.opponent,'Espanyol');
  assert.equal(guide.meetings.length,1);
  assert.equal(guide.target?.remaining,2);
  assert.equal(fixtureGuide(derby,[{...match,assists:null}]).target,undefined);
});
