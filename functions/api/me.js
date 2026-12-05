// GET /api/me → { user: {email, credits} | null, config }
import { json, currentUser, publicConfig } from '../../lib/util.js';
import { isAdmin, SUBSCRIPTIONS } from '../../lib/effects.js';

export async function onRequestGet({ request, env }) {
  const u = await currentUser(env, request);
  const config = publicConfig(env);
  if (env.CREEM_TEST === '1' && !isAdmin(env, u)) config.pay = false; // test checkout is admin-only
  // plan = has paid for a monthly subscription (shows "Manage plan"); a one-time pack alone is not a plan
  const plan = Boolean(u && u.creem_customer && await env.APP.prepare(`SELECT 1 AS x FROM payments WHERE user_id = ? AND plan IN (${SUBSCRIPTIONS.map(() => '?').join(',')}) LIMIT 1`).bind(u.id, ...SUBSCRIPTIONS).first().catch(() => null));
  return json({ user: u ? { email: u.email, credits: u.credits, plan, admin: isAdmin(env, u) } : null, config });
}
