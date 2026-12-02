// GET /api/me → { user: {email, credits} | null, config }
import { json, currentUser, publicConfig } from '../../lib/util.js';
import { isAdmin } from '../../lib/effects.js';

export async function onRequestGet({ request, env }) {
  const u = await currentUser(env, request);
  return json({ user: u ? { email: u.email, credits: u.credits, plan: Boolean(u.creem_customer), admin: isAdmin(env, u) } : null, config: publicConfig(env) });
}
