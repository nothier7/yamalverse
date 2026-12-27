# Run private Creator Pro packs

Leave the worker off to keep video generation on demand. The worker adds compute and storage costs. Use it only on an approved private host. Never add its credentials or output to the public comparison workflow.

## Test without credentials

1. Use Node 22.23 or a compatible version. Install the locked dependencies, including `@napi-rs/canvas`.
2. Put FFmpeg with `libx264` and FFprobe on the host's search path. For other locations, set `FFMPEG_PATH` and `FFPROBE_PATH` to trusted binaries.
3. Run the fixture test from the project root. The test uses simulated accounts, billing, and storage. It encodes real videos and removes the temporary files.

```sh
STUDIO_TEST_ENCODER=true node --test --experimental-strip-types scripts/creator-packs.test.mjs
```

## Enable a private run

1. Deploy the same reviewed revision as Studio. Confirm that the project has the [billing](../supabase/migrations/202612270007_creator_billing.sql) and [kit](../supabase/migrations/202612270008_creator_kits.sql) migrations.
2. Verify that only the service role can access the private `creator-packs` bucket. Confirm that the bucket accepts only `application/zip` and limits objects to 50,000,000 bytes.
3. Use the host's secret store for the [Studio billing configuration](../src/app/lib/studioBillingStripe.ts). Keep test and live projects separate. Disable request tracing and body logs. Use a private temporary directory.
4. Set `STUDIO_CREATOR_PACKS_ENABLED=true` on that host only. For an approved live worker use the same explicit production-mode settings as billing (including `VERCEL_ENV=production`) on a private machine outside Vercel. Set `STUDIO_PACK_DOWNLOADS_ENABLED=true` on the web app only when the worker is ready. The app always offers on-demand export.
5. Run after a verified match, or schedule on the trusted machine with the checkout kept in sync. For example, in a private runner with secrets supplied outside the command: `*/30 * * * * cd /srv/yamalverse && flock -n /srv/yamalverse-worker.lock timeout 25m node --experimental-strip-types scripts/creator-packs.mjs`. Existing packs are skipped. Only the latest verified fixture is automated; the whole archive remains available on demand.

```sh
node --experimental-strip-types scripts/creator-packs.mjs
```

The worker uses the latest appearance that matches the reviewed archive. It checks the paid subscription and slot 1 before and after rendering. It uses the kit's language for three silent MP4s and `captions.txt`. Only the authenticated download route can deliver the ZIP to a creator. The worker sends no email.

## Retry or stop a run

Check the `published`, `skipped`, and `failed` counts. A nonzero exit means the worker could not run or at least one pack failed. Check the bucket settings, billing connection, match records, and encoder test before retrying. Repeat the same command. The worker skips existing files and never overwrites a ZIP.

To stop automatic runs, disable the schedule and unset `STUDIO_CREATOR_PACKS_ENABLED`. Wait for any active process to finish before you clean up.

## Remove expired files

Set a retention period before you enable the schedule. The worker does not delete stored packs. A kit change makes old revisions inaccessible through Studio but leaves the objects in storage.

1. List the exact objects due for removal in `creator-packs`. Include old revisions and packs for deleted accounts. Keep the inventory private.
2. Check each key against [packPath](../src/app/lib/studioDelivery.ts). If you delete the current revision, the next run can regenerate it for an eligible creator.
3. Review the list before removal. Use the Storage API to remove only the approved keys. Verify that the objects are gone.
4. If a process stopped unexpectedly, check its private temporary directory for leftover `creator-pack-` folders. Remove only the folders that belong to that stopped process.
