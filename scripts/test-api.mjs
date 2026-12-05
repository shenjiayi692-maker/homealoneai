// End-to-end test of the API with a real SQLite (node:sqlite, stands in for D1) and mocked fal / Creem / Google / Resend.
// Run: node scripts/test-api.mjs   → must print "failures: 0"
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const db = new DatabaseSync(':memory:');
db.exec(fs.readFileSync(path.join(root, 'schema.sql'), 'utf8'));
const D1 = { prepare(sql) { let args = []; const st = { bind(...a) { args = a; return st; },
  async run() { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; },
  async first() { return db.prepare(sql).get(...args) || null; } }; return st; } };

const kv = new Map();
const KV = { async put(k, v, o) { kv.set(k, { v, m: o && o.metadata }); }, async getWithMetadata(k) { const e = kv.get(k); return e ? { value: e.v, metadata: e.m } : { value: null, metadata: null }; }, async list({ prefix }) { return { keys: [...kv].filter(([k]) => k.startsWith(prefix)).map(([name, e]) => ({ name, metadata: e.m })) }; } };
const counts = []; // shared anonymous counter (binding DB): records the bound values of each upsert
const DB = { prepare() { let args = []; const st = { bind(...a) { args = a; return st; }, async run() { counts.push(args); return { meta: { changes: 1 } }; } }; return st; } };
const env = { APP: D1, DB, SAMPLES: KV, ADMIN_EMAILS: 'Admin@Example.com, other@x.io', FAL_KEY: 'k', CREEM_API_KEY: 'ck', CREEM_WEBHOOK_SECRET: 'whsec', CREEM_PRODUCT_STARTER: 'prod_s', CREEM_PRODUCT_PRO: 'prod_p', GOOGLE_CLIENT_ID: 'gid', RESEND_API_KEY: 'rk', FREE_DAILY_CAP: '0' }; // free grants tested separately at the end
const ORIGIN = 'https://homealoneai.app';

// ---- fetch mock ----
const fal = { n: 0, jobs: {}, failNext: false, submits: [] };
let lastEmail = null;
globalThis.fetch = async (url, init = {}) => {
  url = String(url);
  const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
  if (url.startsWith('https://queue.fal.run/') && !url.includes('/requests/')) {
    const model = url.slice('https://queue.fal.run/'.length); const id = 'r' + (++fal.n);
    fal.submits.push({ model, input: JSON.parse(init.body) });
    fal.jobs[id] = { model, polls: 0, fail: fal.failNext }; fal.failNext = false;
    return J({ request_id: id, status_url: `https://queue.fal.run/x/requests/${id}/status`, response_url: `https://queue.fal.run/x/requests/${id}` });
  }
  let m;
  if ((m = url.match(/requests\/(r\d+)\/status$/))) { const j = fal.jobs[m[1]]; j.polls++; return J({ status: j.polls >= 2 ? 'COMPLETED' : 'IN_PROGRESS' }); }
  if ((m = url.match(/requests\/(r\d+)$/))) { const j = fal.jobs[m[1]]; if (j.fail) return J({ detail: 'nsfw' }, 422);
    return J(j.model.includes('kling') ? { video: { url: `https://v3.fal.media/${m[1]}.mp4` } } : { images: [{ url: `https://v3.fal.media/${m[1]}.png` }] }); }
  if (/^https:\/\/v3\.fal\.media\//.test(url)) return new Response(new Uint8Array([1, 2, 3, 4]), { headers: { 'content-type': url.endsWith('.mp4') ? 'video/mp4' : 'image/png' } });
  if (url.startsWith('https://oauth2.googleapis.com/tokeninfo')) { const tok = new URL(url).searchParams.get('id_token');
    return tok === 'good' ? J({ aud: 'gid', email: 'Jia@Example.com', email_verified: 'true' }) : tok === 'admin' ? J({ aud: 'gid', email: 'admin@example.com', email_verified: 'true' }) : J({ error: 'invalid' }, 400); }
  if (url.startsWith('https://api.resend.com/')) { lastEmail = JSON.parse(init.body); return J({ id: 'em' }); }
  if (url.includes('creem.io/v1/customers/billing')) { const b = JSON.parse(init.body); return J({ customer_portal_link: 'https://creem.io/portal/' + b.customer_id }); }
  if (url.includes('creem.io/v1/checkouts')) { const b = JSON.parse(init.body); return J({ id: 'ch_1', checkout_url: 'https://checkout.creem.io/ch_1?p=' + b.product_id + '&u=' + b.metadata.user_id }); }
  throw new Error('unexpected fetch ' + url);
};

const mod = async (p) => import(path.join(root, 'functions/api', p));
const me = await mod('me.js'), google = await mod('auth/google.js'), email = await mod('auth/email.js'), verify = await mod('auth/verify.js'),
  gen = await mod('generate.js'), portal = await mod('portal.js'), job = await mod('job.js'), checkout = await mod('checkout.js'), hook = await mod('webhook/creem.js'), logout = await mod('auth/logout.js'), keep = await mod('admin/keep.js'), samples = await mod('samples.js');
const sampleFile = await import(path.join(root, 'functions/samples/[name].js'));

let failures = 0, n = 0;
const ok = (cond, name) => { n++; if (!cond) { failures++; console.log('FAIL', name); } else console.log('ok  ', name); };
let sid = null;
const req = (p, { method = 'GET', body, origin = ORIGIN, cookie = sid ? 'sid=' + sid : '', headers = {} } = {}) =>
  new Request(ORIGIN + p, { method, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body), headers: { origin, cookie, 'content-type': 'application/json', ...headers } });
