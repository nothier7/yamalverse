import { createHash } from 'node:crypto';
import { isProduction } from './hosting.ts';
import type Stripe from 'stripe';

export function billingConfig(env: Record<string, string | undefined>) {
  const { STUDIO_STRIPE_SECRET_KEY: key, STUDIO_STRIPE_PRICE_ID: priceId,
    STUDIO_STRIPE_WEBHOOK_SECRET: webhook, NEXT_PUBLIC_SUPABASE_URL: project } = env;
  const live = env.STUDIO_STRIPE_LIVE === 'true';
  if (env.STUDIO_BILLING_ENABLED !== 'true' || live !== isProduction(env) ||
    !key || !(live ? /^sk_live_\w+$/ : /^(?:sk|rkcs)_test_\w+$/).test(key) ||
    !priceId || !/^price_\w+$/.test(priceId) || !webhook || !/^whsec_\w+$/.test(webhook) ||
    !project || !env.SUPABASE_SERVICE_ROLE_KEY || !env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return null;
  if (!URL.canParse(project)) return null;
  const { hostname, protocol } = new URL(project);
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
  if (live ? loopback || protocol !== 'https:' :
    !loopback && (protocol !== 'https:' || project !== env.STUDIO_TEST_SUPABASE_URL)) return null;
  return { key, live, webhook, priceId, project };
}

export type BillingConfig = NonNullable<ReturnType<typeof billingConfig>>;
type Plan = Pick<BillingConfig, 'live' | 'priceId'>;

function validPlan(price: Stripe.Price, plan: Plan) {
  return price.id === plan.priceId && price.livemode === plan.live &&
    price.currency === 'usd' && price.unit_amount === 499 && price.billing_scheme === 'per_unit' &&
    price.transform_quantity === null && price.custom_unit_amount === null &&
    price.type === 'recurring' && price.recurring?.interval === 'month' &&
    price.recurring.interval_count === 1 && price.recurring.usage_type === 'licensed' &&
    price.recurring.trial_period_days === null;
}

export async function verifyCheckoutPrice(stripe: Stripe, plan: Plan) {
  const price = await stripe.prices.retrieve(plan.priceId);
  if (!price.active || !validPlan(price, plan)) throw Error('Invalid Studio price');
}

export async function createCustomer(stripe: Stripe, config: BillingConfig, user: { id: string; email: string }) {
  const owner = createHash('sha256').update(config.project + ':' + user.id).digest('hex');
  const customer = await stripe.customers.create({ email: user.email }, { idempotencyKey: 'studio:customer:' + owner });
  if (customer.livemode !== config.live || !/^cus_\w+$/.test(customer.id)) throw Error('Invalid customer');
  return customer.id;
}

export async function subscription(stripe: Stripe, plan: Plan, customer: string) {
  const list = await stripe.subscriptions.list({ customer, expand: ['data.latest_invoice'] });
  const current = list.data.filter(s => s.status !== 'canceled' && s.status !== 'incomplete_expired');
  const [sub] = current;
  if (list.has_more || current.length > 1) return { canManage: true, paidUntil: 0 };
  if (!sub) return { canManage: false, paidUntil: 0 };
  const { latest_invoice: invoice, items } = sub;
  const [item] = items.data;
  const now = Date.now() / 1000;
  const paid = sub.customer === customer && sub.livemode === plan.live && sub.status === 'active' &&
    sub.collection_method === 'charge_automatically' && sub.pause_collection === null &&
    sub.trial_end === null && !items.has_more && items.data.length === 1 &&
    item.quantity === 1 && !item.current_trial && item.current_period_start <= now &&
    validPlan(item.price, plan) && invoice && typeof invoice !== 'string' &&
    invoice.customer === customer && invoice.livemode === plan.live && invoice.status === 'paid' &&
    invoice.currency === 'usd' && invoice.amount_paid >= 499;
  return { canManage: true, paidUntil: paid ? Math.min(item.current_period_end, sub.cancel_at ?? Infinity) : 0 };
}

export async function checkout(stripe: Stripe, plan: Plan, customer: string, returnUrl: string) {
  // Read the predecessor first. Two workers seeing the same predecessor have the same
  // creation key; a worker seeing its successor can only resume it, not charge twice.
  const [previous] = (await stripe.checkout.sessions.list({ customer, limit: 1 })).data;
  if (previous && (previous.customer !== customer || previous.livemode !== plan.live ||
    (previous.status !== 'open' && previous.status !== 'complete' && previous.status !== 'expired'))) return null;
  if ((await subscription(stripe, plan, customer)).canManage) return null;
  if (previous?.status === 'complete') {
    if (typeof previous.subscription !== 'string') return null;
    const prior = await stripe.subscriptions.retrieve(previous.subscription);
    if (prior.customer !== customer || prior.livemode !== plan.live ||
      !['canceled', 'incomplete_expired'].includes(prior.status)) return null;
  }
  const session = previous?.status === 'open' ? previous : await stripe.checkout.sessions.create({
    customer, mode: 'subscription', currency: 'usd', allowed_payment_method_types: ['card'],
    adaptive_pricing: { enabled: false }, line_items: [{ price: plan.priceId, quantity: 1 }],
    metadata: { studio_price: plan.priceId }, success_url: returnUrl, cancel_url: returnUrl,
  }, { idempotencyKey: 'studio:checkout:' + customer + ':' + (previous?.id ?? 'first') });
  if (session.customer !== customer || session.livemode !== plan.live || session.mode !== 'subscription' ||
    session.status !== 'open' || session.metadata?.studio_price !== plan.priceId ||
    session.currency !== 'usd' || session.amount_subtotal !== 499 || session.success_url !== returnUrl ||
    session.cancel_url !== returnUrl || !session.url || new URL(session.url).origin !== 'https://checkout.stripe.com') return null;
  return session.url;
}

export async function portal(stripe: Stripe, plan: Plan, customer: string, returnUrl: string) {
  const session = await stripe.billingPortal.sessions.create({ customer, return_url: returnUrl });
  if (session.customer !== customer || session.livemode !== plan.live ||
    new URL(session.url).origin !== 'https://billing.stripe.com') return null;
  return session.url;
}
