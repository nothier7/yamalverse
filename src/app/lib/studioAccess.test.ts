import assert from 'node:assert/strict';
import test from 'node:test';
import { createWorkspace } from './studioAccess.ts';
import { defaultBrand } from './studioBrand.ts';
import { readWorkspace, type Kit } from './studioWorkspace.ts';

const endpoint = 'https://example.test/api/studio/workspace';
const kit: Kit = { slot: 1, name: 'Home', brand: defaultBrand, locale: 'fr' };
const drop = { id: 128, date: '2023-04-29', opponent: 'Betis', games: 1 };
const actions = [undefined, { action: 'save', kit }, { action: 'delete', slot: 1 }, { action: 'export' },
  { action: 'pack', id: drop.id }, { action: 'delivery', id: drop.id }];

function request(body?: unknown) {
  return new Request(endpoint, body === undefined ? {} : {
    method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify(body),
  });
}

type Access = Parameters<typeof createWorkspace>[0];

function fixture() {
  const calls: string[] = [];
  const records = new Map<string, Kit[]>();
  const account = { userId: 'alice', pro: true };
  const access: Access = {
    member: async () => account,
    drops: async () => { calls.push('drops'); return [drop]; },
    list: async user => { calls.push('list:' + user); return records.get(user) ?? []; },
    save: async (user, value) => {
      calls.push('save:' + user);
      records.set(user, [...(records.get(user) ?? []).filter(k => k.slot !== value.slot), value]);
    },
    remove: async (user, slot) => {
      calls.push('remove:' + user);
      records.set(user, (records.get(user) ?? []).filter(k => k.slot !== slot));
    },
    delivery: async (user, preset, match) => {
      calls.push('delivery:' + user);
      return 'https://example.test/' + user + '/' + preset.slot + '/' + match.id;
    },
  };
  return { workspace: createWorkspace(access), access, account, calls, records };
}

test('all workspace actions recheck membership before accessing kits, drops or delivery', async () => {
  const { workspace, access, account, calls } = fixture();
  assert.deepEqual(await (await workspace(request({ action: 'export' }))).json(), { ok: true });
  account.pro = false;
  for (const body of actions) {
    const denied = await workspace(request(body));
    assert.equal(denied.status, 403);
    assert.equal(denied.headers.get('cache-control'), 'private, no-store');
  }
  for (const status of [401, 503]) {
    access.member = async () => Response.json({ ok: false }, { status });
    for (const body of actions) assert.equal((await workspace(request(body))).status, status);
  }
  assert.deepEqual(calls, []);
});

test('two creators can independently read, update and delete the same kit slot', async () => {
  const { workspace, account } = fixture();
  const read = async (body?: unknown) => {
    const response = await workspace(request(body));
    assert.equal(response.status, 200);
    return readWorkspace(await response.json());
  };
  const other = { ...kit, name: 'Away', locale: 'ca' };
  await read({ action: 'save', kit: { ...kit, name: '  Home  ' } });
  account.userId = 'bob';
  assert.deepEqual(await read(), { kits: [], drops: [drop] });
  await read({ action: 'save', kit });
  assert.deepEqual((await read({ action: 'save', kit: other }))?.kits, [other]);
  account.userId = 'alice';
  assert.deepEqual((await read())?.kits, [kit]);
  assert.deepEqual((await read({ action: 'delete', slot: 1 }))?.kits, []);
  account.userId = 'bob';
  assert.deepEqual((await read())?.kits, [other]);
});

test('reject injected identity, invalid slots, names, brand and actions without touching storage', async () => {
  const { workspace, calls } = fixture();
  const invalid = [
    ...actions.slice(1).map(action => ({ ...action, userId: 'bob' })),
    ...[0, 4, 1.5, '1', null].flatMap(slot => [
      { action: 'delete', slot }, { action: 'save', kit: { ...kit, slot } },
    ]),
    ...[' ', 'a'.repeat(31), 'foo\u200b', '<name>', 'a\nb'].map(name => ({ action: 'save', kit: { ...kit, name } })),
    ...[{ user_id: 'bob' }, { locale: 'xx' }, { brand: { ...defaultBrand, pro: true } },
      { brand: { ...defaultBrand, logo: 'https://example.test/logo.png' } }].map(change =>
      ({ action: 'save', kit: { ...kit, ...change } })),
    { action: 'delivery', id: drop.id, path: 'bob/128.zip' }, { action: 'export', pro: true },
    { action: 'pack', id: -1 }, { action: 'pack', id: 2 ** 53 }, { action: 'unknown' }, null,
  ];
  for (const body of invalid) assert.equal((await workspace(request(body))).status, 400);
  assert.equal((await workspace(new Request(endpoint + '?userId=bob'))).status, 400);
  assert.equal((await workspace(new Request(endpoint, { headers: { 'sec-fetch-site': 'cross-site' } }))).status, 403);
  assert.equal((await workspace(new Request(endpoint, { method: 'PUT' }))).status, 405);
  assert.deepEqual(calls, []);
});

test('measure actual JSON bytes, tolerate the limit and reject invalid bodies', async () => {
  const { workspace, calls } = fixture();
  const post = (body: BodyInit, type = 'application/json') => workspace(new Request(endpoint, {
    method: 'POST', headers: { 'content-type': type, 'content-length': '1' }, body,
  }));
  const padded = JSON.stringify({ action: 'export' }).padEnd(74_000);
  assert.equal((await post(padded)).status, 200);
  assert.equal((await post(padded + ' ')).status, 400);
  assert.equal((await post(padded, 'text/plain')).status, 400);
  assert.equal((await post('{')).status, 400);
  assert.equal((await post(new Uint8Array([255]))).status, 400);
  assert.deepEqual(calls, []);
});

test('only approved drops and the current creator’s first kit can reach delivery', async () => {
  const { workspace, access, records, calls } = fixture();
  const deliver = () => workspace(request({ action: 'delivery', id: drop.id }));
  for (const action of ['pack', 'delivery']) {
    assert.equal((await workspace(request({ action, id: drop.id + 1 }))).status, 404);
  }
  assert.deepEqual(await (await workspace(request({ action: 'pack', id: drop.id }))).json(), drop);
  records.set('bob', [kit]);
  records.set('alice', [{ ...kit, slot: 3 }]);
  assert.equal((await deliver()).status, 404);
  assert.ok(!calls.some(c => c.startsWith('delivery:')));
  records.set('alice', [{ ...kit, slot: 3 }, kit]);
  const response = await deliver();
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual(await response.json(), { url: 'https://example.test/alice/1/128' });
  access.delivery = async () => null;
  assert.equal((await deliver()).status, 404);
  access.delivery = async () => { throw Error('private provider detail'); };
  const unavailable = await deliver();
  assert.equal(unavailable.status, 503);
  assert.deepEqual(await unavailable.json(), { ok: false });
});

test('workspace rejects malformed stored kits, bad drop fields and excess presets', async () => {
  const { workspace, access } = fixture();
  access.list = async () => [kit, { ...kit, brand: null }];
  assert.equal((await workspace(request())).status, 503);
  const kits = [1, 2, 3].map(slot => ({ ...kit, name: 'a'.repeat(30), slot }));
  assert.deepEqual(readWorkspace({ kits, drops: [drop] }), { kits, drops: [drop] });
  assert.equal(readWorkspace({ kits: [...kits, kit], drops: [] }), null);
  for (const change of [{ games: 0 }, { id: '128' }, { opponent: '' }, { date: '29/04/2023' }]) {
    assert.equal(readWorkspace({ kits, drops: [{ ...drop, ...change }] }), null);
  }
});
