alter table public.yamal_matches
  add column key_passes smallint check (key_passes >= 0),
  add column big_chances_created smallint check (big_chances_created >= 0),
  add column duels_won smallint check (duels_won >= 0),
  add column duels_attempted smallint check (duels_attempted >= 0),
  add column fouls_drawn smallint check (fouls_drawn >= 0),
  add column penalties_won smallint check (penalties_won >= 0),
  add column crosses_completed smallint check (crosses_completed >= 0),
  add column crosses_attempted smallint check (crosses_attempted >= 0),
  add column advanced_stats_source_url text,
  add constraint yamal_matches_advanced_duels_check check (
    duels_attempted is null or (duels_won is not null and duels_won <= duels_attempted)
  ),
  add constraint yamal_matches_advanced_crosses_check check (
    crosses_attempted is null or (crosses_completed is not null and crosses_completed <= crosses_attempted)
  ),
  add constraint yamal_matches_advanced_stats_source_check check (
    (num_nonnulls(key_passes, big_chances_created, duels_won, duels_attempted,
      fouls_drawn, penalties_won, crosses_completed, crosses_attempted) = 0
      and advanced_stats_source_url is null)
    or (num_nonnulls(key_passes, big_chances_created, duels_won, duels_attempted,
      fouls_drawn, penalties_won, crosses_completed, crosses_attempted) > 0
      and advanced_stats_source_url is not null
      and advanced_stats_source_url ~ '^https://www[.]sofascore[.]com/(football/match|news)/[^[:space:]]+$')
  );