const call = async (h, r) => { const res = await h({ request: r, env }); let j = null; try { j = await res.clone().json(); } catch (_) { /* none */ } return { res, j }; };
const IMG = 'data:image/jpeg;base64,' + Buffer.from('fakejpeg').toString('base64');
const sign = (s) => crypto.createHmac('sha256', 'whsec').update(s).digest('hex');
const credits = () => db.prepare('SELECT credits FROM users WHERE email = ?').get('jia@example.com').credits;

// signed out
let r = await call(me.onRequestGet, req('/api/me'));
ok(r.j.user === null && r.j.config.live === true && r.j.config.googleClientId === 'gid', 'me: signed out, live config');
r = await call(gen.onRequestPost, req('/api/generate', { method: 'POST', body: { effect: 'scream-photo', image: IMG } }));
ok(r.res.status === 401 && r.j.code === 'login', 'generate requires login');

// google login
r = await call(google.onRequestPost, req('/api/auth/google', { method: 'POST', body: { credential: 'bad' } }));
ok(r.res.status === 401, 'google: bad token rejected');
r = await call(google.onRequestPost, req('/api/auth/google', { method: 'POST', body: { credential: 'good' } }));
sid = (r.res.headers.get('set-cookie') || '').match(/sid=([0-9a-f]+)/)?.[1];
ok(r.res.status === 200 && sid && /HttpOnly; Secure/.test(r.res.headers.get('set-cookie')), 'google: session cookie set');
r = await call(me.onRequestGet, req('/api/me'));
ok(r.j.user && r.j.user.email === 'jia@example.com' && r.j.user.credits === 0, 'me: signed in, email lower-cased, 0 credits');

// cross-origin + no credits
r = await call(gen.onRequestPost, req('/api/generate', { method: 'POST', origin: 'https://evil.com', body: { effect: 'scream-photo', image: IMG } }));
ok(r.res.status === 403, 'generate: cross-origin blocked');
r = await call(gen.onRequestPost, req('/api/generate', { method: 'POST', body: { effect: 'scream-photo', image: IMG } }));
ok(r.res.status === 402 && r.j.code === 'credits', 'generate: no credits → 402');
r = await call(gen.onRequestPost, req('/api/generate', { method: 'POST', body: { effect: 'nope', image: IMG } }));
ok(r.res.status === 400, 'generate: unknown effect');

