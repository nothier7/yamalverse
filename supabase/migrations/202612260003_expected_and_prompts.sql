begin;
set local lock_timeout = '5s';

alter table public.yamal_matches
  add column fotmob_xg numeric,
  add column fotmob_npxg numeric,
  add column fotmob_xa numeric,
  add column expected_source_url text,
  add constraint yamal_expected_evidence_check check (
    (fotmob_xg is null and fotmob_npxg is null and fotmob_xa is null and expected_source_url is null)
    or (expected_source_url is not null
      and expected_source_url ~ '^https://www[.]fotmob[.]com/match/[0-9]+([?][^[:space:]]+)?$'
      and (fotmob_xg is not null or fotmob_xa is not null)
      and (fotmob_xg is null or fotmob_xg between 0 and 30)
      and (fotmob_npxg is null or (fotmob_xg is not null and fotmob_npxg between 0 and fotmob_xg))
      and (fotmob_xa is null or fotmob_xa between 0 and 30))
  );

alter table public.engagement_daily
  drop constraint engagement_daily_surface_check,
  add constraint engagement_daily_surface_check check (surface in (
    'big-games', 'opponents', 'matches', 'yamal-vs-messi', 'yamal-vs-ronaldo',
    'yamal-vs-messi-vs-ronaldo', 'top-right-lamine', 'playmaking', 'shooting',
    'fouls-drawn', 'passing', 'defense', 'dribbles', 'coverage', 'support', 'other'
  )),
  drop constraint engagement_daily_action_check,
  add constraint engagement_daily_action_check check (action in (
    'filter', 'compare', 'preview', 'copy_link', 'copy_image', 'download',
    'share', 'arrival', 'match_open', 'support_click',
    'prompt_view', 'prompt_dismiss', 'prompt_click'
  ));

commit;
