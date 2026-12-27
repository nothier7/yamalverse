# Creator Studio billing

Billing is **off by default**. The free editor and waitlist do not require Stripe. No waitlist entry,
redirect, local browser flag or subscription metadata grants Pro. Nothing in this guide authorizes
production changes or charges.

## Isolated setup

1. Review [007: billing](../supabase/migrations/202612270007_creator_billing.sql) and
   [008: kits and private packs](../supabase/migrations/202612270008_creator_kits.sql) independently
   of the waitlist migrations. In a dedicated test project, apply them in that order after confirming
   the target. Use Supabase Auth with email confirmation enabled. For both **Confirm sign up** and
   **Magic link or OTP** templates, include `{{ .Token }}` for the code input, not a link containing a
   session. Use a local mail sink in development. See [Supabase email OTP](https://supabase.com/docs/guides/auth/auth-email-passwordless).
2. In a Stripe sandbox, configure one active **USD 4.99** recurring price: one month, licensed,
   per unit, no tiers, quantity transform, trial, promotions or alternate currencies. Enable cards.
   Use dedicated Studio customers; do not link unrelated subscriptions by email.
   [Configure the default customer portal](https://docs.stripe.com/customer-management/configure-portal)
   to allow payment method changes and cancellation, without plan or quantity changes. Enable
   [one subscription per customer](https://docs.stripe.com/payments/checkout/limit-subscriptions)
   for an additional provider-side safeguard. Use standard Stripe Checkout and portal domains.
3. Register a signed **account** snapshot webhook at `/api/studio/webhook` with no query string.
   Use the API version matching the installed Stripe SDK (`2026-12-16.endive` at introduction).
   For loopback, forward with the Stripe CLI and use its signing secret instead of a Dashboard
   endpoint's secret. Select:
   - `checkout.session.completed`, `customer.deleted`
   - `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`,
     `customer.subscription.paused`, `customer.subscription.resumed`
   - `invoice.paid`, `invoice.payment_failed`, `invoice.voided`
4. Set the following only in the intended environment, then restart or rebuild. Only the two
   `NEXT_PUBLIC_` values belong in the browser. Leave `STUDIO_STRIPE_LIVE` unset in tests.

| Variable | Required value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Same isolated Supabase project, public client key |
| `SUPABASE_SERVICE_ROLE_KEY` | Matching server-only service role |
| `STUDIO_TEST_SUPABASE_URL` | Only for a remote sandbox: exact HTTPS URL of the dedicated test project. Leave unset for loopback. Never point it at production. |
| `STUDIO_STRIPE_SECRET_KEY` | Test secret key (`sk_test_…`) or temporary [claimable sandbox](https://docs.stripe.com/cli/sandbox) key (`rkcs_test_…`); never a publishable key |
| `STUDIO_STRIPE_PRICE_ID` | Matching `price_…` |
| `STUDIO_STRIPE_WEBHOOK_SECRET` | Matching `whsec_…` |
| `STUDIO_BILLING_ENABLED` | Set to `true` last, after setup |

## Verification and operations

For a fresh local project, seed an anonymous-readable `yamal_matches` fixture matching the
[match log fields](../src/app/lib/queries/getMatchLog.ts) **before** opening Studio. The two
Studio migrations create only private resources. An empty log will hide the editor. Use a
reviewed match from the beginning of the archive to exercise verified drops.

Use one loopback origin throughout a test, including the port. Keep the CLI profile private,
outside the repository, and use the same profile for `stripe listen` and `stripe sandbox claim`.
[Claimable sandbox credentials](https://docs.stripe.com/cli/sandbox) expire after seven days.
For browser testing, confirm that Checkout shows **Sandbox** and use only
[Stripe test payment methods](https://docs.stripe.com/testing). An unclaimed sandbox does not
configure a live account. Check the Dashboard's one-subscription setting after claiming.

Run `node --test --experimental-strip-types src/app/lib/studioBilling.test.ts` offline. The SDK
transports are local fixtures. In a separately authorized sandbox test, sign in with a code, check
the signed-in free state, start Checkout in two tabs, verify only one subscription, refresh access,
cancel in the portal and confirm paid-through expiry. Verify a second account cannot read the first
account's kits. Never put bearer tokens, signed links or customer identifiers in analytics or logs.

- `GET /api/studio/billing` returns only `pro` and `canManage`. Same-origin POST accepts only
  `{"action":"checkout"}` or `{"action":"portal"}` and returns a hosted URL. Both require
  `Authorization: Bearer …`; every protected request calls [Supabase getUser](https://supabase.com/docs/reference/javascript/auth-getuser).
  The sole customer mapping is owned by that verified user and scoped to test/live mode.
- Checkout validates the [price](https://docs.stripe.com/api/prices/object) and blocks nonterminal
  subscriptions. Concurrent workers use the same [idempotency key](https://docs.stripe.com/api/idempotent_requests)
  for a given predecessor session. An existing open session is resumed. A conflict may require a retry;
  do not create a second customer or manually grant access.
- Access requires one active subscription with the matching item and paid invoice. A paid result
  is cached for at most 60 seconds and never beyond its item period or scheduled cancellation.
  [Signed events](https://docs.stripe.com/webhooks) only invalidate that cache. Duplicate or
  out-of-order events cannot grant access. A concurrent invalidation rejects an in-flight stale
  refresh. Check failed webhook deliveries and retry after resolving provider or database errors.
- Before removing an Auth account, reconcile and cancel any remaining Stripe billing and remove its
  private packs. The billing foreign key intentionally blocks deletion until a privileged operator
  removes the exact mapping. The application service role cannot delete or reassign a mapping.

**Future launch requires independent approval.** Configure production credentials, portal, webhook
and price separately, verify the public host `https://www.yamalverse.com`, email delivery, rate
limits, terms and cancellation support. Live mode requires both flags
(`STUDIO_BILLING_ENABLED=true` and `STUDIO_STRIPE_LIVE=true`), `VERCEL_ENV=production`, HTTPS
Supabase and a live key. Production rejects test keys and previews reject live keys. Turning the
feature off disables access, portal and webhook handling; it does **not** cancel existing subscriptions.