// checkout
r = await call(checkout.onRequestPost, req('/api/checkout', { method: 'POST', body: { plan: 'starter' } }));
const uid = db.prepare('SELECT id FROM users').get().id;
ok(r.j.url.includes('p=prod_s') && r.j.url.includes('u=' + uid), 'checkout: Creem URL with product + user metadata');
r = await call(checkout.onRequestPost, req('/api/checkout', { method: 'POST', body: { plan: 'pack', src: 'utm:youtube' } }));
ok(r.res.status === 503 && /Holiday pack/.test(r.j.error), 'checkout: pack product unset → graceful 503');

// webhook: bad sig, then checkout.completed + subscription.paid for the SAME transaction → one grant
const cc = JSON.stringify({ id: 'evt_1', eventType: 'checkout.completed', object: { order: { transaction: 'tran_1', product: 'prod_s' }, product: { id: 'prod_s' }, customer: { id: 'cust_1', email: 'jia@example.com' }, metadata: { user_id: uid } } });
r = await call(hook.onRequestPost, req('/api/webhook/creem', { method: 'POST', body: cc, origin: '', headers: { 'creem-signature': '00' } }));
ok(r.res.status === 401, 'webhook: bad signature rejected');
r = await call(hook.onRequestPost, req('/api/webhook/creem', { method: 'POST', body: cc, origin: '', headers: { 'creem-signature': sign(cc) } }));
ok(r.j.outcome === 'granted 100' && credits() === 100, 'webhook: checkout.completed grants 100');
const sp = JSON.stringify({ id: 'evt_2', eventType: 'subscription.paid', object: { id: 'sub_1', product: { id: 'prod_s' }, customer: { id: 'cust_1', email: 'jia@example.com' }, last_transaction: { id: 'tran_1' }, metadata: {} } });
r = await call(hook.onRequestPost, req('/api/webhook/creem', { method: 'POST', body: sp, origin: '', headers: { 'creem-signature': sign(sp) } }));
ok(r.j.outcome === 'duplicate' && credits() === 100, 'webhook: same transaction via subscription.paid not granted twice');
const sp2 = sp.replace('tran_1', 'tran_2').replace('prod_s"', 'prod_p"').replace('prod_s"', 'prod_p"');
r = await call(hook.onRequestPost, req('/api/webhook/creem', { method: 'POST', body: sp2, origin: '', headers: { 'creem-signature': sign(sp2) } }));
ok(r.j.outcome === 'granted 220' && credits() === 320, 'webhook: renewal (pro) found by customer id, +220');
ok(counts.at(-1) && counts.at(-1)[4] === 'pro', 'paid counter: plan only when no source');

r = await call(me.onRequestGet, req('/api/me'));
ok(r.j.user.plan === true && r.j.config.pay === true, 'me: plan flag after payment');
r = await call(portal.onRequestPost, req('/api/portal', { method: 'POST', body: {} }));
ok(r.j.url === 'https://creem.io/portal/cust_1', 'portal: Creem customer portal link');

// photo effect
r = await call(gen.onRequestPost, req('/api/generate', { method: 'POST', body: { effect: 'scream-photo', image: IMG } }));
ok(r.res.status === 200 && r.j.kind === 'photo' && r.j.credits === 318, 'generate photo: charged 2');
ok(fal.submits.at(-1).model === 'fal-ai/nano-banana-2/edit' && fal.submits.at(-1).input.image_urls[0] === IMG, 'photo step uses nano banana with the upload');
const pj = r.j.job;
r = await call(job.onRequestGet, req('/api/job?id=' + pj));
ok(r.j.status === 'running', 'photo job: running on first poll');
r = await call(job.onRequestGet, req('/api/job?id=' + pj));
ok(r.j.status === 'done' && r.j.url.endsWith('.png'), 'photo job: done with png');

