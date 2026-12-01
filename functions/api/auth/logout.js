// POST /api/auth/logout
import { json, readCookie, cookie } from '../../../lib/util.js';

export async function onRequestPost({ request, env }) {
  const t = readCookie(request, 'sid');
  if (t && env.APP) await env.APP.prepare('DELETE FROM sessions WHERE token = ?').bind(t).run();
  return json({ ok: true }, 200, { 'set-cookie': cookie('', 0) });
}
