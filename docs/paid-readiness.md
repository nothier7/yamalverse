# Estimate Workers Paid costs from one rehearsal

Use the two `{"metrics":...}` lines from **one** complete [paid staging
rehearsal](cloudflare.md#phase-20-workers-paid-and-release-checks), standard
then custom, one line each. Keep regions and versions separate. Copy only
these scored summaries, never raw Worker tail logs, headers or credentials.
Do not replace the rehearsal exit status with this command's status.

```sh
node scripts/paid-readiness.mjs 1000000 0.01 < metrics.jsonl
```

Inputs are monthly billable Worker requests and the fraction requiring a
full dynamic render (here 1%). Use Worker invocation counts, not visitors,
page views or all CDN requests. [Direct static asset requests are free](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/);
requests that run Worker code to select a prebuilt page still count.

The tool weights the observed fast-path and uncached control CPU means by
that traffic mix. It keeps slow samples, rejects missing or failed invocations
and ignores network wait time. The stress estimate uses the slower of the
two render samples plus 1 ms on both groups for possible timestamp truncation.
Neither is a spending cap, a forecast of traffic, or a release decision.

## Example scenarios, not Yamalverse traffic measurements

[Cloudflare Workers Standard pricing](https://developers.cloudflare.com/workers/platform/pricing/)
includes 10 million requests and 30 million CPU milliseconds per month in
the $5 account fee. Extra millions cost $0.30 for requests and $0.02 for
CPU milliseconds. With illustrative means of 2 ms for fast paths and
300 ms for renders, before taxes:

| Worker requests | Render fraction | CPU ms | Request overage | CPU overage | Total USD |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 million | 1% | 4.98 million | $0 | $0 | $5.00 |
| 10 million | 2% | 79.6 million | $0 | $0.99 | $5.99 |
| 10 million | 10% | 318 million | $0 | $5.76 | $10.76 |
| 15 million | 1% | 74.7 million | $1.50 | $0.89 | $7.39 |

Assumes the full account allowances are available to these requests.
Other Workers, logs, storage, build minutes and external services are not
modeled. The one uncached chart sampled twice is a proxy, not a distribution
of production API routes, cache misses or cold starts. Validate the actual
traffic mix and account usage in Cloudflare after routing changes.
