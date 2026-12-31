# Cloudflare public data replica

Supabase owns match edits, imports and engagement writes. The honours catalogue
comes from `src/app/honours/honoursData.ts`. Only the production Worker has the
`YV_PUBLIC_DB` binding. Never put accounts, keys, IP addresses or individual
visitor events into this database.

## What refreshes

- Next builds reuse the checked, private prebuild file. At runtime a warm Worker
  can reuse public match rows for five minutes. On the next read it checks the
  Supabase archive revision. An unchanged revision needs no full-table transfer.
- A changed revision bypasses the old prebuilt archive. D1 stores at most four
  complete versions. A miss reads the reviewed anonymous projection from
  Supabase, checks the exact count and revision on both sides, and verifies
  the D1 copy by reading it back. No scheduler or extra import hook is needed.
  The first request after an edit does the work; concurrent locations may race.
- A D1 outage leaves verified source rows usable and retries publication on the
  next check. A missing marker, unreviewed column, invalid response or unavailable
  binding falls back to the normal Supabase query. Update the reviewed column
  list and schema checks deliberately before adding a public match column.
- Engagement mirroring runs after a successful write and only upserts absolute
  daily totals. A mirror failure must never retry the original increment.
  Reconcile missed counters and catalogue edits with the reports command below.

## Rehearse, verify, repair

From the repository root, with Wrangler signed in to the reviewed account:

```sh
node --env-file=.env scripts/d1-matches.mjs --verify
node --experimental-strip-types --env-file-if-exists=.env scripts/d1-reports.mjs --remote --verify
```

Omit all script flags for a local rehearsal. The reports command needs server
access to aggregate counts unless using `--honours-only`. To seed or reconcile
an inspected difference, replace `--verify` with `--apply` for the affected
command, then verify again. The CLI will not overwrite a conflicting match
revision. Investigate a stable mismatch instead of deleting rows or lowering
counter totals. A change during comparison can require a fresh comparison.

## Release and monitor

Use the protected Cloudflare release. Check the exact D1 binding on the
candidate, a match detail, the match log, MOTM filters, and a correction after
the next refresh. Watch for replica warnings and compare the following full
day of Supabase Data API egress and full-log requests to the previous day at
similar traffic. A 95% reduction is a target, not a measured result. Reporting
mirrors do not replace operational writes or authentication. Roll back by
restoring the previous Worker version, without changing either database.