// video effect: photo step → video step → done
r = await call(gen.onRequestPost, req('/api/generate', { method: 'POST', body: { effect: 'scream-video', image: IMG } }));
ok(r.j.kind === 'video' && r.j.credits === 308, 'generate video: charged 10');
const vj = r.j.job; const photoReq = 'r' + fal.n;
await call(job.onRequestGet, req('/api/job?id=' + vj));
r = await call(job.onRequestGet, req('/api/job?id=' + vj));
ok(r.j.status === 'running' && r.j.stage === 'video', 'video job: moved to video stage');
const vs = fal.submits.at(-1);
ok(vs.model.includes('kling-video/o3') && vs.input.image_url === `https://v3.fal.media/${photoReq}.png` && vs.input.generate_audio === true && vs.input.duration === '5', 'video step: Kling gets the 90s frame, 5 s with audio');
ok(fal.submits.at(-2).input.aspect_ratio === '9:16', 'video frame is vertical 9:16');
await call(job.onRequestGet, req('/api/job?id=' + vj));
r = await call(job.onRequestGet, req('/api/job?id=' + vj));
ok(r.j.status === 'done' && r.j.url.endsWith('.mp4'), 'video job: done with mp4');
ok(fal.submits.filter((s) => s.model.includes('kling')).length === 1, 'video submitted exactly once');

// failure → refund once
fal.failNext = true;
r = await call(gen.onRequestPost, req('/api/generate', { method: 'POST', body: { effect: 'scream-photo', image: IMG } }));
const fj = r.j.job; ok(credits() === 306, 'charged before failure');
await call(job.onRequestGet, req('/api/job?id=' + fj));
r = await call(job.onRequestGet, req('/api/job?id=' + fj));
ok(r.j.status === 'failed' && r.j.credits === 308, 'failed job refunds credits');
r = await call(job.onRequestGet, req('/api/job?id=' + fj));
ok(r.j.status === 'failed' && credits() === 308, 'refund happens only once');

// other user can't read my job
const sid0 = sid; sid = 'nope';
r = await call(job.onRequestGet, req('/api/job?id=' + vj));
ok(r.res.status === 401, 'job: unknown session → 401');
sid = sid0;

// non-admin can't use portrait, keep, or a fal URL as input
r = await call(gen.onRequestPost, req('/api/generate', { method: 'POST', body: { effect: 'portrait' } }));
ok(r.res.status === 400, 'portrait: non-admin refused');
r = await call(gen.onRequestPost, req('/api/generate', { method: 'POST', body: { effect: 'scream-photo', image: 'https://v3.fal.media/x.png' } }));
ok(r.res.status === 400, 'fal URL input: non-admin refused');
r = await call(keep.onRequestPost, req('/api/admin/keep', { method: 'POST', body: { job: vj } }));
ok(r.res.status === 404, 'keep: non-admin refused');

// admin: portrait (text-to-image) → effect on that portrait → keep as sample → served publicly
const userSid = sid;
r = await call(google.onRequestPost, req('/api/auth/google', { method: 'POST', body: { credential: 'admin' }, cookie: '' }));
sid = (r.res.headers.get('set-cookie') || '').match(/sid=([0-9a-f]+)/)?.[1];
db.prepare("UPDATE users SET credits = 50 WHERE email = 'admin@example.com'").run();
r = await call(me.onRequestGet, req('/api/me'));
ok(r.j.user.admin === true, 'me: admin flag from ADMIN_EMAILS (case-insensitive)');
r = await call(gen.onRequestPost, req('/api/generate', { method: 'POST', body: { effect: 'portrait', prompt: 'a fictional woman' } }));
ok(r.res.status === 200 && fal.submits.at(-1).model === 'fal-ai/nano-banana-2' && !fal.submits.at(-1).input.image_urls && fal.submits.at(-1).input.prompt === 'a fictional woman', 'admin portrait: text-to-image, custom prompt');
const pj2 = r.j.job; await call(job.onRequestGet, req('/api/job?id=' + pj2)); r = await call(job.onRequestGet, req('/api/job?id=' + pj2));
const portraitUrl = r.j.url; ok(/^https:\/\/v3\.fal\.media\/.+\.png$/.test(portraitUrl), 'admin portrait: done');
r = await call(gen.onRequestPost, req('/api/generate', { method: 'POST', body: { effect: 'christmas-still', image: portraitUrl } }));
ok(r.res.status === 200 && fal.submits.at(-1).input.image_urls[0] === portraitUrl, 'admin: effect runs on the fal-hosted portrait');
const sj = r.j.job; await call(job.onRequestGet, req('/api/job?id=' + sj)); await call(job.onRequestGet, req('/api/job?id=' + sj));
r = await call(keep.onRequestPost, req('/api/admin/keep', { method: 'POST', body: { job: sj } }));
ok(r.j.ok && r.j.bytes === 4, 'keep: result copied to KV');
r = await call(keep.onRequestPost, req('/api/admin/keep', { method: 'POST', body: { job: pj2 } }));
ok(r.res.status === 404, 'keep: portrait itself is not a sample');
r = await call(samples.onRequestGet, req('/api/samples'));
ok(r.j['christmas-still'] === 'photo' && Object.keys(r.j).length === 1, 'samples list');
let sres = await sampleFile.onRequestGet({ params: { name: 'christmas-still' }, env });
ok(sres.status === 200 && sres.headers.get('content-type') === 'image/png' && (await sres.arrayBuffer()).byteLength === 4, 'sample served from KV');
sres = await sampleFile.onRequestGet({ params: { name: 'nope' }, env });
ok(sres.status === 404, 'unknown sample 404');
env.CREEM_TEST = '1';
r = await call(checkout.onRequestPost, req('/api/checkout', { method: 'POST', body: { plan: 'pro' } }));
ok(r.res.status === 200 && r.j.url.includes('p=prod_p'), 'test mode: admin can still open a checkout');
r = await call(me.onRequestGet, req('/api/me'));
ok(r.j.config.pay === true, 'test mode: admin sees plans');
delete env.CREEM_TEST;
sid = userSid;

