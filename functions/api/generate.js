// POST /api/generate { effect, image: dataURL } → { job, kind, credits }
// Charges credits first (pay-then-generate); refunds if the model call can't even be submitted.
import { effectById, isAdmin } from '../../lib/effects.js';
import { json, fail, now, rand, currentUser, sameOrigin, isLive } from '../../lib/util.js';
import { submit, photoInput, photoModel } from '../../lib/fal.js';

const MAX_RUNNING = 3;

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return fail('Bad origin', 403);
  if (!isLive(env)) return fail('Generation is not open yet.', 503, 'not_live');
  const user = await currentUser(env, request);
  if (!user) return fail('Please sign in first.', 401, 'login');
  let body; try { body = await request.json(); } catch (_) { return fail('Bad request'); }
  const e = effectById(body.effect);
  if (!e) return fail('Unknown effect');
  const admin = isAdmin(env, user);
  if (e.admin && !admin) return fail('Unknown effect');
  const img = String(body.image || '');
  const falUrl = admin && /^https:\/\/([a-z0-9-]+\.)*fal\.media\/[^\s"']+$/.test(img); // admins can reuse a generated portrait
  if (!e.t2i && !falUrl && !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img)) return fail('Please upload a JPG or PNG photo.');
  if (img.length > 4_000_000) return fail('Photo is too large.');

  const running = await env.APP.prepare("SELECT COUNT(*) AS n FROM jobs WHERE user_id = ? AND status = 'running' AND created_at > ?").bind(user.id, now() - 20 * 60e3).first();
  if (running.n >= MAX_RUNNING) return fail(`You already have ${running.n} generations running. Wait for one to finish.`, 429);

  const paid = await env.APP.prepare('UPDATE users SET credits = credits - ? WHERE id = ? AND credits >= ?').bind(e.credits, user.id, e.credits).run();
  if (!paid.meta.changes) return fail(`This effect needs ${e.credits} credits.`, 402, 'credits');

  const id = 'j_' + rand(10);
  let q;
  try { q = await submit(env, photoModel(env, body.effect), photoInput(body.effect, img, admin ? body.prompt : undefined)); }
  catch (err) {
    await env.APP.prepare('UPDATE users SET credits = credits + ? WHERE id = ?').bind(e.credits, user.id).run();
    console.log('submit failed', err.message);
    return fail('The AI service is busy. Your credits were not used — please try again in a minute.', 502);
  }
  await env.APP.prepare('INSERT INTO jobs (id, user_id, effect, kind, stage, status, credits, status_url, response_url, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, user.id, body.effect, e.kind, 'photo', 'running', e.credits, q.status_url, q.response_url, now(), now()).run();
  const u = await env.APP.prepare('SELECT credits FROM users WHERE id = ?').bind(user.id).first();
  return json({ job: id, kind: e.kind, credits: u.credits });
}
