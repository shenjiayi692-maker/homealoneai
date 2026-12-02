// POST /api/admin/keep { job } — admin only: copy a finished result into KV (binding SAMPLES) as the public sample
// for that effect, served at /samples/<effect>. Server-side copy because fal result links expire.
import { json, fail, currentUser, sameOrigin } from '../../../lib/util.js';
import { EFFECTS, isAdmin } from '../../../lib/effects.js';

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return fail('Bad origin', 403);
  const user = await currentUser(env, request);
  if (!isAdmin(env, user)) return fail('Not found', 404);
  if (!env.SAMPLES) return fail('KV binding SAMPLES missing', 503);
  let body; try { body = await request.json(); } catch (_) { return fail('Bad request'); }
  const job = await env.APP.prepare("SELECT * FROM jobs WHERE id = ? AND user_id = ? AND status = 'done'").bind(String(body.job || ''), user.id).first();
  if (!job || !EFFECTS[job.effect]) return fail('Finished effect job not found', 404);
  const r = await fetch(job.result_url);
  if (!r.ok) return fail('Could not download the result (' + r.status + ')', 502);
  const type = r.headers.get('content-type') || (job.kind === 'video' ? 'video/mp4' : 'image/png');
  const buf = await r.arrayBuffer();
  if (buf.byteLength > 24 * 1024 * 1024) return fail('Result too large for KV', 413);
  await env.SAMPLES.put('sample:' + job.effect, buf, { metadata: { type, kind: job.kind, job: job.id, at: Date.now() } });
  return json({ ok: true, effect: job.effect, bytes: buf.byteLength, url: '/samples/' + job.effect });
}