// email link login
r = await call(email.onRequestPost, req('/api/auth/email', { method: 'POST', body: { email: 'New@Mail.com', back: '/home-alone-ai-video/' }, cookie: '' }));
const link = lastEmail && lastEmail.text.match(/https:\S+/)[0];
ok(r.res.status === 200 && lastEmail.to[0] === 'new@mail.com' && link.includes('/api/auth/verify?t='), 'email: link sent');
let v = await verify.onRequestGet({ request: new Request(link), env });
ok(v.status === 302 && v.headers.get('location') === ORIGIN + '/home-alone-ai-video/' && /sid=/.test(v.headers.get('set-cookie')), 'email: verify signs in and returns to page');
v = await verify.onRequestGet({ request: new Request(link), env });
ok(v.headers.get('location').includes('login=expired'), 'email: link is one-time');

// Creem test mode: visitors can't open a checkout (test cards = free credits), admins can
env.CREEM_TEST = '1';
r = await call(checkout.onRequestPost, req('/api/checkout', { method: 'POST', body: { plan: 'starter' } }));
ok(r.res.status === 503, 'test mode: visitor checkout blocked');
r = await call(me.onRequestGet, req('/api/me'));
ok(r.j.config.pay === false, 'test mode: visitor sees plans closed');
delete env.CREEM_TEST;

// fal set but Creem not yet → generation works, plans closed
const ck = env.CREEM_API_KEY; delete env.CREEM_API_KEY;
r = await call(me.onRequestGet, req('/api/me'));
ok(r.j.config.live === true && r.j.config.pay === false, 'fal only: live, plans closed');
r = await call(checkout.onRequestPost, req('/api/checkout', { method: 'POST', body: { plan: 'starter' } }));
ok(r.res.status === 503, 'fal only: checkout closed');
env.CREEM_API_KEY = ck;

// not live → generate closed, sign-in still works
const live = env.FAL_KEY; delete env.FAL_KEY;
r = await call(gen.onRequestPost, req('/api/generate', { method: 'POST', body: { effect: 'scream-photo', image: IMG } }));
ok(r.res.status === 503 && r.j.code === 'not_live', 'not live: generate closed');
r = await call(me.onRequestGet, req('/api/me'));
ok(r.j.config.live === false && r.j.user, 'not live: /api/me still works');
env.FAL_KEY = live;

r = await call(logout.onRequestPost, req('/api/auth/logout', { method: 'POST', body: {} }));
r = await call(me.onRequestGet, req('/api/me'));
ok(r.j.user === null, 'logout ends session');

