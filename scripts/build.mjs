// Static build: one page per entry in src/pages.json, plus pricing / privacy / terms, sitemap and robots.
// Env: SITE_URL (default https://homealoneai.app), NOINDEX=1 for previews, OUT (default dist/).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { EFFECTS, PLANS, perPlan, PORTRAIT } from '../lib/effects.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = (process.env.SITE_URL || 'https://homealoneai.app').replace(/\/$/, '');
const NOINDEX = process.env.NOINDEX === '1';
const BRAND = 'Home Alone AI';
const dist = path.resolve(process.env.OUT || path.join(root, 'dist'));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pages = JSON.parse(fs.readFileSync(path.join(root, 'src/pages.json'), 'utf8'));
for (const p of pages) for (const e of p.effects) if (!EFFECTS[e]) throw new Error(`${p.slug}: unknown effect ${e}`);

try { fs.rmSync(dist, { recursive: true, force: true }); } catch { /* overwrite in place */ }
fs.mkdirSync(dist, { recursive: true });
const write = (rel, s) => { const f = path.join(dist, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
const copyDir = (from, to) => { if (!fs.existsSync(from)) return; for (const f of fs.readdirSync(from, { withFileTypes: true })) { const a = path.join(from, f.name), b = path.join(to, f.name); if (f.isDirectory()) { fs.mkdirSync(b, { recursive: true }); copyDir(a, b); } else fs.copyFileSync(a, b); } };
copyDir(path.join(root, 'public'), dist);
// own scripts/styles get ?v=<content hash> so a deploy never mixes new pages with cached old scripts
const ver = {};
for (const f of ['app.js', 'admin.js', 'styles.css']) { const s = fs.readFileSync(path.join(root, 'src', f)); write(f, s); ver[f] = crypto.createHash('sha1').update(s).digest('hex').slice(0, 10); }
const samples = new Set(fs.existsSync(path.join(root, 'public/samples')) ? fs.readdirSync(path.join(root, 'public/samples')) : []);

const NAV = [['/home-alone-scream-ai/', 'Scream'], ['/home-alone-ai-photo/', 'Photo'], ['/home-alone-ai-video/', 'Video'], ['/home-alone-ai-trend/', 'How to'], ['/pricing/', 'Pricing']];
// keyword anchors for in-body internal links (one per page)
const ANCHOR = { '': 'Home Alone AI', 'home-alone-scream-ai': 'Home Alone scream AI', 'home-alone-ai-photo': 'Home Alone AI photo', 'home-alone-ai-video': 'Home Alone AI video', 'home-alone-ai-trend': 'how to do the Home Alone AI trend', 'home-alone-new-york-ai': 'Home Alone New York AI video' };
// section text: plain text plus [anchor](/internal-path/) links; an array of strings renders as numbered steps
const rich = (t) => esc(t).replace(/\[([^\]]+)\]\((\/[^)\s]*)\)/g, '<a href="$2">$1</a>');
const sectionHtml = ([h, t]) => `<h2>${esc(h)}</h2>${Array.isArray(t) ? `<ol>${t.map((x) => `<li>${rich(x)}</li>`).join('')}</ol>` : `<p>${rich(t)}</p>`}`;
// optional real sample result right under the hero (served from KV at /samples/<effect-id>)
const sampleHtml = (id) => { if (!id) return ''; const e = EFFECTS[id]; if (!e) throw new Error(`unknown sample ${id}`);
  const m = e.kind === 'video' ? `<video src="/samples/${id}" muted playsinline loop controls preload="metadata" aria-label="${esc(e.label)} example"></video>` : `<img src="/samples/${id}" alt="${esc(e.label)} example" loading="lazy">`;
  return `<figure class="sample">${m}<figcaption>Example made on this site from a fictional AI-generated person</figcaption></figure>`; };
const url = (slug) => `${SITE}/${slug ? slug + '/' : ''}`;

