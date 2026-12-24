/* Page turn. The screen is copied onto a sheet made of narrow vertical strips.
   Each strip bends a little further than the one before it, so the sheet curls
   like paper while it swings over the spine on the left edge. */
(function () {
  'use strict';
  const SB = window.SB;
  let stop = null;
  SB.turnMs = 950;
  const copy = scroll => {
    const page = document.createElement('div'); page.className = 'turn-page'; page.style.top = -scroll + 'px';
    [SB.$('.top'), SB.$('#view')].forEach(el => {
      const c = el.cloneNode(true); page.append(c);
      const a = SB.$$('input', el), b = SB.$$('input', c); a.forEach((i, n) => { b[n].setAttribute('value', i.value); });
      SB.$$('.rv, .grow', c).forEach(x => x.classList.add('in'));
    });
    return page;
  };
  /* scrolled boxes lose their position when copied */
  const settle = root => { const live = SB.$('#view .dayline-wrap'); if (live) SB.$$('.dayline-wrap', root).forEach(x => { x.scrollLeft = live.scrollLeft; }); };

  /* forward: the old page folds away. back: the new page folds in on top of the old one */
  SB.turn = (swap, forward) => {
    if (stop) stop();
    if (SB.calm.matches) return swap();
    const W = document.documentElement.clientWidth, H = innerHeight, N = W < 700 ? 6 : 12, w = W / N, y = scrollY;
    const host = document.createElement('div'); host.className = 'turn'; host.setAttribute('aria-hidden', 'true'); host.inert = true;
    host.style.width = W + 'px'; host.style.perspective = W * 2.2 + 'px';
    const old = copy(y);
    if (!forward) { const under = document.createElement('div'); under.className = 'turn-under'; under.append(old); host.append(under); }
    const cast = document.createElement('div'); cast.className = 'turn-cast'; host.append(cast);
    document.body.append(host); settle(host);
    swap();
    const src = forward ? old : copy(0), strips = []; let parent = host;
    for (let i = 0; i < N; i++) {
      const s = document.createElement('div'); s.className = 'strip-3d'; s.style.cssText = 'width:' + w + 'px;height:' + H + 'px;left:' + (i ? w : 0) + 'px';
      const f = document.createElement('div'); f.className = 'leaf-front'; const p = i === N - 1 ? src : src.cloneNode(true); p.style.width = W + 'px'; p.style.left = -i * w + 'px';
      const fs = document.createElement('i'), b = document.createElement('div'), bs = document.createElement('i'); b.className = 'leaf-back';
      f.append(p, fs); b.append(bs); s.append(f, b); parent.append(s); parent = s; strips.push([s, fs, bs]);
    }
    settle(host);
    const draw = t => {
      const base = -97 * Math.pow(t, 1.5), bend = -Math.sin(Math.PI * Math.pow(t, .8)) * (76 / N); let a = 0;
      strips.forEach((s, i) => {
        const r = i ? bend : base; a += r; s[0].style.transform = 'rotateY(' + r.toFixed(3) + 'deg)';
        const tilt = Math.sin(Math.min(180, -a) * Math.PI / 180);
        s[1].style.opacity = (tilt * .16).toFixed(3); s[2].style.opacity = (.03 + tilt * .1).toFixed(3);
      });
      cast.style.opacity = (Math.sin(Math.PI * t) * .32).toFixed(3);
    };
    SB.turnDraw = draw; draw(forward ? 0 : 1);
    let raf, t0 = null;
    const end = stop = () => { cancelAnimationFrame(raf); host.remove(); if (stop === end) stop = null; };
    const step = now => {
      if (t0 === null) t0 = now;
      const k = Math.min(1, (now - t0) / SB.turnMs), e = (1 - Math.cos(Math.PI * k)) / 2;
      draw(forward ? e : 1 - e);
      if (k < 1) raf = requestAnimationFrame(step); else end();
    };
    raf = requestAnimationFrame(step);
  };
})();
