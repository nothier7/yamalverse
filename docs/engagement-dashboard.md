# Private engagement dashboard

From the repository root, run `npm run report:engagement` with the same local
`NEXT_PUBLIC_SUPABASE_URL` and **server-only** `SUPABASE_SERVICE_ROLE_KEY`
used by `npm run report:donations`. Set them in the environment or the ignored
root `.env`. Never put the service key in a public variable.

Open `.superpowers/engagement/index.html` directly in a browser. Only generation
requires access to Supabase. The HTML includes the counts, controls and Geist
fonts; it needs no server, API route, credentials or network connection. Keep
this ignored file private. Anyone with a copy can read **all 180 days**, even
when the display is filtered. To refresh, rerun the command and reload the file.
A failed refresh leaves the previous snapshot in place; check its UTC timestamp.

## Reading the report

- Choose 7, 28 (default) or 90 UTC dates, including the partial day of generation.
  Gold bars show the selected period. Blue bars show the immediately preceding
  period of the same length. Hover, tap or use the slider's arrow keys to inspect
  a day and its counterpart. Change is relative to the earlier total, with no
  percentage when that baseline is missing.
- Feature and action filters narrow the trend and breakdown. Sort by feature,
  action or either count using the column headers. Feature totals always show
  **all actions** for the chosen feature and period. Prompt click-through rate
  is total prompt clicks divided by total prompt views, or a dash without views.
  Ordinary support clicks exclude prompts. Neither click confirms a donation.
- The command reads only `day, surface, action, total` from `engagement_daily`.
  Counts are best-effort events, not visits, unique people or returning users.
  A link copy need not lead to a share. Tagged arrivals include reloads and
  cannot be attributed to individual share events.
- To review comparisons, select one feature and compare previews, downloads,
  captions copied, Reddit or X draft opens and tagged arrivals. Draft opens
  are outbound clicks, not confirmed posts. Downloads count a browser request,
  not a completed save. Young stars · clubs is separate from Young stars · caps
  from the sharing release onward; earlier Young stars counts include both.
- Featured comparison opens belong to Home. A tagged calendar reminder may
  land under Calendar before kickoff or Matches after a verified report is
  available. Add those two reminder counts for the total.
- Select **Creator Studio** to compare opens, PNG and video export requests,
  Creator previews, waitlist opens and accepted waitlist requests. Requests
  do not confirm saved files. Accepted responses include repeat submissions;
  they are not unique addresses, payments or a visitor conversion rate.
  No email, social handle, caption text or waitlist record is in the report.
  Apply [the Studio engagement migration](../supabase/migrations/202612270006_studio_engagement.sql)
  before deploying: unsupported counts are not relabeled as Other or Downloads.
- A zero means no event was recorded. Days without activity, collection gaps
  and periods before tracking started are indistinguishable. New features only
  get separate counts once the site and database support them. Older events
  remain in their original groups, including **Other**. Treat comparisons across
  changes in tracking or sparse periods cautiously.
