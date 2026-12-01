// POST /api/auth/google { credential } — verifies a Google Identity Services ID token, starts a session.
import { json, fail, cookie, userByEmail, startSession, cleanEmail, sameOrigin } from '../../../lib/util.js';

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return fail('Bad origin', 403);
  if (!env.GOOGLE_CLIENT_ID || !env.APP) return fail('Google sign-in is not set up yet.', 503);
  let body; try { body = await request.json(); } catch (_) { return fail('Bad request'); }
  const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(String(body.credential || '')));
  const t = await r.json().catch(() => ({}));
  if (!r.ok || t.aud !== env.GOOGLE_CLIENT_ID || String(t.email_verified) !== 'true' || !t.email) return fail('Google sign-in failed. Try the email link instead.', 401);
  const u = await userByEmail(env, cleanEmail(t.email));
  const token = await startSession(env, u.id);
  return json({ ok: true }, 200, { 'set-cookie': cookie(token) });
}
