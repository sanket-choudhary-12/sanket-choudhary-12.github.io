// The cursor is a neuron. It reaches out to what you might click next and estimates a probability for each,
// with a softmax over distance and direction. Every click is a training example: the weights update on the spot.
export function neuralCursor() {
  if (!matchMedia('(hover:hover) and (pointer:fine)').matches || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const cv = document.createElement('canvas'), c = cv.getContext('2d'), root = document.documentElement; cv.id = 'cur'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv);
  let W, H, D, x = -99, y = -99, vx = 0, vy = 0, lx, ly, seen = false, n = 0, near = [], pulse = 0, hit = null, w = [1.5, 1.1], over = 0, text = false, moved = 0;
  const size = () => { D = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D; }; size(); addEventListener('resize', size);
  const name = e => (e.dataset.short || e.textContent.trim() || e.getAttribute('aria-label') || '').slice(0, 24);
  const scan = () => { near = [...document.querySelectorAll('a,button,input,summary')].map(e => { const r = e.getBoundingClientRect(); return { e, r }; }).filter(({ e, r }) => r.width > 4 && r.bottom > 0 && r.top < H && getComputedStyle(e).pointerEvents !== 'none' && !e.closest('[hidden],[inert]')); };
  const think = () => {
    const sp = Math.hypot(vx, vy), list = near.map(o => { const r = o.r, px = Math.max(r.left, Math.min(x, r.right)), py = Math.max(r.top, Math.min(y, r.bottom)), d = Math.hypot(px - x, py - y), cx = r.left + r.width / 2 - x, cy = r.top + r.height / 2 - y, al = sp > .4 ? (cx * vx + cy * vy) / (Math.hypot(cx, cy) * sp + 1e-6) * Math.min(1, sp / 5) : 0; return { ...o, px, py, d, f: [-d / 75, al] }; }).filter(o => o.d < 420).sort((a, b) => a.d - b.d).slice(0, 7);
    const z = list.map(o => o.f[0] * w[0] + o.f[1] * w[1]), m = Math.max(...z, -4), e = z.map(v => Math.exp(v - m)), s = e.reduce((a, b) => a + b, Math.exp(-3.2 - m)); list.forEach((o, i) => o.p = e[i] / s); return list;
  };
  addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; if (!seen) { seen = true; lx = e.clientX; ly = e.clientY; root.classList.add('neuro'); } x = e.clientX; y = e.clientY; moved = performance.now(); const t = e.target; text = !!t.closest?.('textarea'); over = +!!t.closest?.('a,button,input'); }, { passive: true });
  document.addEventListener('pointerleave', () => { seen = false; root.classList.remove('neuro'); });
  addEventListener('pointerdown', e => {
    pulse = 1; const t = e.target.closest?.('a,button,input'); if (!t) return; const list = think(), i = list.findIndex(o => o.e === t); if (i < 0) return; hit = list[i];
    for (let k = 0; k < 2; k++) { const avg = list.reduce((s, o) => s + o.p * o.f[k], 0); w[k] = Math.max(.2, Math.min(5, w[k] + .35 * (list[i].f[k] - avg))); } // one step of gradient ascent
  });
  addEventListener('scroll', () => { n = 0; }, { passive: true });
  let grow = 0;
  (function draw() {
    requestAnimationFrame(draw); c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, W, H); if (!seen || text || document.hidden) return;
    vx += ((x - lx) - vx) * .25; vy += ((y - ly) - vy) * .25; lx = x; ly = y; if (n++ % 12 === 0) scan();
    const ink = getComputedStyle(root).getPropertyValue('--hud') || '#0a1e3a', hot = getComputedStyle(root).getPropertyValue('--spark') || '#ff4a1c', list = think(), top = list.reduce((a, b) => !a || b.p > a.p ? b : a, null), t = performance.now() / 1000;
    c.lineCap = 'round'; grow += (over - grow) * .2; pulse *= .92;
    for (const o of list) { // dendrites: thicker means more likely
      if (o.p < .03 || o.d < 3) continue; const mx = (x + o.px) / 2 + (o.py - y) * .18 * Math.sin(t + o.r.left), my = (y + o.py) / 2 - (o.px - x) * .18 * Math.sin(t + o.r.left);
      c.globalAlpha = Math.min(.9, .12 + o.p); c.strokeStyle = ink; c.lineWidth = .6 + o.p * 2.2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, o.px, o.py); c.stroke();
      const u = (t * .9 + o.r.top * .01) % 1, q = 1 - u; c.globalAlpha = o.p; c.fillStyle = hot; c.beginPath(); c.arc(q * q * x + 2 * q * u * mx + u * u * o.px, q * q * y + 2 * q * u * my + u * u * o.py, 1.4 + o.p * 1.8, 0, 7); c.fill();
      c.globalAlpha = Math.min(1, .25 + o.p); c.fillStyle = ink; c.beginPath(); c.arc(o.px, o.py, 1.6 + o.p * 1.6, 0, 7); c.fill();
    }
    c.globalAlpha = 1; c.fillStyle = ink; c.strokeStyle = hot; c.lineWidth = 2.2; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832, r = 5.5 + grow * 9 + pulse * 5 + Math.sin(a * 5 + t * 2) * (1 + pulse * 2); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } over ? c.stroke() : c.fill();
    c.fillStyle = hot; c.beginPath(); c.arc(x, y, over ? 2.6 : 1.9, 0, 7); c.fill();
    if (top && top.p > .34 && top.d > 14 && performance.now() - moved < 1800) { c.font = '600 13px Instrument, sans-serif'; const s = `${name(top.e)} ${Math.round(top.p * 100)}%`, tw = c.measureText(s).width, tx = Math.min(x + 16, W - tw - 10); c.fillStyle = ink; c.globalAlpha = .9; c.fillText(s, tx, Math.min(y + 26, H - 8)); }
  })();
}
