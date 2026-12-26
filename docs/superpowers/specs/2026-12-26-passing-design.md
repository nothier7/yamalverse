# Passing and ball progression

Goal: separate how often Yamal completes a pass from how he advances the ball. Reuse the compact bilingual report shell, with team, season or calendar year, competition and source in the URL. Compare weighted completion, completed passes per 90 and progress by pass vs carry on the same minutes. Show a paired chart by period, match rankings and a filtered 1200×630 card. Translate labels and preserve filters in links. Include navigation, SEO and analytics.

A single combined progression trend would join incompatible definitions. Instead show either PitchAPI or the historical match log, never add them together. Default to PitchAPI when available, preserve explicit selections and mark uncovered games. Keep pass accuracy independent of progression coverage. Never substitute attempted passes, possession or dribbles.

Implementation checklist:
1. Restore matched FBref pairs from primary archived tables. Isolate reviewed placeholders from genuine zeros, preserve uncertain raw values and reject impossible future imports.
2. Add separate nullable PitchAPI fields with fixture identity and paired validation. Verify every report against the recorded player, date, opponent, team and team-first score. Extend the engagement constraint without resetting existing counts.
3. Refresh missing PitchAPI records from the existing provider job and support a guarded manual dry run. Verify persisted values through the public client. Document outstanding gaps.
4. Share filter parsing and presentation between reports. Check weighting, missing coverage, filtered previews, locale, mobile, production build, archive audit and crawl.
