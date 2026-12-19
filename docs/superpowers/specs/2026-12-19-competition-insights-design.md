# Competition records and Yamalverse Insights

Goal: answer a fan’s question with a match record, then let them explore the evidence. Reuse Big Games' knockout definition and the existing five-minute match log refresh. A set of query-string filters would be quicker but would not provide distinct search results. A separate CMS would duplicate the archive. Instead, use a small, explicit set of server-rendered pages with reusable statistical views and edited stories.

## Records

- /finals: appearances in finals, not a count of team honours. Show the result sequence, team and competition breakdowns and a link to the trophy cabinet.
- /knockouts: all elimination rounds, including finals, with a breakdown from earlier rounds to the final. Count each appearance once, including both legs where played. Exclude league and group games and ordinary qualifiers.
- /competitions: Barcelona and Spain directory covering all recorded competitions. Link seven main competitions at /champions-league, /la-liga, /copa-del-rey, /spanish-super-cup, /world-cup, /euros and /nations-league. Route smaller qualifying and friendly samples to filtered match logs. Separate Barcelona seasons and Spain calendar years. Include stage splits where applicable.
- Each report leads with a direct answer, appearances, goals, assists, minutes, G+A per 90, rated-only average and coverage. Use recorded outcomes including shootouts. Show dated matches with ratings, goals, assists, minutes and links. Allow drilling into the breakdown without indexing arbitrary filters. Use solid text, existing crest and badge treatments, and labelled graphics.

## Editorial

Publish an /insights index and two original analyses, one about how goal contributions are distributed across finals and one comparing Champions League knockout output to the group and league phases. Keep the prose edited, supporting figures updated from the same archive, and sample sizes explicit. Include match links, a source/method note and a small interactive comparison. Do not rely on an OpenAI balance or a new service. Use a readable sports-column layout within the existing site.

## Verification and archive

Use canonical metadata, social descriptions, sitemap and navigation links. Unknown pages return 404; a database outage must not publish zero stats. Test stage membership, missing values, result counts, competition identities, story calculations, HTML discovery, phone layout and production build. Run existing Supabase backfill scripts separately after matching fixture identity, score and direct evidence; skip conflicts and verify public readback. No new schema, paid service, auto-posting or production deploy in this scope.