function shell({ slug, title, description, body, jsonld = [] }) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="p:domain_verify" content="302f38a8eeb139ddd6c173d700ffd620">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url(slug)}">${NOINDEX ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${url(slug)}"><meta property="og:image" content="${SITE}/og.png"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/styles.css?v=${ver['styles.css']}">
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('')}
</head><body>
<header class="top"><div class="wrap"><a class="brand" href="/">Home Alone <span>AI</span></a><nav class="links">${NAV.map(([h, l]) => `<a href="${h}">${l}</a>`).join('')}</nav><div class="acct" id="acct"></div></div></header>
<main class="wrap">${body}</main>
<footer><div class="wrap">${BRAND} is an independent fan tool. Not affiliated with, endorsed or sponsored by 20th Century Studios or The Walt Disney Company; "Home Alone" is used only to describe the trend. No film footage, audio or characters are used.<br>
<a href="/home-alone-ai-trend/">How to do the trend</a> · <a href="/pricing/">Pricing</a> · <a href="/privacy/">Privacy</a> · <a href="/terms/">Terms</a> · <a href="mailto:hello@${new URL(SITE).hostname}">Contact</a>
<div class="badges"><a href="https://saascity.io" target="_blank" rel="noopener nofollow"><img src="https://saascity.io/badges/featured-dark.svg" alt="Featured on SaaSCity" width="150" height="54" loading="lazy" /></a> <a href="https://findly.tools/home-alone-ai?utm_source=home-alone-ai" target="_blank" rel="noopener noreferrer"><img src="https://findly.tools/badges/findly-tools-badge-light.svg" alt="Featured on Findly.tools" width="175" height="55" loading="lazy" /></a></div></div></footer>
${modals()}
<script src="/app.js?v=${ver['app.js']}" defer></script></body></html>`;
}

function modals() {
  return `<dialog id="dlg-login"><button class="x" data-close>&times;</button><h3>Sign in to generate</h3>
<div id="gbtn"></div><div class="or">or get a sign-in link by email</div>
<form id="email-form"><input type="email" name="email" required placeholder="you@example.com" autocomplete="email"><button class="btn red" style="width:100%">Email me a link</button></form><p id="email-msg"></p></dialog>
<dialog id="dlg-plans"><button class="x" data-close>&times;</button><h3>Get credits</h3><p>Generation runs on paid AI models, so it needs credits. Monthly plans cancel anytime; the Holiday pack is a one-time payment.</p>${plansHtml(true)}</dialog>`;
}

function plansHtml(inDialog) {
  return `<div class="plans">${Object.entries(PLANS).map(([k, p]) => `<div class="plan"><h3>${p.label}</h3><div class="p">${p.price}<small>${p.once ? ' one-time' : '/month'}</small></div>
<ul><li>${p.once ? `${p.credits} credits, pay once — no subscription` : `${p.credits} credits every month`}</li><li>≈ ${perPlan(k, 'video')} videos or ${perPlan(k, 'photo')} photos</li><li>All effects, no watermark</li><li>Failed runs refunded</li></ul>
<button class="btn red" data-plan="${k}" style="width:100%">${inDialog ? 'Continue' : 'Get ' + p.label}</button></div>`).join('')}</div>`;
}

function toolHtml(p) {
  const fx = p.effects.map((id, i) => { const e = EFFECTS[id]; const img = samples.has(id + '.webp') ? `<img src="/samples/${id}.webp" alt="${esc(e.label)} example" loading="lazy">` : '';
    return `<label>${img}<input type="radio" name="fx" value="${id}"${i ? '' : ' checked'}><b>${esc(e.label)}</b>${esc(e.short)}<span class="cr">${e.kind.toUpperCase()} · ${e.credits} CREDITS</span></label>`; }).join('');
  return `<div class="tool" id="tool"><div class="fx">${fx}</div>
