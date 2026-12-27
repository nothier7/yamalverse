// Same Yamal goal, minute and fixture in both feeds. IDs use different namespaces.
// Merino is confirmed in Spain's roster, not as the ESPN assister: see the conflict below.
export const identities = [
  { fotmob: 1279040, espn: 323702, name: 'Gavi', match: 255, espnGoal: 45671430 },
  { fotmob: 881771, espn: 265869, name: 'Ferran Torres', match: 203, espnGoal: 43874255 },
  { fotmob: 93447, espn: 125824, name: 'Robert Lewandowski', match: 169, espnGoal: 42617303 },
  { fotmob: 614834, espn: 227765, name: 'Dani Olmo', match: 250, espnGoal: 45267359 },
  { fotmob: 696679, espn: 231050, name: 'Raphinha', match: 209, espnGoal: 44072516 },
  { fotmob: 678234, espn: 229018, name: 'Mikel Oyarzabal', match: 308, espnGoal: 49572197 },
  { fotmob: 1202110, espn: 312146, name: 'Nico Williams', match: 133, espnGoal: 41295370 },
  { fotmob: 1083323, espn: 250465, name: 'Pedri', match: 233, espnGoal: 44894890 },
  { fotmob: 705450, espn: 231692, name: 'Jules Koundé', match: 161, espnGoal: 42270657 },
  { fotmob: 638622, espn: 219022, name: 'Frenkie de Jong', match: 277, espnGoal: 46646701 },
  { fotmob: 1404415, espn: 354334, name: 'Fermín López', match: 219, espnGoal: 44519231 },
  { fotmob: 574645, espn: 209581, name: 'Mikel Merino', match: 148, espnGoal: null },
  { fotmob: 1573126, espn: 376423, name: 'Marc Bernal', match: 317, espnGoal: 51776335 },
  { fotmob: 576165, espn: 217289, name: 'Gabriel Jesus', match: 335, espnGoal: 54603415 },
  { fotmob: 361757, espn: 176399, name: 'João Cancelo', match: 165, espnGoal: 42413249 },
];

// The incoming leaderboard consistently uses FotMob. Keep alternative credits visible and separate.
export const conflictingCredits = new Map([
  [10795051, {
    provider: 'Joselu',
    espn: 'https://www.espn.com/soccer/commentary/_/gameId/655439',
    uefa: 'https://www.uefa.com/european-qualifiers/match/2036475--cyprus-vs-spain/',
  }],
]);
