# Production follow-up

Use the existing Workers version release path, not a second deployment provider.
Routine pushes to protected main should run checks, build and validate the exact
candidate before publishing. Keep the reviewed production environment available
for sensitive changes. Avoid exposing the account-wide token to app builds.
Watch the canonical production host, not a preview. After promotion, retry
transient failures and only restore the verified previous version if this
release is still active. Outside a release, report health failures without
blindly rolling back unrelated work.

Reuse only verified, current public PNGs for matches, social posters and
charts. Recompute manifests and selection checks, and fall back to rendering
on cache misses. Measure cold versus warm builds rather than assuming a target.

Verify Cloudflare Web Analytics separately from request counts. Load optional
GA4 only after opt-in, without private inputs. Monitor public canonical URLs,
Google verification and sitemap health. Remove only the erroneous /big-games
sitemap submission, never the indexed page.

Reproduce the Studio scroll issue using real interactions and identify the
affected controls. Preserve keyboard interaction and ordinary page scrolling.
No payments, monetization changes or new paid services.
