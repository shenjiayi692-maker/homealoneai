// Anonymous usage counter (binding "DB" → shared D1 "site-events", same counts table as the other sites).
// Stores daily totals only: no IP, no cookie, no photo.
const EVENTS = ['view', 'upload', 'login', 'generate', 'gen_ok', 'gen_fail', 'checkout'];
const clean = (s, max) => String(s || '').toLowerCase().replace(/[^a-z0-9_.:/-]+/g, '').slice(0, max);

export async function onRequestPost({ request, env }) {
  const host = new URL(request.url).hostname.replace(/^www\./, '');
  const origin = request.headers.get('origin') || request.headers.get('referer') || '';
  let fromHost = '';
  try { fromHost = new URL(origin).hostname.replace(/^www\./, ''); } catch (_) { /* ignore */ }
  if (fromHost !== host || !env.DB) return new Response(null, { status: 204 });
  let body;
  try { body = JSON.parse(await request.text()); } catch (_) { return new Response(null, { status: 204 }); }
  const event = clean(body.e, 32);
  if (clean(body.t, 40) !== 'homealone' || !EVENTS.includes(event)) return new Response(null, { status: 204 });
  const day = new Date().toISOString().slice(0, 10);
  await env.DB.prepare('INSERT INTO counts (day, site, page, event, detail, n) VALUES (?, ?, ?, ?, ?, 1) ON CONFLICT (day, site, page, event, detail) DO UPDATE SET n = n + 1')
    .bind(day, host, clean(body.p, 80) || '/', event, clean(body.d, 40)).run();
  return new Response(null, { status: 204 });
}
