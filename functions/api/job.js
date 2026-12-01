// GET /api/job?id= → { status: running|done|failed, stage, url?, error?, credits? }
// Advances the job: photo step done → (video effects) submit the video step → done. Fails refund the credits once.
import { json, fail, now, currentUser } from '../../lib/util.js';
import { submit, status, result, videoInput, videoModel } from '../../lib/fal.js';

const TIMEOUT = 20 * 60e3;

async function failJob(env, job, error) {
  const r = await env.APP.prepare("UPDATE jobs SET status = 'failed', error = ?, updated_at = ? WHERE id = ? AND status = 'running'").bind(error.slice(0, 500), now(), job.id).run();
  if (r.meta.changes) await env.APP.prepare('UPDATE users SET credits = credits + ? WHERE id = ?').bind(job.credits, job.user_id).run();
  const u = await env.APP.prepare('SELECT credits FROM users WHERE id = ?').bind(job.user_id).first();
  return json({ status: 'failed', error: 'Generation failed.', credits: u.credits });
}

export async function onRequestGet({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return fail('Please sign in.', 401, 'login');
  const id = new URL(request.url).searchParams.get('id') || '';
  const job = await env.APP.prepare('SELECT * FROM jobs WHERE id = ? AND user_id = ?').bind(id, user.id).first();
  if (!job) return fail('Not found', 404);
  if (job.status === 'done') return json({ status: 'done', url: job.result_url });
  if (job.status === 'failed') return json({ status: 'failed', error: 'Generation failed.', credits: user.credits });
  if (now() - job.created_at > TIMEOUT) return failJob(env, job, 'timeout');
  if (!job.status_url) return json({ status: 'running', stage: job.stage }); // another poll is submitting the next step

  let st;
  try { st = await status(env, job.status_url); } catch (err) { console.log('status error', err.message); return json({ status: 'running', stage: job.stage }); }
  if (st !== 'completed') return json({ status: 'running', stage: job.stage });

  const out = await result(env, job.response_url);
  if (out.error) { console.log('job failed', job.id, job.stage, out.error); return failJob(env, job, job.stage + ': ' + out.error); }

  if (job.kind === 'video' && job.stage === 'photo') {
    // claim the transition so two parallel polls can't submit the video twice
    const claim = await env.APP.prepare("UPDATE jobs SET stage = 'video', status_url = NULL, response_url = NULL, updated_at = ? WHERE id = ? AND stage = 'photo' AND status_url = ?").bind(now(), job.id, job.status_url).run();
    if (!claim.meta.changes) return json({ status: 'running', stage: 'video' });
    try {
      const q = await submit(env, videoModel(env), videoInput(job.effect, out.url));
      await env.APP.prepare('UPDATE jobs SET status_url = ?, response_url = ?, updated_at = ? WHERE id = ?').bind(q.status_url, q.response_url, now(), job.id).run();
    } catch (err) { console.log('video submit failed', err.message); return failJob(env, job, 'video submit: ' + err.message); }
    return json({ status: 'running', stage: 'video' });
  }
  await env.APP.prepare("UPDATE jobs SET status = 'done', result_url = ?, updated_at = ? WHERE id = ? AND status = 'running'").bind(out.url, now(), job.id).run();
  return json({ status: 'done', url: out.url });
}
