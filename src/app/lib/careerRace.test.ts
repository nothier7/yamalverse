import assert from 'node:assert/strict';
import test from 'node:test';
import { cutoff, rate, raceDate, raceMatch, raceOpponent } from './careerRaceLabels.ts';
import { languageHref } from './locale.ts';
import { messiArchive } from './messiArchive.ts';
import { ageLabel, ageDays, birthday, buildRace, compareAt, per90, readSelection, selectionQuery, type Game } from './careerRace.ts';

function game(date: string, type: Game['type'] = 'Club'): Game {
  return { date, type, opponent: 'Opponent', goals: 1, assists: 1, minutes: 45 };
}

const yamal = [game('2023-04-29'), game('2023-09-08','International'), game('2026-12-02')];

test('age aligns exact dates including birthday appearances and leap days', () => {
  const race = buildRace(yamal,messiArchive,'age','all');
  assert.equal(ageLabel(race.max),'19y 142d');
  assert.equal(ageDays('yamal','2024-02-29')+1,ageDays('yamal','2024-03-01'));
  assert.equal(compareAt(race,birthday(17)).messi.games,0);
  assert.equal(compareAt(race,birthday(19)-1).messi.games,43);
  const nineteen = compareAt(race,birthday(19));
  assert.equal(nineteen.messi.games,44);
  assert.equal(nineteen.messi.last?.opponent,'Mexico');
  const end = compareAt(race,race.max);
  assert.equal(end.messi.date,'2006-11-13');
  assert.equal(end.messi.games,61);
  assert.equal(end.yamal.games,3);
  assert.equal(end.messi.ga,22);
});

test('games are counted after filtering and sorting, including substitute appearances', () => {
  const race=buildRace([...yamal].reverse(),messiArchive,'games','club');
  assert.equal(race.max,2);
  const {yamal:first,messi}=compareAt(race,1);
  assert.equal(first.last?.date,'2023-04-29');
  assert.equal(messi.minutes,7);
  assert.equal(compareAt(race,200).messi.games,2);
  const caps=buildRace(yamal,messiArchive,'games','international');
  assert.equal(caps.max,1);
  assert.equal(compareAt(caps,1).messi.last?.opponent,'Hungary');
});

test('the historical sample is ordered, unique and matches known scoring landmarks', () => {
  assert.equal(messiArchive.length,362);
  assert.equal(messiArchive.filter(m=>m.type==='International').length,67);
  assert.ok(messiArchive.every((m,i)=>!i || messiArchive[i-1].date<m.date));
  const all=buildRace(messiArchive,messiArchive,'games','all');
  const club=buildRace(messiArchive,messiArchive,'games','club');
  const hundred=compareAt(club,100).messi;
  assert.deepEqual([hundred.goals,hundred.assists,hundred.last?.opponent],[41,15,'Valencia']);
  assert.equal(compareAt(all,100).messi.goals,40);
  assert.equal(compareAt(all,208).messi.ga,148);
});

test('missing input is not a zero and does not hide unrelated stats',()=>{
  const rows=[{...yamal[0],assists:null},yamal[1]];
  const result=compareAt(buildRace(rows,messiArchive,'games','all'),2).yamal;
  assert.equal(result.goals,2);
  assert.equal(result.ga,null);
  assert.equal(per90(result.ga,result.minutes),null);
  assert.equal(per90(1,0),null);
  assert.equal(per90(2,45),4);
});

test('Messi totals exclude fantasy assists even in games with another qualifying pass',()=>{
  const assists = (date:string)=>messiArchive.find(m=>m.date===date)?.assists;
  assert.equal(assists('2005-09-14'),0); // Werder Bremen: penalty won.
  assert.equal(assists('2008-05-11'),0); // Mallorca: redirected to Henry.
  assert.equal(assists('2008-06-04'),1); // Mexico: Agüero only, not Rodríguez.
  assert.equal(messiArchive.slice(0,208).reduce((sum,m)=>sum+m.assists,0),49);
  assert.equal(messiArchive.reduce((sum,m)=>sum+m.assists,0),106);
});

test('shared selection round-trips, invalid filters revert to the default',()=>{
  const choice=readSelection(new URLSearchParams('mode=games&at=100&team=club&stat=goals'));
  assert.deepEqual(choice,{mode:'games',at:100,team:'club',stat:'goals'});
  assert.deepEqual(readSelection(selectionQuery(choice)),choice);
  assert.deepEqual(readSelection(new URLSearchParams('team=no&mode=bad&at=-1&stat=invalid')),
    {mode:'age',at:null,team:'all',stat:'ga'});
});

test('Spanish age and match labels distinguish birthdays, singulars and missing rates',()=>{
  assert.equal(cutoff('age',birthday(18),'es'),'18 años');
  assert.equal(cutoff('age',birthday(18)+1,'es'),'18 años y 1 día');
  assert.equal(cutoff('age',birthday(19)+142,'es'),'19 años y 142 días');
  assert.equal(cutoff('games',1,'es'),'Primer partido');
  assert.equal(cutoff('games',100,'es'),'Primeros 100 partidos');
  assert.equal(cutoff('games',1,'en'),'First appearance');
  assert.equal(rate(per90(1,75),'es'),'1,20');
  assert.equal(rate(per90(null,75),'es'),'—');
  assert.equal(rate(per90(1,75),'en'),'1.20');
});

test('Spanish milestones use the same archive and link to the Spanish match log',()=>{
  const debut=compareAt(buildRace(yamal,messiArchive,'games','international'),1);
  assert.equal(raceOpponent(debut.messi.last?.opponent??null,'es'),'Hungría');
  assert.equal(raceDate(debut.yamal.last!.date,'es'),'8 de septiembre de 2023');
  assert.equal(raceMatch(42,'es'),'/es/partidos/42');
  assert.equal(raceMatch(42,'en'),'/matches/42');
});

test('switching comparison language keeps the exact cutoff, scope and metric',()=>{
  for (const query of ['mode=games&team=international&stat=assists&at=1','mode=age&team=club&stat=goals&at=6500']) {
    const choice=readSelection(new URLSearchParams(query));
    const link=languageHref('/es/yamal-vs-messi',selectionQuery(choice));
    assert.equal(link,'/es/yamal-vs-messi?'+query);
    assert.deepEqual(readSelection(new URLSearchParams(link.split('?')[1])),choice);
  }
});
