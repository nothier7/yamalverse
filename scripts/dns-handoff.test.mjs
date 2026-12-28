import test from 'node:test';
import assert from 'node:assert/strict';
import { checkHandoff, checkSource } from './dns-handoff.mjs';

const apex = 'yamalverse.com';
const www = '44cb8cf2601b1617.vercel-dns-017.com';
const wildcard = 'cname.vercel-dns-017.com.';
const caa = ['pki.goog', 'sectigo.com', 'letsencrypt.org'].map(issuer => '0 issue "' + issuer + '"');
const url = 'https://www.yamalverse.com/chance-creation?view=zones';

function evidence() {
  return {
    vercel: {
      misconfigured: false, A: ['216.198.79.1', '64.29.17.1'], www: www + '.', signed: false,
      ns: ['ns1.vercel-dns.com', 'ns2.vercel-dns.com'],
      records: [['', 'ALIAS', www, 60], ['*', 'ALIAS', wildcard, 60], ...caa.map(v => ['', 'CAA', v, 60])],
      more: null,
    },
    zone: {
      name: apex, type: 'full', status: 'pending', dnssec: 'disabled', more: null,
      name_servers: ['one.ns.cloudflare.com', 'two.ns.cloudflare.com'],
      records: [
        [apex, 'A', '64.29.17.1'], [apex, 'A', '216.198.79.1'],
        ['www.' + apex, 'CNAME', www], ['*.' + apex, 'CNAME', wildcard],
        ...caa.map(v => [apex, 'CAA', v]),
      ].map(([name, type, content]) => ({ name, type, content, ttl: 60, proxied: false })),
    },
    https: {
      apex: { url: url.replace('www.', ''), status: 308, location: url },
      www: { url, status: 200 },
    },
  };
}

test('the five reviewed Vercel entries yield exactly seven unproxied records, independent of order', () => {
  const input = evidence();
  const before = structuredClone(input);
  assert.deepEqual(checkHandoff(input), { ready: true, recordCount: 7, pendingNameservers: input.zone.name_servers });
  assert.deepEqual(input, before);
  assert.equal(checkSource(input.vercel).length, 7);
  input.zone.records[2].content = www.toUpperCase() + '.';
  input.zone.records.reverse();
  assert.ok(checkHandoff(input).ready);
});

for (const [problem, mutate] of Object.entries({
  'unconfigured project': s => { s.vercel.misconfigured = true; },
  'unsigned state unknown': s => { delete s.vercel.signed; },
  'changed delegation': s => { s.vercel.ns = s.zone.name_servers; },
  'new project target': s => { s.vercel.www = 'other.vercel-dns-017.com'; },
  'changed wildcard': s => { s.vercel.records[1][2] = www; },
  'changed A target': s => { s.vercel.A[1] = '192.0.2.1'; },
  'mail not represented in rollback': s => s.vercel.records.push(['', 'MX', '10 mail.example.org', 60]),
  'verification not represented in rollback': s => s.vercel.records.push(['_test', 'TXT', 'key', 60]),
  'missing CAA': s => s.vercel.records.pop(),
  'incomplete origin export': s => { s.vercel.more = 5; },
  'absent zone': s => { delete s.zone; },
  'wrong zone': s => { s.zone.name = 'other.com'; },
  'active zone': s => { s.zone.status = 'active'; },
  'partial zone': s => { s.zone.type = 'partial'; },
  'DNSSEC pending': s => { s.zone.dnssec = 'pending'; },
  'nameserver lookalike': s => { s.zone.name_servers[1] += '.example'; },
  'duplicate nameservers': s => { s.zone.name_servers[1] = s.zone.name_servers[0]; },
  'unknown pagination': s => { delete s.zone.more; },
  'proxy enabled': s => { s.zone.records[2].proxied = true; },
  'proxy missing': s => { delete s.zone.records[0].proxied; },
  'missing apex': s => s.zone.records.shift(),
  'duplicate in place of CAA': s => { s.zone.records[6] = s.zone.records[5]; },
  'extra record': s => s.zone.records.push({ ...s.zone.records[0], type: 'TXT' }),
  'unknown auto TTL': s => { s.zone.records[0].ttl = 1; },
  'different destination': s => { s.zone.records[2].content = wildcard; },
  'temporary redirect': s => { s.https.apex.status = 307; },
  'lost path': s => { s.https.apex.url = 'https://yamalverse.com/'; },
  'lost query': s => { s.https.apex.location = url.split('?')[0]; },
  'off-site final URL': s => { s.https.www.url = 'https://example.org/'; },
  'failed report': s => { s.https.www.status = 404; },
  'no HTTPS probes': s => { delete s.https; },
})) {
  test('handoff blocks: ' + problem, () => {
    const input = evidence();
    mutate(input);
    assert.throws(() => checkHandoff(input));
  });
}
