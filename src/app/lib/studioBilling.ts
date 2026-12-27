import Stripe from 'stripe';
import { createSupabaseServiceClient } from './supabaseServer.ts';
import { SITE_ORIGIN } from './siteOrigin.ts';
import {
  billingConfig, checkout, createCustomer, portal, subscription, verifyCheckoutPrice, type BillingConfig,
} from './studioBillingStripe.ts';

type Client = ReturnType<typeof createSupabaseServiceClient>;
type Dependencies = {
  config: () => BillingConfig | null;
  client: () => Client;
  stripe: (key: string) => Stripe;
};
const defaults: Dependencies = {
  config: () => billingConfig(process.env),
  client: createSupabaseServiceClient,
  stripe: key => new Stripe(key, { timeout: 5000, maxNetworkRetries: 1 }),
};

function reply(status: number, body: object = { ok: false }) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

async function rawBody(request: Request, limit: number) {
  if (!request.body || Number(request.headers.get('content-length')) > limit) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = request.body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return Buffer.concat(chunks);
      size += value.byteLength;
      if (size > limit) {
        void reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
}

async function account(request: Request, deps: Dependencies) {
  const config = deps.config();
  if (!config) return reply(503);
  const token = /^Bearer ([^\s,]+)$/i.exec(request.headers.get('authorization') ?? '')?.[1];
  if (!token) return reply(401);
  const db = deps.client();
  const { data: { user }, error } = await db.auth.getUser(token);
  if (error || !user?.id) return reply(error && (!error.status || error.status >= 500) ? 503 : 401);
  if (!user.email || !user.email_confirmed_at || user.is_anonymous) return reply(403);
  const result = await db.from('creator_billing')
    .select('user_id,livemode,customer_id,revision,verified_price,verified_until')
    .eq('user_id', user.id).eq('livemode', config.live)
    .abortSignal(AbortSignal.timeout(5000)).maybeSingle();
  if (result.error) return reply(503);
  const row: unknown = result.data;
  const base = { config, db, user: { id: user.id, email: user.email } };
  if (row === null) return { ...base, billing: null };
  if (!row || typeof row !== 'object' || !('user_id' in row) || row.user_id !== user.id ||
    !('livemode' in row) || row.livemode !== config.live ||
    !('customer_id' in row) || typeof row.customer_id !== 'string' || !/^cus_\w+$/.test(row.customer_id) ||
    !('revision' in row) || typeof row.revision !== 'string' || !row.revision ||
    !('verified_price' in row) || !('verified_until' in row) || typeof row.verified_until !== 'number') return reply(503);
  return { ...base, billing: { customer: row.customer_id, revision: row.revision,
    until: row.verified_price === config.priceId ? row.verified_until : 0 } };
}

function billingOrigin(request: Request, live: boolean) {
  const url = new URL(request.url);
  const origin = url.protocol + '//' + (request.headers.get('host') ?? url.host);
  const site = request.headers.get('sec-fetch-site');
  if (origin !== request.headers.get('origin') || (site && site !== 'same-origin')) return null;
  if (live) return origin === SITE_ORIGIN ? SITE_ORIGIN : null;
  if (!URL.canParse(origin) || new URL(origin).origin !== origin) return null;
  return origin;
}

const changes = new Set(['customer.subscription.created', 'customer.subscription.updated',
  'customer.subscription.deleted', 'customer.subscription.paused', 'customer.subscription.resumed',
  'invoice.paid', 'invoice.payment_failed', 'invoice.voided', 'checkout.session.completed', 'customer.deleted']);

function changedCustomer(event: Stripe.Event) {
  const object = event.data?.object;
  if (!object || typeof object !== 'object') return null;
  const customer = event.type === 'customer.deleted' ? 'id' in object && object.id : 'customer' in object && object.customer;
  return typeof customer === 'string' && /^cus_\w+$/.test(customer) ? customer : null;
}

export function createStudioBilling(deps: Dependencies) {
  async function studioMember(request: Request) {
    try {
      const context = await account(request, deps);
      if (context instanceof Response) return context;
      const { config, db, user, billing } = context;
      const userId = user.id;
      if (!billing) return { userId, pro: false, canManage: false };
      const now = Math.floor(Date.now() / 1000);
      if (billing.until > now && billing.until <= now + 60) return { userId, pro: true, canManage: true };
      const { canManage, paidUntil } = await subscription(deps.stripe(config.key), config, billing.customer);
      const until = Math.min(paidUntil, now + 60);
      if (!(until > Date.now() / 1000)) return { userId, pro: false, canManage };
      // A webhook during the Stripe read invalidates the revision, including across workers.
      const { data, error } = await db.from('creator_billing')
        .update({ verified_price: config.priceId, verified_until: until })
        .eq('user_id', userId).eq('livemode', config.live).eq('revision', billing.revision)
        .select('customer_id').abortSignal(AbortSignal.timeout(5000)).maybeSingle();
      if (error || data?.customer_id !== billing.customer || until <= Date.now() / 1000) return reply(503);
      return { userId, pro: true, canManage: true };
    } catch {
      return reply(503);
    }
  }

  async function GET(request: Request) {
    if (new URL(request.url).search) return reply(400);
    const member = await studioMember(request);
    if (member instanceof Response) return member;
    return reply(200, { pro: member.pro, canManage: member.canManage });
  }

  async function POST(request: Request) {
    const config = deps.config();
    if (!config) return reply(503);
    const origin = billingOrigin(request, config.live);
    if (!origin) return reply(403);
    if (new URL(request.url).search) return reply(400);
    if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return reply(415);
    let body: unknown;
    try {
      const raw = await rawBody(request, 1024);
      if (!raw) return reply(413);
      body = JSON.parse(raw.toString('utf8'));
    } catch {
      return reply(400);
    }
    if (!body || typeof body !== 'object' || Object.keys(body).length !== 1 || !('action' in body) ||
      (body.action !== 'checkout' && body.action !== 'portal')) return reply(400);
    try {
      const context = await account(request, deps);
      if (context instanceof Response) return context;
      const { db, user, billing } = context;
      const stripe = deps.stripe(config.key);
      const returnUrl = origin + '/studio';
      if (body.action === 'portal') {
        if (!billing) return reply(409);
        const url = await portal(stripe, config, billing.customer, returnUrl);
        return url ? reply(200, { url }) : reply(503);
      }
      await verifyCheckoutPrice(stripe, config);
      const customer = billing?.customer ?? await createCustomer(stripe, config, user);
      if (!billing) {
        // Never replace an existing owner. A conflicting first request must retry from the stored mapping.
        const { error } = await db.from('creator_billing')
          .insert({ user_id: user.id, livemode: config.live, customer_id: customer })
          .abortSignal(AbortSignal.timeout(5000));
        if (error) return reply(error.code === '23505' ? 409 : 503);
      }
      const url = await checkout(stripe, config, customer, returnUrl);
      return url ? reply(200, { url }) : reply(409);
    } catch {
      return reply(503);
    }
  }

  async function webhook(request: Request) {
    const config = deps.config();
    if (!config) return reply(503);
    const signature = request.headers.get('stripe-signature');
    if (!signature || new URL(request.url).search) return reply(400);
    let event: Stripe.Event;
    try {
      const raw = await rawBody(request, 512 * 1024);
      if (!raw) return reply(413);
      event = deps.stripe(config.key).webhooks.constructEvent(raw, signature, config.webhook);
      if (event.object !== 'event' || !/^evt_\w+$/.test(event.id) || typeof event.type !== 'string' ||
        event.livemode !== config.live || event.account) return reply(400);
    } catch {
      return reply(400);
    }
    if (!changes.has(event.type)) return reply(200, { ok: true });
    const customer = changedCustomer(event);
    if (!customer) return reply(400);
    try {
      // Events only invalidate. A replay or a late activation can never restore a canceled grant.
      const { error } = await deps.client().from('creator_billing')
        .update({ revision: crypto.randomUUID(), last_event_id: event.id, verified_price: null, verified_until: 0 })
        .eq('customer_id', customer).eq('livemode', config.live).neq('last_event_id', event.id)
        .abortSignal(AbortSignal.timeout(5000));
      return error ? reply(503) : reply(200, { ok: true });
    } catch {
      return reply(503);
    }
  }

  return { studioMember, GET, POST, webhook };
}

export function studioBillingEnabled() {
  return defaults.config() !== null;
}

export const { studioMember, GET, POST, webhook } = createStudioBilling(defaults);
