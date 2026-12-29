# Automatic appearance imports

Run an append-only importer on main before the existing post-match reports, with a read-only preview by default. Use GitHub's scheduler and existing Supabase secrets, not a public write endpoint or a paid model. Keep the manual SofaScore importer available for reviewed data.

- Check Barcelona and Spain results from ESPN after two hours. Only confirmed appearances in finished supported matches qualify. Ignore unused substitutes, absences and club friendlies.
- Verify the exact kickoff, teams, score, player, lineup, goals and standard assists against FotMob and the existing event reconciler. Never use fantasy assists or copy FotMob ratings into SofaScore fields.
- Use the existing match validator, archive spelling, season, matchweek and consecutive ID rules. Missing provider-specific stats stay null. Stop on disagreements; a late report can retry without overwriting reviewed data.
- Isolate the service credential to a protected scheduled main run. Manual dispatch is preview-only. Reuse post-match publication for reports, cache refreshes and videos.
- Verify with offline synthetic reports, duplicate and concurrent retries, live read-only replays and a no-new-game preview. Never use a production write as a test.
