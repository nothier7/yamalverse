begin;
set local lock_timeout = '5s';
alter table public.engagement_daily
  drop constraint engagement_daily_surface_check,
  add constraint engagement_daily_surface_check check (surface in (
    'big-games', 'opponents', 'matches', 'yamal-vs-messi', 'yamal-vs-ronaldo',
    'yamal-vs-messi-vs-ronaldo', 'top-right-lamine', 'playmaking', 'shooting',
    'fouls-drawn', 'passing', 'defense', 'dribbles', 'coverage', 'support', 'other',
    'chart-builder', 'young-stars', 'calendar', 'stat-cards', 'progression',
    'club', 'international', 'home', 'young-stars-club', 'honours',
    'speed', 'euros', 'champions-league', 'world-cup', 'milestones',
    'pitch-maps', 'movement', 'availability'
  )),
  drop constraint engagement_daily_action_check,
  add constraint engagement_daily_action_check check (action in (
    'filter', 'compare', 'preview', 'copy_link', 'copy_image', 'download',
    'share', 'arrival', 'match_open', 'support_click',
    'prompt_view', 'prompt_dismiss', 'prompt_click',
    'caption_copy', 'reddit_open', 'x_open', 'featured_open', 'reminder_open',
    'finding_view', 'finding_open', 'finding_arrival', 'story_open'
  ));
commit;
