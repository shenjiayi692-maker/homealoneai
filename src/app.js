// Home Alone AI — page script: account pill, effect picker, upload, generate + poll, sign-in and plan dialogs.
(() => {
  const $ = (s) => document.querySelector(s);
  const ev = (e, d) => { try { navigator.sendBeacon('/api/e', JSON.stringify({ t: 'homealone', e, p: location.pathname, d: d || '' })); } catch (_) { /* ignore */ } };
  const api = async (url, body) => {
    const r = await fetch(url, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});
    let j = {}; try { j = await r.json(); } catch (_) { /* empty */ }
    if (!r.ok) { const err = new Error(j.error || 'Something went wrong (' + r.status + ')'); err.code = j.code; err.status = r.status; throw err; }
    return j;
  };
  let me = null, cfg = { live: false };
  const open = (id) => { const d = $(id); if (d && !d.open) d.showModal(); };
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.matches('[data-close]')) t.closest('dialog').close();
    if (t.matches('[data-copy]')) { navigator.clipboard.writeText(t.parentElement.textContent.replace(/^Copy/, '').trim()); t.textContent = 'Copied'; }
    if (t.matches('[data-plan]')) buy(t.dataset.plan, t);
    if (t.matches('[data-logout]')) api('/api/auth/logout', {}).then(() => location.reload());
    if (t.matches('[data-login]')) open('#dlg-login');
  });

  // referrer as traffic source (domain only)
  // traffic source: utm_source on promo links wins (e.g. ?utm_source=reddit), else the referrer's domain
  let src = ''; try { const u = new URLSearchParams(location.search).get('utm_source'); src = u ? 'utm:' + u : document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : 'direct'; if (src === location.hostname) src = 'internal'; } catch (_) { /* ignore */ }
  ev('view', src);
  // first-touch source (kept across visits) is attached to every funnel event as "<what>:<source>", and to checkout
  let first = ''; try { first = localStorage.getItem('ha-src') || ''; if (!first) { first = src.toLowerCase().replace(/[^a-z0-9_.:/-]+/g, '').slice(0, 24) || 'direct'; localStorage.setItem('ha-src', first); } } catch (_) { first = 'unknown'; }
  const evs = (e, what) => ev(e, (what + ':' + first).slice(0, 40));

  function renderAcct() {
    const a = $('#acct'); if (!a) return;
    if (me) a.innerHTML = `<span>${me.credits} credits</span> ${me.plan ? '<button class="btn ghost" data-portal>Manage plan</button>' : ''} <button class="btn ghost" data-plan-open>Get credits</button> <button class="btn ghost" data-logout>Sign out</button>`;
    else a.innerHTML = '<button class="btn ghost" data-login>Sign in</button>';
    const n = $('#credits-note');
    if (n) n.textContent = !cfg.live ? 'Generation opens very soon — sign in and we\'ll email you.' : me ? `You have ${me.credits} credits.` : 'Your first photo is free — sign in and generate. Videos need credits. Failed runs are refunded.';
  }
  document.addEventListener('click', async (e) => {
    if (e.target.matches('[data-plan-open]')) open('#dlg-plans');
    if (e.target.matches('[data-portal]')) { e.target.disabled = true; try { location.href = (await api('/api/portal', {})).url; } catch (err) { e.target.disabled = false; alert(err.message); } }
  });

  async function buy(plan, btn) {
    if (!me) { sessionStorage.setItem('after-login', 'plans'); return open('#dlg-login'); }
    if (!cfg.pay) return alert('Plans open in the next few days. You are signed in — we will email you when they are live.');
    btn.disabled = true; evs('checkout', plan);
    try { const j = await api('/api/checkout', { plan, src: first }); location.href = j.url; }
    catch (err) { btn.disabled = false; alert(err.message); }
  }

  // ---- Google sign-in (Google Identity Services) ----
  function initGoogle() {
    if (!cfg.googleClientId || !$('#gbtn')) return;
    const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = () => {
      google.accounts.id.initialize({ client_id: cfg.googleClientId, callback: async (r) => {
        try { await api('/api/auth/google', { credential: r.credential }); evs('login', 'google'); await refresh(); $('#dlg-login').close(); after(); } catch (err) { $('#email-msg').textContent = err.message; }
      } });
      google.accounts.id.renderButton($('#gbtn'), { theme: 'filled_blue', size: 'large', width: 340, text: 'continue_with' });
    };
    document.head.appendChild(s);
  }
  const after = () => { if (sessionStorage.getItem('after-login') === 'plans') { sessionStorage.removeItem('after-login'); if (me && me.credits < 2) open('#dlg-plans'); } };
  $('#email-form')?.addEventListener('submit', async (e) => {
    e.preventDefault(); const m = $('#email-msg'); m.textContent = 'Sending…';
    try { await api('/api/auth/email', { email: e.target.email.value, back: location.pathname }); m.textContent = 'Check your inbox for the sign-in link (and the spam folder).'; evs('login', 'email-sent'); }
    catch (err) { m.textContent = err.message; }
  });

  async function refresh() { try { const j = await api('/api/me'); me = j.user; cfg = j.config; } catch (_) { me = null; } renderAcct(); }

  // ---- tool ----
  const tool = $('#tool');
  let image = null;
  if (tool) {
    const drop = $('#drop'), file = $('#file');
    drop.addEventListener('click', () => file.click());
    drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') file.click(); });
    drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('over'));
    drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); if (e.dataTransfer.files[0]) load(e.dataTransfer.files[0]); });
    file.addEventListener('change', () => file.files[0] && load(file.files[0]));
    $('#go').addEventListener('click', generate);
  }

  // shrink to ≤1024 px JPEG so the upload is small and the models get a sane size
  async function load(f) {
    const status = $('#status'); status.textContent = '';
    try {
      const bmp = await createImageBitmap(f, { imageOrientation: 'from-image' });
      const k = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      image = c.toDataURL('image/jpeg', 0.88);
      $('#drop-msg').innerHTML = `<img src="${image}" alt="your photo">Tap to change photo`;
      evs('upload', 'ok');
    } catch (_) { image = null; status.innerHTML = '<span class="err">Could not read that image. Try a JPG or PNG (on iPhone: Share → Save as JPEG, or take a screenshot).</span>'; evs('upload', 'fail'); }
  }

  async function generate() {
    const status = $('#status'), result = $('#result'), go = $('#go');
    const fx = document.querySelector('input[name=fx]:checked').value;
    if (!image) return (status.innerHTML = '<span class="err">Upload a photo first.</span>');
    if (!$('#consent').checked) return (status.innerHTML = '<span class="err">Please confirm you have permission to use this photo.</span>');
    if (!me) { sessionStorage.setItem('after-login', 'plans'); return open('#dlg-login'); }
    if (!cfg.live) return (status.innerHTML = 'Generation opens very soon. You\'re signed in — we\'ll email you the moment it\'s live.');
    go.disabled = true; result.innerHTML = ''; evs('generate', fx);
    status.innerHTML = 'Sending your photo…<div class="bar"><i></i></div>';
    try {
      const j = await api('/api/generate', { effect: fx, image });
      me.credits = j.credits; renderAcct();
      await poll(j.job, j.kind);
    } catch (err) {
      if (err.code === 'credits') { status.textContent = cfg.pay ? '' : 'Plans open in the next few days — we will email you when they are live.'; if (cfg.pay) open('#dlg-plans'); }
      else status.innerHTML = `<span class="err">${err.message}</span>`;
    } finally { go.disabled = false; }
  }

  async function poll(id, kind) {
    const status = $('#status'), result = $('#result'), t0 = Date.now();
    for (;;) {
      await new Promise((r) => setTimeout(r, 4000));
      const s = Math.round((Date.now() - t0) / 1000);
      let j; try { j = await api('/api/job?id=' + encodeURIComponent(id)); } catch (err) { if (s > 900) throw err; continue; }
      if (j.status === 'done') {
        status.textContent = 'Done! Save it — links can expire.'; evs('gen_ok', kind);
        result.innerHTML = kind === 'video'
          ? `<video src="${j.url}" controls autoplay loop playsinline></video><p><a class="btn red" href="${j.url}" download target="_blank" rel="noopener">Download MP4</a></p>`
          : `<img src="${j.url}" alt="Your Home Alone AI result"><p><a class="btn red" href="${j.url}" download target="_blank" rel="noopener">Download image</a></p>`;
        return;
      }
      if (j.status === 'failed') { evs('gen_fail', kind); if (typeof j.credits === 'number') { me.credits = j.credits; renderAcct(); } throw new Error((j.error || 'Generation failed.') + ' Your credits were refunded.'); }
      const step = j.stage === 'video' ? 'Animating your scene (step 2 of 2)…' : kind === 'video' ? 'Building your 1990 scene (step 1 of 2)…' : 'Developing your 1990 photo…';
      status.innerHTML = `${step} ${s}s<div class="bar"><i></i></div>`;
    }
  }

  // sample videos are 4–6 MB: load and play only when the card is on screen
  const lazyVideos = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((en) => { const v = en.target; if (en.isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); }), { rootMargin: '200px' }) : { observe: (v) => { v.src = v.dataset.src; } };
  // public samples (stored by the admin page) → show them on the effect cards
  fetch('/api/samples').then((r) => r.json()).then((s) => {
    document.querySelectorAll('.fx label').forEach((l) => {
      const id = l.querySelector('input').value; if (!s[id] || l.querySelector('img,video')) return;
      const m = s[id] === 'video' ? Object.assign(document.createElement('video'), { muted: true, loop: true, autoplay: true, playsInline: true }) : document.createElement('img');
      m.alt = l.querySelector('b').textContent + ' example';
      if (m.tagName === 'IMG') { m.loading = 'lazy'; m.src = '/samples/' + id; }
      else { m.setAttribute('muted', ''); m.preload = 'none'; m.dataset.src = '/samples/' + id; lazyVideos.observe(m); }
      l.insertBefore(m, l.firstChild);
    });
  }).catch(() => {});

  refresh().then(() => { initGoogle(); after(); if (new URLSearchParams(location.search).get('buy')) open('#dlg-plans'); });
})();
