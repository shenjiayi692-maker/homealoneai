// POST /api/auth/email { email, back } — emails a one-time sign-in link (valid 30 min) via Resend.
import { json, fail, rand, now, cleanEmail, validEmail, sameOrigin } from '../../../lib/util.js';

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return fail('Bad origin', 403);
  if (!env.RESEND_API_KEY || !env.APP) return fail('Email sign-in is not set up yet — please use Google.', 503);
  let body; try { body = await request.json(); } catch (_) { return fail('Bad request'); }
  const email = cleanEmail(body.email);
  if (!validEmail(email)) return fail('Please enter a valid email address.');
  const back = /^\/[a-z0-9\-/]*$/.test(String(body.back || '')) ? body.back : '/';
  // at most 3 links per address per 30 min
  const recent = await env.APP.prepare('SELECT COUNT(*) AS n FROM login_tokens WHERE email = ? AND expires > ?').bind(email, now()).first();
  if (recent.n >= 3) return fail('We already sent you a link. Check your inbox and spam folder.', 429);
  const token = rand(24);
  await env.APP.prepare('INSERT INTO login_tokens (token, email, back, expires) VALUES (?, ?, ?, ?)').bind(token, email, back, now() + 30 * 60e3).run();
  const origin = new URL(request.url).origin;
  const link = `${origin}/api/auth/verify?t=${token}`;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { authorization: 'Bearer ' + env.RESEND_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: env.MAIL_FROM || `Home Alone AI <hello@${new URL(origin).hostname}>`, to: [email], subject: 'Your Home Alone AI sign-in link',
      html: `<p>Click to sign in to Home Alone AI:</p><p><a href="${link}" style="font-size:18px">Sign in</a></p><p>The link works for 30 minutes. If you didn't ask for it, ignore this email.</p>`,
      text: `Sign in to Home Alone AI: ${link}\nThe link works for 30 minutes.`,
    }),
  });
  if (!r.ok) { console.log('resend', r.status, await r.text()); return fail('Could not send the email. Please try Google sign-in.', 502); }
  return json({ ok: true });
}
