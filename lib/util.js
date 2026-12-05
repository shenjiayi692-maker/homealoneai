// Shared helpers for the Pages Functions. Bindings/env: APP (D1 "homealone"), DB (shared D1 "site-events", optional),
// FAL_KEY, CREEM_API_KEY, CREEM_WEBHOOK_SECRET, CREEM_PRODUCT_STARTER, CREEM_PRODUCT_PRO, CREEM_PRODUCT_PACK (one-time),
// CREEM_TEST=1 (test mode), GOOGLE_CLIENT_ID, RESEND_API_KEY, MAIL_FROM, FAL_PHOTO_MODEL / FAL_VIDEO_MODEL (optional overrides),
// FREE_DAILY_CAP (free first-photo grants per UTC day, default 150; 0 = off).
export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });
export const fail = (error, status = 400, code) => json({ error, code }, status);
export const now = () => Date.now();
export const rand = (n = 24) => { const b = new Uint8Array(n); crypto.getRandomValues(b); return [...b].map((x) => x.toString(16).padStart(2, '0')).join(''); };
export const cleanEmail = (e) => String(e || '').trim().toLowerCase();
export const validEmail = (e) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/.test(e);

const SESSION_DAYS = 60;
export function cookie(token, maxAge = SESSION_DAYS * 86400) {
  return `sid=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}
export function readCookie(request, name) {
  const m = (request.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? m[1] : null;
}

// Traffic source label as stored in the anonymous counter (same charset as /api/e), e.g. utm:youtube, google.com.
export const cleanSrc = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9_.:/-]+/g, '').slice(0, 24);

// Free first photo: a new account gets FREE_CREDITS (= one photo effect) while today's FREE_DAILY_CAP lasts.
// Counted in free_grants (one row per UTC day). Any error (e.g. table not created yet) → no free credit, never a failed login.
export const FREE_CREDITS = 2;
async function takeFreeGrant(env) {
  const raw = env.FREE_DAILY_CAP;
  const cap = raw === undefined || raw === '' ? 150 : Number(raw);
  if (!(cap > 0)) return false;
  try {
    const day = new Date().toISOString().slice(0, 10);
    const r = await env.APP.prepare('INSERT INTO free_grants (day, n) VALUES (?, 1) ON CONFLICT (day) DO UPDATE SET n = n + 1 WHERE n < ?').bind(day, cap).run();
    return Boolean(r && r.meta && r.meta.changes);
  } catch (e) { console.log('free grant skipped', String(e).slice(0, 120)); return false; }
}

// Find or create the user for an email; returns the user row.
export async function userByEmail(env, email) {
  let u = await env.APP.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
  if (!u) {
    const id = 'u_' + rand(10);
    const ins = await env.APP.prepare('INSERT OR IGNORE INTO users (id, email, credits) VALUES (?, ?, 0)').bind(id, email).run();
    // only the request that actually created the row can grant, so a double sign-in can't grant twice
    if (ins && ins.meta && ins.meta.changes && await takeFreeGrant(env)) {
      await env.APP.prepare('UPDATE users SET credits = credits + ? WHERE id = ?').bind(FREE_CREDITS, id).run().catch(() => {});
    }
    u = await env.APP.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
  }
  return u;
}

export async function startSession(env, userId) {
  const token = rand(32);
  await env.APP.prepare('INSERT INTO sessions (token, user_id, expires) VALUES (?, ?, ?)').bind(token, userId, now() + SESSION_DAYS * 86400e3).run();
  return token;
}

export async function currentUser(env, request) {
  const t = readCookie(request, 'sid');
  if (!t || !env.APP) return null;
  return env.APP.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires > ?').bind(t, now()).first();
}

// Same-origin check for state-changing POSTs (cookies are SameSite=Lax; this blocks cross-site form posts too).
export function sameOrigin(request) {
  const host = new URL(request.url).host;
  const o = request.headers.get('origin');
  if (!o) return true; // non-browser clients; still need a session cookie
  try { return new URL(o).host === host; } catch (_) { return false; }
}

// Generation needs only the database + fal key (so samples can be made before payments are wired);
// plans need Creem. Each part switches on by itself when its environment variables are set.
export const isLive = (env) => Boolean(env.APP && env.FAL_KEY);
export const canPay = (env) => Boolean(env.APP && env.CREEM_API_KEY && env.CREEM_PRODUCT_STARTER && env.CREEM_PRODUCT_PRO);
export const publicConfig = (env) => ({ live: isLive(env), pay: canPay(env), googleClientId: env.GOOGLE_CLIENT_ID || '', email: Boolean(env.RESEND_API_KEY) });
