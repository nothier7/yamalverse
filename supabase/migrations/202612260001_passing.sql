begin;
set local lock_timeout = '5s';

alter table public.yamal_matches
  add column pitchapi_match_id text,
  add column pitchapi_progressive_passes integer,
  add column pitchapi_progressive_carries integer,
  add constraint yamal_pitchapi_progression_check check (
    (pitchapi_match_id is null and pitchapi_progressive_passes is null and pitchapi_progressive_carries is null)
    or (pitchapi_match_id is not null and pitchapi_match_id ~ '^m_[A-Za-z0-9_]+$'
        and pitchapi_progressive_passes is not null and pitchapi_progressive_passes >= 0
        and pitchapi_progressive_carries is not null and pitchapi_progressive_carries >= 0)
  ),
  add constraint yamal_pitchapi_match_unique unique (pitchapi_match_id);

alter table public.engagement_daily
  drop constraint engagement_daily_surface_check,
  add constraint engagement_daily_surface_check check (surface in (
    'big-games', 'opponents', 'matches', 'yamal-vs-messi', 'yamal-vs-ronaldo',
    'yamal-vs-messi-vs-ronaldo', 'top-right-lamine', 'playmaking', 'shooting',
    'fouls-drawn', 'passing', 'support', 'other'
  ));

commit;
