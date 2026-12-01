// GET /api/me → { user: {email, credits} | null, config }
import { json, currentUser, publicConfig } from '../../lib/util.js';

export async function onRequestGet({ request, env }) {
  const u = await currentUser(env, request);
  return json({ user: u ? { email: u.email, credits: u.credits } : null, config: publicConfig(env) });
}