// one-time pack with first-touch source: checkout metadata → webhook grant (+30) → paid counter "pack:<src>"; pack alone is not a plan
env.CREEM_PRODUCT_PACK = 'prod_k';
r = await call(google.onRequestPost, req('/api/auth/google', { method: 'POST', body: { credential: 'good' }, cookie: '' }));
sid = (r.res.headers.get('set-cookie') || '').match(/sid=([0-9a-f]+)/)?.[1];
let lastCheckout = null; const f0 = globalThis.fetch;
globalThis.fetch = async (u, init) => { if (String(u).includes('/v1/checkouts')) lastCheckout = JSON.parse(init.body); return f0(u, init); };
r = await call(checkout.onRequestPost, req('/api/checkout', { method: 'POST', body: { plan: 'pack', src: 'UTM:YouTube<script>' } }));
globalThis.fetch = f0;
ok(r.j.url.includes('p=prod_k') && lastCheckout.metadata.src === 'utm:youtubescript' && lastCheckout.metadata.plan === 'pack', 'checkout: pack product + cleaned src in metadata');
db.prepare("INSERT INTO users (id, email, credits) VALUES ('u_pk', 'pack@example.com', 0)").run();
const pk = JSON.stringify({ id: 'evt_k', eventType: 'checkout.completed', object: { order: { transaction: 'tran_k', product: 'prod_k' }, product: { id: 'prod_k' }, customer: { id: 'cust_k', email: 'pack@example.com' }, metadata: { user_id: 'u_pk', plan: 'pack', src: 'utm:youtube' } } });
r = await call(hook.onRequestPost, req('/api/webhook/creem', { method: 'POST', body: pk, origin: '', headers: { 'creem-signature': sign(pk) } }));
ok(r.j.outcome === 'granted 30' && db.prepare("SELECT credits FROM users WHERE id = 'u_pk'").get().credits === 30, 'webhook: one-time pack grants 30');
ok(counts.at(-1)[3] === 'paid' && counts.at(-1)[4] === 'pack:utm:youtube', 'paid counter: plan:src');
const pkSid = 'pksess'; db.prepare("INSERT INTO sessions (token, user_id, expires) VALUES (?, 'u_pk', ?)").run(pkSid, Date.now() + 1e9);
r = await call(me.onRequestGet, req('/api/me', { cookie: 'sid=' + pkSid }));
ok(r.j.user.credits === 30 && r.j.user.plan === false, 'me: pack buyer has credits but no subscription plan');
delete env.CREEM_PRODUCT_PACK;

// free first photo: new accounts get 2 credits up to FREE_DAILY_CAP per UTC day; existing accounts never; table missing → 0
const { userByEmail } = await import(path.join(root, 'lib/util.js'));
const newUser = async (mail) => (await userByEmail(env, mail)).credits;
delete env.FREE_DAILY_CAP; // default 150
ok(await newUser('f1@x.io') === 2, 'free: new account gets 2 credits');
ok(await newUser('f1@x.io') === 2, 'free: same account signing in again gets nothing more');
env.FREE_DAILY_CAP = '2';
ok(await newUser('f2@x.io') === 2, 'free: second account under cap');
ok(await newUser('f3@x.io') === 0, 'free: cap reached → new account starts at 0');
env.FREE_DAILY_CAP = '0';
ok(await newUser('f4@x.io') === 0, 'free: cap 0 turns it off');
env.FREE_DAILY_CAP = 'abc';
ok(await newUser('f5@x.io') === 0, 'free: invalid cap fails closed');
delete env.FREE_DAILY_CAP;
db.exec('DROP TABLE free_grants');
ok(await newUser('f6@x.io') === 0, 'free: missing free_grants table → no credit, no crash');
r = await call(google.onRequestPost, req('/api/auth/google', { method: 'POST', body: { credential: 'good' }, cookie: '' }));
ok(r.res.status === 200, 'free: login still works without the table');

console.log(`\n${n} checks, failures: ${failures}`);
process.exit(failures ? 1 : 0);
