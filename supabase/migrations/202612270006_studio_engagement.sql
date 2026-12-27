begin;
set local lock_timeout = '5s';
alter table public.engagement_daily
  drop constraint engagement_daily_surface_check,
  add constraint engagement_daily_surface_check check (surface in (
    'big-games', 'opponents', 'matches', 'yamal-vs-messi', 'yamal-vs-ronaldo',
    'yamal-vs-messi-vs-ronaldo', 'top-right-lamine', 'playmaking', 'shooting',
    'fouls-drawn', 'passing', 'defense', 'dribbles', 'coverage', 'support', 'other',
    'chart-builder', 'young-stars', 'calendar', 'stat-cards', 'studio', 'progression',
    'club', 'international', 'home', 'young-stars-club', 'honours',
    'speed', 'euros', 'champions-league', 'world-cup', 'milestones',
    'pitch-maps', 'movement', 'availability',
    'chemistry', 'attacking-threat', 'finishing'
  )),
  drop constraint engagement_daily_action_check,
  add constraint engagement_daily_action_check check (action in (
    'filter', 'compare', 'preview', 'copy_link', 'copy_image', 'download',
    'share', 'arrival', 'match_open', 'support_click',
    'prompt_view', 'prompt_dismiss', 'prompt_click',
    'caption_copy', 'reddit_open', 'x_open', 'featured_open', 'reminder_open',
    'finding_view', 'finding_open', 'finding_arrival', 'story_open',
    'studio_open', 'export_png', 'export_video', 'creator_preview', 'waitlist_open', 'waitlist_accepted'
  )),
  drop constraint if exists engagement_daily_studio_check,
  add constraint engagement_daily_studio_check check (surface = 'studio' or action not in (
    'studio_open', 'export_png', 'export_video', 'creator_preview', 'waitlist_open', 'waitlist_accepted'
  ));
commit;
