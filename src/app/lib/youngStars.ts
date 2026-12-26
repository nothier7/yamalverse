import { chartColors } from './chartColors.ts';

export const capMilestones = [1, 5, 10, 15, 20] as const;
type Milestone = typeof capMilestones[number];
type FiveCaps = [number, number, number, number, number];

// Senior international appearances in order, including substitute appearances.
// Each five-number block is goals per cap, not cumulative totals. See docs/young-stars.md.
type Profile = {
  name: string;
  team: string;
  color: string;
  born: string;
  dates: Record<Milestone, string>;
  goals: [...FiveCaps, ...FiveCaps, ...FiveCaps, ...FiveCaps];
};

export const opponents = ['mbappe', 'neymar', 'vinicius'] as const;
type Opponent = typeof opponents[number];
export type StarSelection = { player: Opponent | 'all'; caps: Milestone };

export const youngStars = {
  yamal: {
    name: 'Lamine Yamal', team: 'Spain', color: chartColors.focus, born: '2007-07-13',
    dates: { 1: '2023-09-08', 5: '2024-03-22', 10: '2024-06-24', 15: '2024-09-05', 20: '2025-06-05' },
    goals: [1,0,1,0,0, 0,0,0,0,0, 0,0,1,0,0, 0,0,0,1,2],
  },
  mbappe: {
    name: 'Kylian Mbappé', team: 'France', color: chartColors.peer, born: '1998-12-20',
    dates: { 1: '2017-03-25', 5: '2017-08-31', 10: '2017-11-14', 15: '2018-06-09', 20: '2018-07-06' },
    goals: [0,0,0,0,1, 0,0,0,0,0, 0,2,0,0,1, 0,1,0,2,0],
  },
  neymar: {
    name: 'Neymar', team: 'Brazil', color: chartColors.gold, born: '1992-02-05',
    dates: { 1: '2010-08-10', 5: '2011-06-07', 10: '2011-08-10', 15: '2011-10-11', 20: '2012-08-15' },
    goals: [1,0,2,0,0, 0,0,2,0,1, 0,0,1,1,0, 0,1,0,0,0],
  },
  vinicius: {
    name: 'Vinícius Jr', team: 'Brazil', color: '#65e3c2', born: '2000-07-12',
    dates: { 1: '2019-09-10', 5: '2021-07-10', 10: '2022-01-27', 15: '2022-09-23', 20: '2022-12-09' },
    goals: [0,0,0,0,0, 0,0,0,0,0, 0,1,0,0,0, 0,0,0,1,0],
  },
} satisfies Record<'yamal' | Opponent, Profile>;

export function readStarSelection(query: Record<string, string | string[] | undefined>): StarSelection {
  return {
    player: opponents.find(player => player === query.player) ?? 'all',
    caps: capMilestones.find(caps => String(caps) === query.caps) ?? 20,
  };
}

export function starQuery({ player, caps }: StarSelection) {
  return new URLSearchParams({ player, caps: String(caps) });
}

const shortDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
});

function atMilestone(profile: Profile, caps: Milestone) {
  const { name, team, color, born, dates } = profile;
  const date = dates[caps];
  const birthdayYear = Number(date.slice(0, 4)) - Number(date.slice(5) < born.slice(5));
  const years = birthdayYear - Number(born.slice(0, 4));
  const days = (Date.parse(date) - Date.parse(birthdayYear + born.slice(4))) / 86_400_000;
  const goals = profile.goals.slice(0, caps);
  return {
    name, team, color, goals, date, dateLabel: shortDate.format(Date.parse(date)),
    age: years + 'y ' + days + 'd',
    total: goals.reduce((sum, n) => sum + n, 0),
  };
}

export function compareStars({ player, caps }: StarSelection) {
  const lineup = player === 'all' ? opponents : [player];
  const rows = [youngStars.yamal, ...lineup.map(key => youngStars[key])].map(profile => atMilestone(profile, caps));
  const title = caps === 1 ? 'Goals on debut' : 'Goals in the first ' + caps + ' caps';
  const summary = title + ' · ' + rows.map(row => row.name + ' ' + row.total).join(', ');
  return { title, summary, rows };
}

export type StarReport = ReturnType<typeof compareStars>;
