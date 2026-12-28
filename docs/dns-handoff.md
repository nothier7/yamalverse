# DNS-only handoff preflight

On 28 December 2026 the registrar delegation changed to
`adaline.ns.cloudflare.com` and `felipe.ns.cloudflare.com`. The .com parent
returned the new pair with a 172800-second TTL. Cloudflare reported the zone
active and zero Worker routes. Both 1.1.1.1 and 8.8.8.8 confirmed the pair.
All seven records are DNS-only. HTTPS still reaches Vercel: the apex
redirects to www with 308, preserving path and query. Retain the Vercel
project, both domain assignments and the original DNS zone for rollback.
If delegation itself fails, the original nameservers are
`ns1.vercel-dns.com` and `ns2.vercel-dns.com`; verify DNSSEC compatibility
at the time of rollback. A Worker rollback alone should not change delegation.

The check below is for **before** a delegation change. Do not substitute
old registrar evidence to make it pass on an active Cloudflare zone.

Run `node scripts/dns-handoff.mjs < evidence.json` with a fresh local,
credential-free snapshot. This command makes **no network calls or changes**.
It exits nonzero on missing, incomplete or mismatched evidence. A passing
comparison does not authorize a nameserver change or a Worker cutover.

The input is one object with:

- `vercel`: `{misconfigured, A, www, signed, ns, records, more}`. Use the two
  recommended A values, recommended www CNAME, verified current DNSSEC state
  and **actual public delegation** (not proposed nameservers). Each record is
  `[name,type,value,ttl]`; apex is `""` or `"@"`. Set `more: null` only after
  checking the complete, unfiltered export.
- `zone`: `{name,type:"full",status:"pending",name_servers,dnssec:"disabled",records,more:null}`.
  Use both assigned Cloudflare nameservers and the entire record list as
  `{name,type,content,ttl,proxied}` with full hostnames. Never infer missing
  proxy flags. The reviewed rollback pins 60 seconds; Auto (`1`) does not
  establish that TTL. Reconcile changes, especially mail, TXT and CAA,
  before updating the baseline. Missing zone means blocked.
- `https`: `{apex:{url,status,location},www:{url,status}}`. Supply independent
  HTTPS probes with redirects disabled for `https://yamalverse.com/chance-creation?view=zones`
  and its exact www equivalent. Expect a 308 to www, then 200.

Programmatically, `checkSource(vercel)` returns the expected seven records
only; `checkHandoff({vercel,zone,https})` enforces the whole comparison.
Both throw on failure. Still query **each** assigned nameserver directly,
verify TLS and report content, and retain the [rollback plan](cloudflare.md#dns-only-transition-and-recovery).
