begin;
set local lock_timeout = '5s';

-- Replace only the surface allowlist; the original actions, grants, RLS and counters stay intact.
alter table public.engagement_daily
  drop constraint engagement_daily_surface_check,
  add constraint engagement_daily_surface_check check (surface in (
    'big-games', 'opponents', 'matches', 'yamal-vs-messi', 'yamal-vs-ronaldo',
    'yamal-vs-messi-vs-ronaldo', 'top-right-lamine', 'playmaking', 'shooting',
    'fouls-drawn', 'support', 'other'
  ));

commit;
