// Admin page (/admin/): make a fictional portrait, run every effect on it, keep the best results as public samples.
(async () => {
  const $ = (s) => document.querySelector(s);
  const api = async (url, body) => {
    const r = await fetch(url, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status); return j;
  };
  const me = await api('/api/me').catch(() => ({}));
  if (!me.user || !me.user.admin) { $('#adm').innerHTML = '<p>Sign in with the admin account first.</p>'; return; }
  const credits = (n) => { $('#cr').textContent = n; };
  credits(me.user.credits);
  const poll = async (job, el) => {
    const t0 = Date.now();
    for (;;) {
      await new Promise((r) => setTimeout(r, 4000));
      const j = await api('/api/job?id=' + job).catch(() => ({ status: 'running' }));
      if (j.status === 'done') return j.url;
      if (j.status === 'failed') { if (typeof j.credits === 'number') credits(j.credits); throw new Error('failed (refunded)'); }
      el.textContent = (j.stage || '') + ' ' + Math.round((Date.now() - t0) / 1000) + 's';
    }
  };
  const media = (url, kind) => kind === 'video' ? `<video src="${url}" controls loop playsinline></video>` : `<img src="${url}">`;
  let portrait = '';
  $('#mk').onclick = async () => {
    const st = $('#pst'); st.textContent = 'starting…';
    try {
      const j = await api('/api/generate', { effect: 'portrait', prompt: $('#prompt').value });
      credits(j.credits); portrait = await poll(j.job, st);
      $('#pimg').innerHTML = media(portrait, 'photo'); st.textContent = 'ready'; document.querySelectorAll('[data-run]').forEach((b) => (b.disabled = false));
    } catch (e) { st.textContent = e.message; }
  };
  const run = async (b) => {
    const row = b.closest('tr'), out = row.querySelector('.out'), st = row.querySelector('.st');
    b.disabled = true; st.textContent = 'starting…';
    try {
      const j = await api('/api/generate', { effect: b.dataset.run, image: portrait });
      credits(j.credits); const url = await poll(j.job, st);
      st.textContent = 'done';
      const div = document.createElement('div'); div.className = 'res';
      div.innerHTML = media(url, b.dataset.kind) + `<button data-keep="${j.job}">Use as sample</button>`;
      out.prepend(div);
    } catch (e) { st.textContent = e.message; } finally { b.disabled = false; }
  };
  document.addEventListener('click', async (e) => {
    const t = e.target;
    if (t.matches('[data-run]')) run(t);
    if (t.matches('#all')) { const bs = [...document.querySelectorAll('[data-run]')]; for (let i = 0; i < bs.length; i += 3) await Promise.all(bs.slice(i, i + 3).map(run)); }
    if (t.matches('[data-keep]')) { t.disabled = true; try { const k = await api('/api/admin/keep', { job: t.dataset.keep }); t.textContent = 'Saved ✓ (' + Math.round(k.bytes / 1024) + ' KB)'; } catch (err) { t.textContent = err.message; t.disabled = false; } }
  });
})();
