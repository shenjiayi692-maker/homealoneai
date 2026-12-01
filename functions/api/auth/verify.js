// GET /api/auth/verify?t= — one-time email link → session cookie → redirect back.
import { now, cookie, userByEmail, startSession } from '../../../lib/util.js';

export async function onRequestGet({ request, env }) {
  const t = new URL(request.url).searchParams.get('t') || '';
  const origin = new URL(request.url).origin;
  const row = t && env.APP ? await env.APP.prepare('SELECT * FROM login_tokens WHERE token = ? AND expires > ?').bind(t, now()).first() : null;
  if (!row) return Response.redirect(origin + '/?login=expired', 302);
  await env.APP.prepare('DELETE FROM login_tokens WHERE token = ?').bind(t).run();
  const u = await userByEmail(env, row.email);
  const token = await startSession(env, u.id);
  return new Response(null, { status: 302, headers: { location: origin + (row.back && row.back !== '/' ? row.back : '/signed-in/'), 'set-cookie': cookie(token) } });
}
