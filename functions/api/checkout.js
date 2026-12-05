// POST /api/checkout { plan, src } → { url } (Creem hosted checkout). Credits are granted by the webhook, not here.
import { PLANS, isAdmin } from '../../lib/effects.js';
import { json, fail, currentUser, sameOrigin, cleanSrc } from '../../lib/util.js';

export const creemBase = (env) => (env.CREEM_TEST === '1' ? 'https://test-api.creem.io' : 'https://api.creem.io');

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return fail('Bad origin', 403);
  const user = await currentUser(env, request);
  if (!user) return fail('Please sign in first.', 401, 'login');
  if (env.CREEM_TEST === '1' && !isAdmin(env, user)) return fail('Plans open in the next few days. We will email you when they are live.', 503);
  let body; try { body = await request.json(); } catch (_) { return fail('Bad request'); }
  const plan = PLANS[body.plan];
  const product = plan && env[plan.envProduct];
  if (!product || !env.CREEM_API_KEY) return fail(plan && plan.once ? 'The Holiday pack is not open yet. Please pick a monthly plan or try again soon.' : 'Plans are not open yet.', 503);
  const src = cleanSrc(body.src); // first-touch traffic source, echoed back by the webhook for the 'paid' counter
  const origin = new URL(request.url).origin;
  const r = await fetch(creemBase(env) + '/v1/checkouts', {
    method: 'POST', headers: { 'x-api-key': env.CREEM_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ product_id: product, request_id: user.id + '-' + Date.now(), success_url: origin + '/thanks/', customer: { email: user.email }, metadata: { user_id: user.id, plan: body.plan, ...(src ? { src } : {}) } }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.checkout_url) { console.log('creem checkout', r.status, JSON.stringify(j).slice(0, 300)); return fail('Checkout is unavailable right now. Please try again.', 502); }
  return json({ url: j.checkout_url });
}
