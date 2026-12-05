// POST /api/webhook/creem — Creem webhook (register this URL in Creem → Developers → Webhooks).
// Credits are granted once per paid transaction: checkout.completed (first payment) and subscription.paid (every
// payment, incl. the first) both carry the same transaction id, and payments.tx_id makes the grant idempotent.
// One-time products (PLANS[k].once, e.g. the Holiday pack) only send checkout.completed; the same path grants them.
import { PLANS } from '../../../lib/effects.js';
import { json, cleanEmail, userByEmail, cleanSrc } from '../../../lib/util.js';

async function hmacHex(secret, body) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

function planFor(env, productId) {
  for (const [k, p] of Object.entries(PLANS)) if (env[p.envProduct] && env[p.envProduct] === productId) return k;
  return null;
}

async function findUser(env, { userId, customerId, email }) {
  if (userId) { const u = await env.APP.prepare('SELECT * FROM users WHERE id = ?').bind(userId).first(); if (u) return u; }
  if (customerId) { const u = await env.APP.prepare('SELECT * FROM users WHERE creem_customer = ?').bind(customerId).first(); if (u) return u; }
  if (email) return userByEmail(env, cleanEmail(email));
  return null;
}

async function grant(env, { tx, productId, userId, customerId, email, src }) {
  const plan = planFor(env, productId);
  if (!plan || !tx) return 'ignored (unknown product or no transaction)';
  const user = await findUser(env, { userId, customerId, email });
  if (!user) return 'ignored (no user)';
  const credits = PLANS[plan].credits;
  const ins = await env.APP.prepare('INSERT OR IGNORE INTO payments (tx_id, user_id, plan, credits) VALUES (?, ?, ?, ?)').bind(tx, user.id, plan, credits).run();
  if (!ins.meta.changes) return 'duplicate';
  await env.APP.prepare('UPDATE users SET credits = credits + ?, creem_customer = COALESCE(?, creem_customer) WHERE id = ?').bind(credits, customerId || null, user.id).run();
  if (env.DB) { // shared anonymous counter
    const day = new Date().toISOString().slice(0, 10);
    await env.DB.prepare('INSERT INTO counts (day, site, page, event, detail, n) VALUES (?, ?, ?, ?, ?, 1) ON CONFLICT (day, site, page, event, detail) DO UPDATE SET n = n + 1')
      .bind(day, 'homealoneai.app', '/api/webhook', 'paid', (cleanSrc(src) ? plan + ':' + cleanSrc(src) : plan).slice(0, 40)).run().catch(() => {});
  }
  return 'granted ' + credits;
}

export async function onRequestPost({ request, env }) {
  const raw = await request.text();
  const sig = request.headers.get('creem-signature') || '';
  if (!env.CREEM_WEBHOOK_SECRET || !same(await hmacHex(env.CREEM_WEBHOOK_SECRET, raw), sig)) return new Response('bad signature', { status: 401 });
  let ev; try { ev = JSON.parse(raw); } catch (_) { return new Response('bad json', { status: 400 }); }
  const o = ev.object || {};
  let outcome = 'ignored';
  if (ev.eventType === 'checkout.completed') {
    outcome = await grant(env, { tx: o.order && o.order.transaction, productId: (o.product && o.product.id) || (o.order && o.order.product),
      userId: o.metadata && o.metadata.user_id, customerId: o.customer && o.customer.id, email: o.customer && o.customer.email, src: o.metadata && o.metadata.src });
  } else if (ev.eventType === 'subscription.paid') {
    outcome = await grant(env, { tx: (o.last_transaction && o.last_transaction.id) || o.last_transaction_id, productId: o.product && o.product.id,
      userId: o.metadata && o.metadata.user_id, customerId: o.customer && o.customer.id, email: o.customer && o.customer.email, src: o.metadata && o.metadata.src });
  }
  console.log('creem', ev.eventType, ev.id, outcome);
  return json({ ok: true, outcome });
}
