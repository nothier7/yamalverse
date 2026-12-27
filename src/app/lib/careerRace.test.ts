import assert from 'node:assert/strict';
import test from 'node:test';
import { cutoff, rate, raceDate, raceMatch, raceOpponent, racePath, teams } from './careerRaceLabels.ts';
import { languageHref } from './locale.ts';
import { ronaldoArchive } from './ronaldoArchive.ts';
import { messiArchive } from './messiArchive.ts';
import { ageLabel, ageDays, birthday, buildMatchup, buildRace, compareAt, per90, readSelection, selectionQuery, type Game, type Opponents } from './careerRace.ts';

function game(date: string, type: Game['type'] = 'Club'): Game {
  return { date, type, opponent: 'Opponent', goals: 1, assists: 1, minutes: 45 };
}

const yamal = [game('2023-04-29'), game('2023-09-08','International'), game('2026-12-02')];
const both = {rival:'both',archive:{messi:messiArchive,ronaldo:ronaldoArchive}} satisfies Opponents;

test('all three players share a calendar age, including leap days and pre-debut zeros',()=>{
  const race=buildMatchup(yamal,both,'age','all');
  assert.deepEqual(compareAt(race,birthday(17)).entries.map(({line})=>line.games),[2,0,0]);
  assert.deepEqual(compareAt(race,birthday(19)+24).entries.map(({line})=>line.date),
    ['2026-08-06','2006-07-18','2004-02-29']);
  assert.deepEqual(compareAt(race,null).entries.map(({player,line})=>[player,line.date,line.games,line.ga]),[
    ['yamal','2026-12-02',3,6],['messi','2006-11-13',61,22],['ronaldo','2004-06-26',82,24],
  ]);
});

test('the shortest filtered archive limits scores and every plotted series',()=>{
  for(const [team,count] of [['all',296],['club',243],['international',53]] as const) {
    const games=Array.from({length:count+1},()=>game('2026-12-02',team==='international'?'International':'Club'));
    const race=buildMatchup(games,both,'games',team);
    assert.equal(race.max,count);
    assert.deepEqual(race.limitedBy,['ronaldo']);
    for (const {line,points} of compareAt(race,999).entries) {
      assert.equal(line.games,count);
      assert.equal(points.length,count);
    }
  }
});

test('a shorter Messi archive limits age even when the last match falls outside the chosen team',()=>{
  const messi=[game('2005-01-01'),game('2006-06-24','International')];
  const race=buildMatchup(yamal,{rival:'both',archive:{messi,ronaldo:ronaldoArchive}},'age','club');
  const score=compareAt(race,999999);
  assert.deepEqual(race.limitedBy,['messi']);
  assert.equal(score.at,birthday(19));
  assert.deepEqual(score.entries.map(({line})=>line.date),['2026-07-13','2006-06-24','2004-02-05']);
  assert.equal(score.entries[1].line.games,1);
});

test('all three trajectories match the corresponding duels for the same first 100 games',()=>{
  const games=Array.from({length:100},()=>game('2026-12-02'));
  const score=compareAt(buildMatchup(games,both,'games','all'),100);
  for(const {player,line} of score.entries) {
    if(player==='yamal') continue;
    const duel=buildRace(games,both.archive[player],'games','all',player);
    assert.deepEqual(line,compareAt(duel,100).other);
  }
  assert.deepEqual(score.entries.map(({line})=>[line.games,line.goals]),[[100,100],[100,40],[100,17]]);
});

test('three-player links keep the selection and never label the club scope as Barcelona',()=>{
  const query='mode=games&team=club&stat=assists&at=100';
  const params=selectionQuery(readSelection(new URLSearchParams(query)));
  assert.equal(languageHref(racePath('both','en'),params),'/yamal-vs-messi-vs-ronaldo?'+query);
  assert.equal(languageHref(racePath('both','es'),params),'/es/yamal-vs-messi-vs-ronaldo?'+query);
  assert.equal(teams('en','both').club,'Clubs only');
  assert.equal(teams('es','both').club,'Solo clubes');
});

test('age aligns exact dates including birthday appearances and leap days', () => {
  const race = buildRace(yamal,messiArchive,'age','all','messi');
  assert.equal(ageLabel(race.max),'19y 142d');
  assert.equal(ageDays('yamal','2024-02-29')+1,ageDays('yamal','2024-03-01'));
  assert.equal(compareAt(race,birthday(17)).other.games,0);
  assert.equal(compareAt(race,birthday(19)-1).other.games,43);
  const nineteen = compareAt(race,birthday(19));
  assert.equal(nineteen.other.games,44);
  assert.equal(nineteen.other.last?.opponent,'Mexico');
  const end = compareAt(race,race.max);
  assert.equal(end.other.date,'2006-11-13');
  assert.equal(end.other.games,61);
  assert.equal(end.yamal.games,3);
  assert.equal(end.other.ga,22);
});

test('games are counted after filtering and sorting, including substitute appearances', () => {
  const race=buildRace([...yamal].reverse(),messiArchive,'games','club','messi');
  assert.equal(race.max,2);
  const {yamal:first,other:messi}=compareAt(race,1);
  assert.equal(first.last?.date,'2023-04-29');
  assert.equal(messi.minutes,7);
  assert.equal(compareAt(race,200).other.games,2);
  const caps=buildRace(yamal,messiArchive,'games','international','messi');
  assert.equal(caps.max,1);
  assert.equal(compareAt(caps,1).other.last?.opponent,'Hungary');
});

