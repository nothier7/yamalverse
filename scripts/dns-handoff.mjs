import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// Reviewed Vercel rollback, 28 December 2026. Drift requires reviewing a new
// baseline, not deriving both sides of the comparison from the same export.
const domain = 'yamalverse.com';
const nameservers = ['ns1.vercel-dns.com', 'ns2.vercel-dns.com'];
const addresses = ['216.198.79.1', '64.29.17.1'];
const project = '44cb8cf2601b1617.vercel-dns-017.com';
const wildcard = 'cname.vercel-dns-017.com';
const issuers = ['pki.goog', 'sectigo.com', 'letsencrypt.org'];
const report = '/chance-creation?view=zones';

function requireCheck(ok, message) {
  if (!ok) throw new Error(message);
}

function host(name) {
  requireCheck(typeof name === 'string', 'Missing DNS name');
  return name.toLowerCase().replace(/\.$/, '');
}

// A multiset, not just a set: duplicates cannot stand in for missing records.
function same(actual, expected) {
  return Array.isArray(actual) && actual.length === expected.length &&
    JSON.stringify([...actual].sort()) === JSON.stringify([...expected].sort());
}

function record(name, type, content) {
  return { name, type, content, ttl: 60, proxied: false };
}

function key({ name, type, content, ttl }) {
  requireCheck(typeof content === 'string', 'Missing DNS record content');
  const value = type === 'CNAME' || type === 'ALIAS' ? host(content) : content;
  return JSON.stringify([host(name), type, value, ttl]);
}

export function checkSource(vercel) {
  requireCheck(vercel?.misconfigured === false, 'Vercel origin not verified');
  requireCheck(vercel.signed === false, 'Current DNSSEC state is not unsigned');
  requireCheck(same(vercel.ns?.map(host), nameservers), 'Current delegation is not the Vercel pair');
  requireCheck(same(vercel.A, addresses) && host(vercel.www) === project, 'Vercel targets changed');
  requireCheck(vercel.more === null && Array.isArray(vercel.records), 'Incomplete Vercel export');
  const source = vercel.records.map(row => {
    requireCheck(Array.isArray(row) && row.length === 4, 'Invalid Vercel record');
    const [label, type, content, ttl] = row;
    requireCheck(['', '@', '*'].includes(label), 'Unreviewed Vercel name; reconcile mail and verification records');
    return key({ name: label === '*' ? '*.' + domain : domain, type, content, ttl });
  });
  const caa = issuers.map(issuer => record(domain, 'CAA', '0 issue "' + issuer + '"'));
  const baseline = [record(domain, 'ALIAS', project), record('*.' + domain, 'ALIAS', wildcard), ...caa];
  requireCheck(same(source, baseline.map(key)), 'Vercel records changed; reconcile all records including mail');
  return [
    ...addresses.map(ip => record(domain, 'A', ip)), ...caa,
    record('*.' + domain, 'CNAME', wildcard), record('www.' + domain, 'CNAME', project),
  ];
}

export function checkHandoff({ vercel, zone, https } = {}) {
  const expected = checkSource(vercel);
  requireCheck(zone && host(zone.name) === domain && zone.type === 'full' && zone.status === 'pending',
    'Missing full pending Cloudflare zone');
  requireCheck(zone.dnssec === 'disabled', 'Cloudflare DNSSEC not verified disabled');
  const assigned = zone.name_servers?.map(host);
  requireCheck(assigned?.length === 2 && new Set(assigned).size === 2 &&
    assigned.every(ns => /^[a-z][a-z0-9-]{0,61}[a-z0-9]\.ns\.cloudflare\.com$/.test(ns)),
  'Invalid pending Cloudflare nameservers');
  requireCheck(zone.more === null && Array.isArray(zone.records), 'Incomplete Cloudflare export');
  requireCheck(zone.records.every(row => row?.proxied === false), 'Expected explicit DNS-only records');
  requireCheck(same(zone.records.map(key), expected.map(key)), 'Cloudflare records or TTLs differ from rollback');

  const canonical = 'https://www.' + domain + report;
  requireCheck(https?.apex?.url === 'https://' + domain + report && https.apex.status === 308 &&
    https.apex.location === canonical, 'Apex must preserve the report path and query with 308');
  requireCheck(https.www?.url === canonical && https.www.status === 200, 'Canonical www report did not return 200');
  return { ready: true, recordCount: expected.length, pendingNameservers: assigned };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log(JSON.stringify(checkHandoff(JSON.parse(readFileSync(0, 'utf8')))));
  } catch (error) {
    console.error('Handoff blocked:', error instanceof SyntaxError ? 'Invalid evidence JSON' : error.message);
    process.exitCode = 1;
  }
}
