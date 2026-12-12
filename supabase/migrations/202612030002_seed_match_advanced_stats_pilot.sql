-- Use individual player totals from the match lineups. These reports verify the fouls and penalties:
-- https://www.sofascore.com/news/spain-2-3-england-nations-league-match-report
-- https://www.sofascore.com/news/barcelona-2-1-atletico-madrid-lamine-yamal-makes-the-difference
-- https://www.sofascore.com/news/barcelona-3-2-villarreal-yamal-sparks-a-big-turnaround
with pilot (id, match_date, team, opponent, competition, score, key_passes, big_chances_created, duels_won,
  fouls_drawn, penalties_won, crosses_completed, crosses_attempted, source_url) as (
  values
    (331, '2026-10-13', 'Barcelona', 'Galatasaray', 'Champions Lg', '4-1', 6, 3, null, null, null, null, null,
      'https://www.sofascore.com/news/galatasaray-1-4-barcelona-yamal-leads-dominant-win'),
    (320, '2026-11-15', 'Spain', 'England', 'UEFA Nations League', '2-3', 5, null, 8, 6, 1, 1, 5,
      'https://www.sofascore.com/football/match/england-spain/YTbsnUb#id:15534083,tab:lineups'),
    (322, '2026-12-02', 'Barcelona', 'Atletico Madrid', 'La Liga', '2-1', null, null, 10, null, 1, 0, 0,
      'https://www.sofascore.com/football/match/atletico-madrid-fc-barcelona/rgbsLgb#id:16462558,tab:lineups'),
    (338, '2026-11-22', 'Barcelona', 'Villarreal', 'La Liga', '3-2', 2, 1, null, 3, 1, 0, 3,
      'https://www.sofascore.com/football/match/villarreal-fc-barcelona/rgbsugb#id:16421113,tab:lineups')
)
update public.yamal_matches as matches
set key_passes = pilot.key_passes,
    big_chances_created = pilot.big_chances_created,
    duels_won = pilot.duels_won,
    fouls_drawn = pilot.fouls_drawn,
    penalties_won = pilot.penalties_won,
    crosses_completed = pilot.crosses_completed,
    crosses_attempted = pilot.crosses_attempted,
    advanced_stats_source_url = pilot.source_url
from pilot
where matches.id = pilot.id
  and matches.date::text = pilot.match_date
  and matches.team = pilot.team
  and matches.opponent = pilot.opponent
  and matches.competition = pilot.competition
  and matches.result_score = pilot.score
  and matches.advanced_stats_source_url is null;