test('the historical sample is ordered, unique and matches known scoring landmarks', () => {
  assert.equal(messiArchive.length,362);
  assert.equal(messiArchive.filter(m=>m.type==='International').length,67);
  assert.ok(messiArchive.every((m,i)=>!i || messiArchive[i-1].date<m.date));
  const all=buildRace(messiArchive,messiArchive,'games','all','messi');
  const club=buildRace(messiArchive,messiArchive,'games','club','messi');
  const hundred=compareAt(club,100).other;
  assert.deepEqual([hundred.goals,hundred.assists,hundred.last?.opponent],[41,15,'Valencia']);
  assert.equal(compareAt(all,100).other.goals,40);
  assert.equal(compareAt(all,208).other.ga,148);
});

test('missing input is not a zero and does not hide unrelated stats',()=>{
  const rows=[{...yamal[0],assists:null},yamal[1]];
  const result=compareAt(buildRace(rows,messiArchive,'games','all','messi'),2).yamal;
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
  const debut=compareAt(buildRace(yamal,messiArchive,'games','international','messi'),1);
  assert.equal(raceOpponent(debut.other.last?.opponent??null,'es'),'Hungría');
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

test('Ronaldo cutoffs align birthdays, not days since birth in different leap cycles', () => {
  const race=buildRace(yamal,ronaldoArchive,'age','all','ronaldo');
  assert.equal(compareAt(race,birthday(18)).other.date,'2003-02-05');
  assert.equal(compareAt(race,birthday(19)).other.date,'2004-02-05');
  assert.equal(compareAt(race,birthday(19)+24).other.date,'2004-02-29');
  const end=compareAt(race,null).other;
  assert.equal(end.date,'2004-06-26');
  assert.ok(end.age !== undefined);
  assert.equal(ageLabel(end.age,'es','ronaldo'),'19 años y 142 días');
  assert.deepEqual([end.games,end.goals,end.assists,end.minutes],[82,12,12,4289]);
  const debut=birthday(17)+190;
  assert.equal(compareAt(race,debut-1).other.games,0);
  assert.equal(compareAt(race,debut).other.last?.opponent,'Inter Milan');
});

test('switching rival keeps the comparison filters but uses the right clubs and opponents', () => {
  const query='mode=games&team=club&stat=goals&at=101';
  const selection=readSelection(new URLSearchParams(query));
  assert.equal(languageHref(racePath('ronaldo','es'),selectionQuery(selection)),'/es/yamal-vs-ronaldo?'+query);
  assert.equal(teams('es','ronaldo').club,'Solo clubes');
  assert.equal(teams('en','messi').club,'Barcelona');
  const race=buildRace(yamal,ronaldoArchive,'games','international','ronaldo');
  const debut=compareAt(race,1).other;
  assert.equal(raceOpponent(debut.last?.opponent??null,'es'),'Kazajistán');
  assert.equal(debut.date,'2003-08-20');
});

test('Ronaldo archive reconciles club and international appearances, minutes and Opta assists', () => {
  assert.equal(ronaldoArchive.length,296);
  assert.equal(ronaldoArchive.at(-1)?.date,'2007-12-29');
  assert.ok(ronaldoArchive.every((m,i)=>!i || ronaldoArchive[i-1].date<m.date));
  const rows=Array.from({length:ronaldoArchive.length+1},()=>game('2026-12-02'));
  for(const [team,count,goals,assists,minutes] of [
    ['all',100,17,19,5563], ['all',208,45,35,13667], ['all',236,59,41,16012],
    ['all',267,72,51,18493], ['all',296,93,52,20986],
    ['club',31,5,4,1392], ['club',170,33,26,11060], ['club',193,44,31,13028],
    ['club',243,73,41,17141],
    ['international',38,12,9,2607], ['international',43,15,10,2984], ['international',53,20,11,3845],
  ] as const) {
    const fixture=team==='international'?rows.map(()=>game('2026-12-02','International')):rows;
    const race=buildRace(fixture,ronaldoArchive,'games',team,'ronaldo');
    assert.equal(race.limited,true);
    const row=compareAt(race,count).other;
    assert.deepEqual([row.games,row.goals,row.assists,row.minutes],[count,goals,assists,minutes]);
    assert.equal(compareAt(race,999).yamal.games,race.other.length);
  }
});

test('Ronaldo minutes distinguish extra time, shootouts, dismissals and substitutes', () => {
  const minutes = (date: string) => ronaldoArchive.find(m => m.date === date)?.minutes;
  assert.equal(minutes('2007-05-19'),120); // Chelsea, FA Cup final
  assert.equal(minutes('2007-08-05'),90);  // Chelsea, Community Shield
  assert.equal(minutes('2007-08-15'),85);  // Sent off at Portsmouth
  assert.equal(minutes('2007-09-19'),87);  // Replaced by Tévez at Sporting
  assert.equal(minutes('2007-10-20'),14);  // Replaced Giggs at Villa
});
