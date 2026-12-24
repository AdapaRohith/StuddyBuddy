/* Routing and click handling. */
(function () {
  'use strict';
  const SB = window.SB, $ = SB.$, main = $('#view'), order = ['today', 'groups', 'library', 'calendar', 'insights', 'profile'];
  let cur = null, arg = '';
  $('#dock').innerHTML = order.map(k => '<a href="#/' + k + '" data-v="' + k + '">' + SB.icon(k) + '<span>' + SB.views[k].title + '</span></a>').join('') + '<i class="dock-bar" aria-hidden="true"></i>';
  const parse = () => { const p = location.hash.replace(/^#\/?/, '').split('/'); return [SB.views[p[0]] ? p[0] : 'today', decodeURIComponent(p[1] || '')]; };
  const render = () => {
    const v = SB.views[cur]; main.innerHTML = v.html(arg); if (v.mount) v.mount(main.firstElementChild); SB.reveal(main);
    SB.title = v.title + ' · StudyBuddy'; if (!SB.timer.state().isRunning) document.title = SB.title;
    $('#mini').hidden = cur === 'today' || !SB.timer.state().isRunning;
  };
  SB.refresh = () => { const y = scrollY, v = SB.views[cur]; if (v.leave) v.leave(); render(); SB.$$('.rv,.grow', main).forEach(e => e.classList.add('in')); scrollTo(0, y); };
  const dock = () => { SB.$$('#dock a').forEach(a => { const on = a.dataset.v === cur; if (on) { a.setAttribute('aria-current', 'page'); const b = $('.dock-bar'); b.style.width = a.offsetWidth + 'px'; b.style.height = a.offsetHeight + 'px'; b.style.transform = 'translate(' + a.offsetLeft + 'px,' + a.offsetTop + 'px)'; } else a.removeAttribute('aria-current'); }); };
  const go = () => {
    const n = parse(), was = cur; if (n[0] === 'today' && !/^#\/today/.test(location.hash)) history.replaceState(null, '', '#/today');
    const m = $('.menu'); if (m) m.remove();
    if (was === n[0]) { arg = n[1]; const y = scrollY; SB.refresh(); if (was === 'groups' && innerWidth < 1000) scrollTo(0, 0); else scrollTo(0, y); return; }
    const swap = () => { if (was && SB.views[was].leave) SB.views[was].leave(); cur = n[0]; arg = n[1]; scrollTo(0, 0); render(); dock(); };
    if (!was) return swap();
    SB.turn(swap, order.indexOf(n[0]) > order.indexOf(was)); main.focus({ preventScroll: true });
  };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el || el.disabled) return; const f = SB.act[el.dataset.act]; if (!f) return;
    e.preventDefault(); const m = el.closest('.menu'); f(el, e); if (m) m.remove();
  });
  addEventListener('hashchange', go); addEventListener('resize', dock);
  /* keep two open tabs in step */
  addEventListener('storage', e => { if (!e.key || !SB.KEYS.concat('studybuddy_profile', 'studybuddy_user').includes(e.key) || e.key === 'currentStudySession' || $('dialog[open]')) return; SB.tasks.reload(); SB.cal.reload(); SB.groups.reload(); SB.profile.reload(); SB.account(); if (cur === 'today') SB.paintToday(); else SB.refresh(); });
  SB.lib.load().then(() => { SB.account(); go(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(dock); });
})();
