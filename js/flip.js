/* Flip clock. Each digit is a card split across the middle. When it changes,
   the top half falls forward like a page and lands as the new bottom half. */
(function () {
  'use strict';
  const SB = window.SB, MS = 620;
  const half = (c, d) => '<span class="half ' + c + '"><b>' + d + '</b></span>';
  class Digit {
    constructor(el) { this.el = el; this.v = '0'; this.rest('0'); }
    rest(d) { this.v = d; this.el.innerHTML = half('up', d) + half('low', d); }
    set(d, still) {
      if (d === this.v) return;
      if (this.run) { this.run.cancel(); this.run = null; }
      if (still || SB.calm.matches || !this.el.animate) return this.rest(d);
      const old = this.v; this.v = d;
      /* behind: new top, old bottom. In front: a leaf with old top / new bottom */
      this.el.innerHTML = half('up', d) + half('low', old) + '<span class="leaf">' + half('up front', old) + half('low rear', d) + '</span><i class="cast"></i>';
      const leaf = this.el.querySelector('.leaf'), cast = this.el.querySelector('.cast');
      const run = this.run = leaf.animate([
        { transform: 'rotateX(0deg)', easing: 'cubic-bezier(.45,0,.9,.55)' },
        { transform: 'rotateX(-180deg)', offset: .72, easing: 'ease-out' },
        { transform: 'rotateX(-168deg)', offset: .85, easing: 'ease-in' },
        { transform: 'rotateX(-180deg)' }
      ], { duration: MS, fill: 'forwards' });
      cast.animate([{ opacity: 0 }, { opacity: .55, offset: .4 }, { opacity: 0, offset: .74 }, { opacity: 0 }], { duration: MS });
      run.onfinish = () => { if (this.run === run) { this.run = null; this.rest(d); } };
    }
  }
  SB.Flip = class {
    constructor(host) {
      const pair = n => '<div class="pair"><div class="cards"><span class="digit"></span><span class="digit"></span></div><small>' + n + '</small></div>', dots = '<div class="dots"><i></i><i></i></div>';
      host.innerHTML = '<div class="flip-in">' + pair('Hours') + dots + pair('Minutes') + dots + pair('Seconds') + '</div>';
      this.d = SB.$$('.digit', host).map(e => new Digit(e)); this.first = true;
    }
    set(text) {
      const t = text.replace(/:/g, '');
      this.d.forEach((d, i) => d.set(t[i], this.first)); this.first = false;
    }
    end() { this.d.forEach(d => { if (d.run) d.run.cancel(); }); }
  };
})();
