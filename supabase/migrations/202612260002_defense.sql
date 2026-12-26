begin;
set local lock_timeout = '5s';

alter table public.yamal_matches
  add column ball_recoveries integer,
  add column ball_recoveries_source_url text,
  add constraint yamal_ball_recoveries_check check (
    (ball_recoveries is null and ball_recoveries_source_url is null)
    or (ball_recoveries is not null and ball_recoveries >= 0
      and ball_recoveries_source_url is not null
      and ball_recoveries_source_url ~ '^https://(www\.)?(fotmob\.com|fbref\.com)/[^[:space:]]+$')
  );

alter table public.engagement_daily
  drop constraint engagement_daily_surface_check,
  add constraint engagement_daily_surface_check check (surface in (
    'big-games', 'opponents', 'matches', 'yamal-vs-messi', 'yamal-vs-ronaldo',
    'yamal-vs-messi-vs-ronaldo', 'top-right-lamine', 'playmaking', 'shooting',
    'fouls-drawn', 'passing', 'defense', 'support', 'other'
  ));

commit;
