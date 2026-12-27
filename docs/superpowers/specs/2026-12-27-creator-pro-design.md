# Creator Pro · Studio phase 2

Keep the existing navy editor, anonymous free exports and comparison links. No live billing changes, purchases, outbound campaigns or new production configuration in this build. The already requested Phase 1 migrations are independent of Pro.

## Decisions

Use hosted subscription checkout and the billing portal, with the subscription price configured on the server (USD 4.99 monthly). A self-built card form would increase risk; a payment link alone would not securely tie a purchase to a creator. Use Supabase Auth for identity. Validate users and entitlements on the server; no unlock via query parameters, redirect, browser storage or waitlist. Retain the free experience during provider failure. No customer data in tracking or shared URLs.

Use the existing editor for saved brand kits (colors, local raster logo, handle and alternative layouts) and clean exports. A Pro creator should be able to export the entire comparison pack in one action. Make new appearances available automatically in a private in-app inbox with the selected preset. Generate video on demand to avoid background rendering costs and storing personalized files publicly. The separate public post-match workflow stays branded. No automatic marketing email.

## Build order and acceptance

1. Apply and verify only the two previously approved storage and analytics migrations. Verify project identity before writes.
2. Build account and subscription routes, protected brand kits and server-authorized delivery in isolated slices. Provide any additional SQL as a separate migration for review. Keep provider integrations dormant without configuration.
3. Exercise signup gates, unauthorized and expired access, duplicate provider events, exports, pack cutoffs and namespace isolation. Test locally with non-live fixtures. Validate the production build, types and full suite; report configuration and deployment gaps explicitly. Continue evidence-based research in parallel; no inferred assists or production data edits.
