export type YamalStats = {
  appearances: number;
  assists: number;
  goals: number;
  contributions: number;
  minutesPerGoal: number;
  minutesPerContribution: number;
};

export type MotmStats = {
  motmCount: number;
  totalGames: number;
  motmPercent: number;
};

export type MotmCompetitionStats = MotmStats & {
  competition: string;
};