<div class="up"><div class="drop" id="drop" tabindex="0"><div id="drop-msg"><b>Upload your photo</b><br>JPG, PNG or HEIC from your phone · one person, face visible</div><input type="file" id="file" accept="image/*" hidden></div>
<div class="side"><label><input type="checkbox" id="consent"> This is me, or I have the person's permission (parent/guardian for kids).</label>
<button class="btn red" id="go" style="width:100%">Generate</button><div id="credits-note" style="margin-top:8px;color:var(--mute)"></div></div></div>
<div class="status" id="status"></div><div class="result" id="result"></div></div>`;
}

const sitemap = [];
for (const p of pages) {
  const jsonld = [
    { '@context': 'https://schema.org', '@type': 'WebApplication', name: p.h1, url: url(p.slug), applicationCategory: 'MultimediaApplication', operatingSystem: 'Any (web browser)', offers: Object.values(PLANS).map((x) => ({ '@type': 'Offer', name: x.once ? x.label + ' (one-time)' : x.label + ' (monthly)', price: x.price.replace('$', ''), priceCurrency: 'USD' })), description: p.description },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ];
  const others = pages.filter((x) => x !== p).map((x) => `<li><a href="/${x.slug ? x.slug + '/' : ''}">${esc(x.h1)}</a></li>`).join('');
  const also = pages.filter((x) => x !== p).map((x) => `<a href="/${x.slug ? x.slug + '/' : ''}">${esc(ANCHOR[x.slug] || x.h1)}</a>`).join(' · ');
  const body = `<div class="hero${p.sample ? ' has-sample' : ''}"><div><span class="tag">▶ PLAY · DEC 1990</span><h1>${esc(p.h1)}</h1><p class="lead">${esc(p.lead)}</p></div>${sampleHtml(p.sample)}</div>
