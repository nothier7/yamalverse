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

## Reproduce the Studio scroll lock

Load `/studio` in a fresh tab.

1. Select **Explore Creator Pro**.
2. Select **Join the founding creator waitlist**. Leave the form empty.
3. Press Escape or select **Close waitlist**. Try to scroll up.

For a second test, reload the page. Open and close **Join waitlist** directly.
Scrolling works. Repeat steps 1 to 3 without reloading the page.

In local Chromium, the dialog switch left focus on the body and
`document.body.style.overflow` set to `hidden` after both dialogs closed.
The wheel and Page Up failed at 1280 px. A swipe failed at 360 px on both
the first and second tests.

Previously, `Waitlist.tsx` read the locked value in a layout effect before
the account dialog restored the original value in a passive effect.
Both dialogs now use `useStudioDialog` so the outgoing dialog releases
its lock before the incoming dialog reads the previous value.

Regression check: while the waitlist is open, the email field has focus
and the background stays put. After closing, no modal remains open, the
original inline overflow value is restored and the page scrolls with a
wheel, Page Up or a swipe. Keyboard focus returns to the original opener.
