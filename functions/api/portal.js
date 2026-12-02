// POST /api/portal → { url } — Creem's customer portal (cancel, change card, invoices) for the signed-in subscriber.
import { json, fail, currentUser, sameOrigin } from '../../lib/util.js';
import { creemBase } from './checkout.js';

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return fail('Bad origin', 403);
  const user = await currentUser(env, request);
  if (!user) return fail('Please sign in first.', 401, 'login');
  if (!user.creem_customer || !env.CREEM_API_KEY) return fail('No active plan found for this account.', 404);
  const r = await fetch(creemBase(env) + '/v1/customers/billing', {
    method: 'POST', headers: { 'x-api-key': env.CREEM_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ customer_id: user.creem_customer }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.customer_portal_link) { console.log('creem portal', r.status, JSON.stringify(j).slice(0, 300)); return fail('Could not open the billing page. Email us and we will cancel it for you.', 502); }
  return json({ url: j.customer_portal_link });
}
