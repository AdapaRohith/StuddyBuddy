/* Shared helpers: storage, icons, dialogs, toasts, motion. */
window.SB = window.SB || {};
(function () {
  'use strict';
  const SB = window.SB;
  SB.views = {};
  SB.act = {};
  SB.calm = matchMedia('(prefers-reduced-motion: reduce)');
  SB.$ = (s, r) => (r || document).querySelector(s);
  SB.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  SB.esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  SB.cap = s => { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
  SB.plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

  /* ---------- storage (same keys as the original app) ---------- */
  SB.read = (k, d) => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : d; } catch (e) { return d; } };
  SB.write = (k, v) => {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch (e) { SB.toast('Could not save. Browser storage is full or blocked.', 'error'); return false; }
  };
  SB.drop = k => { try { localStorage.removeItem(k); } catch (e) { /* storage blocked */ } };

  /* ---------- dates ---------- */
  SB.key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  SB.day = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  SB.midnight = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  SB.weekStart = d => SB.day(SB.midnight(d), -new Date(d).getDay());
  SB.at = (date, time) => new Date(date + 'T' + (time || '00:00'));
  SB.clock = t => { const p = t.split(':'); const h = +p[0]; return (h % 12 || 12) + ':' + p[1] + (h < 12 ? ' AM' : ' PM'); };
  SB.dayName = k => {
    const d = SB.at(k), now = new Date();
    if (k === SB.key(now)) return 'Today';
    if (k === SB.key(SB.day(now, 1))) return 'Tomorrow';
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };
  SB.span = ms => { const m = Math.floor(ms / 60000); return m < 60 ? m + 'm' : Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : ''); };
  SB.hours = ms => { const h = ms / 3600000; return (h >= 10 ? Math.round(h) : Math.round(h * 10) / 10) + 'h'; };
  SB.ago = iso => {
    const d = new Date(iso), m = Math.floor((Date.now() - d) / 60000);
    if (m < 1) return 'Just now';
    if (m < 60) return SB.plural(m, 'minute') + ' ago';
    if (m < 1440) return SB.plural(Math.floor(m / 60), 'hour') + ' ago';
    if (m < 2880) return 'Yesterday';
    if (m < 10080) return Math.floor(m / 1440) + ' days ago';
    return d.toLocaleDateString();
  };
  SB.size = b => {
    if (!Number.isFinite(b) || b < 1024) return (b || 0) + ' B';
    const u = ['KB', 'MB', 'GB']; let i = 0; b /= 1024;
    while (b >= 1024 && i < 2) { b /= 1024; i++; }
    return b.toFixed(b >= 10 ? 0 : 1) + ' ' + u[i];
  };

  /* ---------- icons ---------- */
  const P = {
    today: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
    groups: '<circle cx="9" cy="9" r="3.5"/><path d="M3 19.5c.6-3.4 3-5 6-5s5.400 1.600 6 5M16 5.800a3.500 3.500 0 0 1 0 6.400M18 15c1.700.800 2.700 2.300 3 4.500"/>',
    library: '<path d="M5 4v16M9.500 4v16M13.500 4.800l5 14.800M3 20h18"/>',
    calendar: '<rect x="4" y="5.500" width="16" height="14.500" rx="2"/><path d="M4 10.500h16M8.500 3.500v4M15.500 3.500v4"/>',
    insights: '<path d="M4 20h16M7 16.500V12M12 16.500V5M17 16.500V9"/>',
    profile: '<circle cx="12" cy="8.500" r="4"/><path d="M4.500 20c.900-4 3.800-6 7.500-6s6.600 2 7.500 6"/>',
    play: '<path d="M8 5.500v13l10.500-6.500z" fill="currentColor"/>', pause: '<path d="M8.500 6v12M15.500 6v12" stroke-width="3"/>',
    stop: '<rect x="7" y="7" width="10" height="10" fill="currentColor"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
    edit: '<path d="M5 19l.8-3.800L16 5l3 3L8.800 18.200zM13.800 7.200l3 3"/>',
    down: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14"/>', up: '<path d="M12 15.500V5M7.500 9L12 4.500 16.500 9M5 20h14"/>',
    eye: '<path d="M2.500 12S6 5.800 12 5.800 21.500 12 21.500 12 18 18.200 12 18.200 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>',
    left: '<path d="M14.500 6L8.500 12l6 6"/>', right: '<path d="M9.500 6l6 6-6 6"/>', refresh: '<path d="M19 12a7 7 0 1 1-2.200-5.100M19 4v4.500h-4.500"/>',
    more: '<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="3"/>', lock: '<rect x="5.500" y="11" width="13" height="9" rx="1.500"/><path d="M8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M15.500 15.500L20 20"/>', send: '<path d="M4 12l16-7.500-5 15.500-3.500-6z"/>',
    video: '<rect x="3" y="7" width="12" height="10" rx="1.500"/><path d="M15 11l6-3.500v9L15 13"/>', phone: '<path d="M6 4h3l1.500 4.500L8.500 10a12 12 0 0 0 5.500 5.500l1.500-2L20 15v3c0 1.500-1 2-2 2C11 20 4 13 4 6c0-1 .5-2 2-2z"/>',
    mic: '<rect x="9.500" y="3.500" width="5" height="10" rx="2.500"/><path d="M6 11.500a6 6 0 0 0 12 0M12 17.500V21"/>', screen: '<rect x="3" y="5" width="18" height="11.500" rx="1.500"/><path d="M8.500 20h7"/>',
    speaker: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
    trash: '<path d="M5 7h14M9.500 7V4.500h5V7M7 7l.8 13h8.400L17 7"/>', share: '<path d="M12 14V4M8 7.500L12 3.500l4 4M6 11v9h12v-9"/>', link: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>',
    flag: '<path d="M6 21V4h11l-2 4 2 4H6"/>', leave: '<path d="M14 4H5v16h9M10 12h10.500M17 8.500l3.500 3.500-3.500 3.500"/>', camera: '<path d="M4 8h4l1.500-2.500h5L16 8h4v11H4z"/><circle cx="12" cy="13" r="3.200"/>',
    doc: '<path d="M6 3.500h8l4 4V20.500H6zM14 3.500V8h4M9 12.500h6M9 16h6"/>', code: '<path d="M8.500 7.500L4 12l4.500 4.500M15.500 7.500L20 12l-4.500 4.500"/>', bell: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4"/>',
    book: '<path d="M12 6.500C10 5 7 4.500 4 5v13.500c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500V20"/>'
  };
  SB.icon = n => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + (P[n] || P.doc) + '</svg>';

  /* ---------- toasts ---------- */
  SB.toast = (msg, kind) => {
    const p = SB.profile && SB.profile.get();
    if (p && !p.settings.toasts && kind !== 'error') return;
    const host = SB.$('#toasts'), el = document.createElement('div');
    el.className = 'toast' + (kind === 'error' ? ' bad' : '');
    el.textContent = msg;
    host.append(el);
    while (host.children.length > 3) host.firstChild.remove();
    /* re-open so messages sit above any open dialog */
    if (host.showPopover) { if (host.matches(':popover-open')) host.hidePopover(); host.showPopover(); }
    setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); if (!host.children.length && host.hidePopover && host.matches(':popover-open')) host.hidePopover(); }, 300); }, 3200);
  };

  /* ---------- dialogs ---------- */
  SB.modal = o => {
    const d = document.createElement('dialog');
    d.className = 'modal ' + (o.cls || '');
    d.setAttribute('aria-label', o.title);
    d.innerHTML = '<div class="modal-in"><header class="modal-top"><h2>' + SB.esc(o.title) + '</h2><button class="btn-ic" data-close aria-label="Close">' + SB.icon('x') + '</button></header><div class="modal-body">' + o.body + '</div>' + (o.foot ? '<footer class="modal-foot">' + o.foot + '</footer>' : '') + '</div>';
    document.body.append(d);
    let done = false;
    d.shut = () => {
      if (done) return; done = true;
      d.classList.add('closing');
      setTimeout(() => { d.close(); d.remove(); if (o.onClose) o.onClose(); }, SB.calm.matches ? 0 : 180);
    };
    d.addEventListener('cancel', e => { e.preventDefault(); d.shut(); });
    let downOutside = false;
    d.addEventListener('pointerdown', e => { downOutside = e.target === d; });
    d.addEventListener('click', e => { if ((e.target === d && downOutside) || e.target.closest('[data-close]')) d.shut(); });
    if (o.mount) o.mount(d);
    d.showModal();
    const f = d.querySelector('[autofocus]'); if (f) f.focus();
    return d;
  };
  SB.confirm = o => new Promise(res => {
    let yes = false;
    const word = o.type ? '<label class="field">Type ' + o.type + ' to confirm<input data-word autocomplete="off" autofocus></label>' : '';
    const d = SB.modal({
      title: o.title, cls: 'small', body: '<p class="lede">' + SB.esc(o.text) + '</p>' + word,
      foot: '<button class="btn" data-close>Cancel</button><button class="btn danger" data-yes' + (o.type ? ' disabled' : '') + '>' + SB.esc(o.yes) + '</button>',
      onClose: () => res(yes)
    });
    const b = d.querySelector('[data-yes]'), w = d.querySelector('[data-word]');
    if (w) w.oninput = () => { b.disabled = w.value !== o.type; };
    b.onclick = () => { yes = true; d.shut(); };
  });
  SB.closeAll = () => SB.$$('dialog.modal').forEach(d => d.shut && d.shut());

  /* ---------- motion ---------- */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); io.unobserve(e.target);
  }), { rootMargin: '0px 0px -6% 0px' }) : null;
  SB.reveal = root => SB.$$('.rv, .grow', root).forEach(el => { if (io) io.observe(el); else el.classList.add('in'); });
  SB.lines = t => '<span class="ln"><span>' + t + '</span></span>';
  /* dust puff, used when something is finished */
  SB.puff = el => {
    if (SB.calm.matches || !el || !el.animate) return;
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    for (let i = 0; i < 16; i++) {
      const s = document.createElement('i'); s.className = 'speck';
      s.style.left = x + 'px'; s.style.top = y + 'px'; document.body.append(s);
      const a = Math.random() * 6.283, v = 24 + Math.random() * 62;
      s.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * v + 'px,' + (Math.sin(a) * v + 26) + 'px) scale(.2)', opacity: 0 }],
        { duration: 500 + Math.random() * 400, easing: 'cubic-bezier(.1,.7,.3,1)' }).onfinish = () => s.remove();
    }
  };
  SB.save = (blob, name) => {
    const u = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = u; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 1500);
  };
  SB.copy = t => (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject())
    .then(() => SB.toast('Copied to clipboard'), () => SB.toast('Could not copy to the clipboard', 'error'));
  SB.empty = (t, btn) => '<div class="empty"><p>' + t + '</p>' + (btn || '') + '</div>';
  SB.opts = (list, sel) => list.map(o => { const v = Array.isArray(o) ? o : [o, o]; return '<option value="' + SB.esc(v[0]) + '"' + (String(v[0]) === String(sel) ? ' selected' : '') + '>' + SB.esc(v[1]) + '</option>'; }).join('');
})();