${toolHtml(p)}
<p class="also">Also try: ${also}</p>
<section class="copy">${(p.prompts || []).length ? `<h2>Free prompts</h2>${p.prompts.map(([t, s]) => `<p><b>${esc(t)}</b></p><div class="prompt"><button data-copy>Copy</button>${esc(s)}</div>`).join('')}` : ''}
${p.sections.map(sectionHtml).join('')}
<h2>Pricing</h2>${plansHtml(false)}
<h2>FAQ</h2>${p.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
<h2>More Home Alone AI effects</h2><ul>${others}</ul></section>`;
  write((p.slug ? p.slug + '/' : '') + 'index.html', shell({ slug: p.slug, title: p.title, description: p.description, body, jsonld }));
  sitemap.push(url(p.slug));
}

const simple = (slug, title, description, html) => { write(slug + '/index.html', shell({ slug, title, description, body: `<section class="copy" style="padding-top:20px">${html}</section>` })); sitemap.push(url(slug)); };
simple('pricing', 'Pricing – Home Alone AI', 'Home Alone AI pricing: your first photo is free. Holiday pack $4.99 one-time (30 credits), Starter $9.90/month (100 credits), Pro $19.90/month (220 credits). Photos 2 credits, videos 10.',
  `<h1>Pricing</h1><p class="lead">Your first photo is free: new accounts get 2 credits, enough for one photo effect. Photo effects use 2 credits, video effects 10. Credits roll over while your plan is active. Failed generations are refunded automatically. </p>${plansHtml(false)}
<h2>One-time or monthly?</h2><p>The Holiday pack is a single $4.99 payment for 30 credits (3 videos or 15 photos) — no subscription, nothing to cancel. Starter and Pro renew monthly until you cancel.</p>
<h2>Cancelling</h2><p>Sign in and click <b>Manage plan</b> at the top of any page to cancel a monthly plan, change your card or download invoices (the link in your receipt email works too). You keep your credits until the end of the paid month.</p>
<h2>How long are results kept?</h2><p>Download your photo or video right after it is made. Result links are hosted by our AI provider and can expire after a few days; we do not keep a copy.</p>
<h2>Is it free?</h2><p>Your first photo is free: every new account gets 2 credits, enough for one photo effect (we cap the number of free accounts per day, so on very busy days new accounts may start at 0). Videos are not free: each one runs a paid AI video model (about 5 seconds of Kling video plus an image step). The pack and plans keep the price per video well under what the models cost on their own sites.</p>`);
simple('privacy', 'Privacy – Home Alone AI', 'How Home Alone AI handles your photos and account data.',
  `<h1>Privacy</h1><p>Last updated: ${new Date().toISOString().slice(0, 10)}</p>
<h2>Your photos</h2><p>The photo you upload is sent to our AI provider (fal.ai, which runs the image and video models) only to make your result. We do not keep your uploaded photo on our servers. Results are stored by the provider at a private-by-obscurity link so you can download them; save your files, links may expire.</p>
<h2>Account data</h2><p>We store your email address, your credit balance, your generation history (effect, time, result link) and your subscription status. Payments are processed by Creem (our merchant of record); we never see your card number.</p>
<h2>Emails</h2><p>Besides sign-in links and receipts, we may email account holders about the service itself (for example when plans open or a new effect launches). Not often, and never sold or shared. To opt out, just reply to any of these emails and we will stop.</p>
<h2>Analytics</h2><p>We count page views and button clicks as anonymous daily totals, including which kind of site or link first brought a browser here (stored in your browser only). No advertising cookies. A single session cookie keeps you signed in.</p>
<h2>Deleting your data</h2><p>Email hello@${new URL(SITE).hostname} from your account email and we will delete your account and history within 7 days.</p>`);
simple('terms', 'Terms – Home Alone AI', 'Terms of use for Home Alone AI.',
  `<h1>Terms of use</h1><p>Last updated: ${new Date().toISOString().slice(0, 10)}</p>
<h2>What you may upload</h2><p>Only photos of yourself, or of people who gave you permission. For anyone under 18 you must be their parent or legal guardian. No nudity, no public figures without consent, nothing meant to deceive, harass or impersonate.</p>
<h2>What you get</h2><p>AI-generated images and videos for personal and social-media use. Results vary; you can always generate again. Do not present results as real footage.</p>
<h2>Plans and refunds</h2><p>Starter and Pro renew monthly until cancelled. The Holiday pack is a one-time payment and does not renew. Credits from a failed generation are returned automatically. For billing problems contact us or Creem, our merchant of record.</p>
<h2>Not affiliated</h2><p>${BRAND} is an independent fan tool, not affiliated with 20th Century Studios or The Walt Disney Company. We do not use any film footage, audio or characters.</p>`);
// small utility pages (not in sitemap)
write('signed-in/index.html', shell({ slug: 'signed-in', title: 'Signed in – Home Alone AI', description: 'Signed in.', body: '<section class="copy" style="padding-top:20px"><h1>You are signed in</h1><p><a class="btn red" href="/">Make your Home Alone video</a></p></section>' }).replace('<link rel="canonical"', '<meta name="robots" content="noindex"><link rel="canonical"'));
write('thanks/index.html', shell({ slug: 'thanks', title: 'Thanks – Home Alone AI', description: 'Payment received.', body: '<section class="copy" style="padding-top:20px"><h1>Thanks — your credits are on the way</h1><p>Credits usually appear within a few seconds. <a class="btn red" href="/">Start generating</a></p></section>' }).replace('<link rel="canonical"', '<meta name="robots" content="noindex"><link rel="canonical"'));

// admin sample maker (noindex, not in sitemap, needs ADMIN_EMAILS)
write('admin/index.html', `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Samples admin</title>
<style>body{font:14px system-ui;margin:20px;max-width:1100px}textarea{width:100%;height:90px}td{vertical-align:top;padding:8px;border-top:1px solid #ddd}.out{display:flex;gap:10px;flex-wrap:wrap}.res{width:220px}.res img,.res video,#pimg img{width:220px;border-radius:6px;display:block}button{padding:6px 10px;margin:4px 0}</style></head><body>
<h2>Samples admin</h2><div id="adm"><p>Credits: <b id="cr">…</b></p>
<h3>1. Fictional portrait (no real person)</h3><textarea id="prompt">${esc(PORTRAIT.stills)}</textarea><br><button id="mk">Make portrait (2 credits)</button> <span id="pst"></span><div id="pimg"></div>
<h3>2. Run effects on it</h3><button id="all">Run all</button><table>${Object.entries(EFFECTS).map(([id, e]) => `<tr><td><b>${esc(e.label)}</b><br>${e.kind} · ${e.credits} cr<br><button data-run="${id}" data-kind="${e.kind}" disabled>Run</button> <span class="st"></span></td><td><div class="out"></div></td></tr>`).join('')}</table></div>
<script src="/admin.js?v=${ver['admin.js']}"></script></body></html>`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map((u) => `<url><loc>${u}</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', NOINDEX ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nDisallow: /api/\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
write('404.html', shell({ slug: '404', title: 'Not found – Home Alone AI', description: 'Page not found.', body: '<section class="copy" style="padding-top:20px"><h1>This page isn\'t here.</h1><p><a href="/">Back to Home Alone AI</a></p></section>' }));
console.log(`built ${sitemap.length} indexable pages → ${dist}`);
