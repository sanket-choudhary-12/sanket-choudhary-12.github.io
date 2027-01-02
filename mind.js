// A small neural network that learns one picture, in a web worker, in your browser.
// Input: a position (u, v). Output: how bright that point is. Nothing is pre-trained.
// Four grids of learnable features, coarse to fine, feed one hidden layer. Trained with Adam.
const LEVELS = [8, 20, 52, 132], F = 4, H = 24, IN = LEVELS.length * F;
const B1 = .9, B2 = .99, EPS = 1e-8;

export class Mind {
  constructor(tone, mask, size) {
    this.size = size; this.tone = tone; this.px = [];
    for (let i = 0; i < mask.length; i++) if (mask[i] > 100) this.px.push(i);
    this.out = new Uint8Array(size * size);
    this.weights = LEVELS.reduce((a, r) => a + (r + 1) ** 2 * F, 0) + IN * H + H + H + 1;
    this.reset();
  }
  reset() {
    const block = (n, s) => { const w = new Float32Array(n); for (let i = 0; i < n; i++) w[i] = (Math.random() * 2 - 1) * s; return { w, m: new Float32Array(n), v: new Float32Array(n), g: new Float32Array(n) }; };
    this.grid = LEVELS.map((r, k) => block((r + 1) ** 2 * F, k ? .05 : .6));
    this.W = block(IN * H, Math.sqrt(3 / IN)); this.b = block(H, .1); this.V = block(H, Math.sqrt(3 / H)); this.c = block(1, .1);
    this.step = 0; this.loss = .25;
    const n = this.size ** 2; for (let i = 0; i < n; i++) this.out[i] = 255 * Math.random();
  }
  // wipe what the network knows around one point
  hurt(u, v, r) {
    this.grid.forEach((g, k) => { const R = LEVELS[k], q = Math.max(r, .6 / R); for (let y = Math.max(0, Math.ceil((v - q) * R)); y <= Math.min(R, (v + q) * R); y++) for (let x = Math.max(0, Math.ceil((u - q) * R)); x <= Math.min(R, (u + q) * R); x++) { const d = Math.hypot(x / R - u, y / R - v) / q; if (d < 1) for (let f = 0; f < F; f++) { const i = (y * (R + 1) + x) * F + f; g.w[i] += (Math.random() - .5) * 2.4 * (1 - d * d) * (k ? 1 : .35); } } });
  }
  train(batch = 2048) {
    const S = this.size, { grid, W, b, V, c, px } = this, x = new Float32Array(IN), h = new Float32Array(H), at = new Int32Array(LEVELS.length * 4), wt = new Float32Array(LEVELS.length * 4);
    const t = ++this.step, open = k => Math.min(1, Math.max(0, (t - k * 70) / 90)), on = LEVELS.map((_, k) => open(k)), touched = LEVELS.map(() => []); let sum = 0;
    W.g.fill(0); b.g.fill(0); V.g.fill(0); c.g.fill(0);
    for (let n = 0; n < batch; n++) {
      const p = px[Math.random() * px.length | 0], u = (p % S + .5) / S, v = ((p / S | 0) + .5) / S;
      for (let k = 0; k < LEVELS.length; k++) {
        const R = LEVELS[k], gx = u * R, gy = v * R, ix = gx | 0, iy = gy | 0, fx = gx - ix, fy = gy - iy, o = k * 4, w = grid[k].w, s = on[k];
        at[o] = (iy * (R + 1) + ix) * F; at[o + 1] = at[o] + F; at[o + 2] = at[o] + (R + 1) * F; at[o + 3] = at[o + 2] + F;
        wt[o] = (1 - fx) * (1 - fy) * s; wt[o + 1] = fx * (1 - fy) * s; wt[o + 2] = (1 - fx) * fy * s; wt[o + 3] = fx * fy * s;
        for (let f = 0; f < F; f++) x[k * F + f] = w[at[o] + f] * wt[o] + w[at[o + 1] + f] * wt[o + 1] + w[at[o + 2] + f] * wt[o + 2] + w[at[o + 3] + f] * wt[o + 3];
      }
      let y = c.w[0]; for (let j = 0; j < H; j++) { let a = b.w[j]; const r = j * IN; for (let i = 0; i < IN; i++) a += W.w[r + i] * x[i]; h[j] = a > 0 ? a : a * .05; y += V.w[j] * h[j]; }
      const e = y - this.tone[p] / 255, d = 2 * e / batch; sum += e * e; this.out[p] = y < 0 ? 0 : y > 1 ? 255 : y * 255;
      c.g[0] += d; const dx = new Float32Array(IN);
      for (let j = 0; j < H; j++) { V.g[j] += d * h[j]; const q = d * V.w[j] * (h[j] > 0 ? 1 : .05), r = j * IN; b.g[j] += q; for (let i = 0; i < IN; i++) { W.g[r + i] += q * x[i]; dx[i] += q * W.w[r + i]; } }
      for (let k = 0; k < LEVELS.length; k++) if (on[k]) { const g = grid[k].g, T = touched[k]; for (let z = 0; z < 4; z++) { const a = at[k * 4 + z], m = wt[k * 4 + z]; T.push(a); for (let f = 0; f < F; f++) g[a + f] += dx[k * F + f] * m; } }
    }
    const k1 = 1 - B1 ** t, k2 = 1 - B2 ** t, lr = .006;
    const adam = (q, i, r) => { const g = q.g[i]; q.m[i] = B1 * q.m[i] + (1 - B1) * g; q.v[i] = B2 * q.v[i] + (1 - B2) * g * g; q.w[i] -= r * (q.m[i] / k1) / (Math.sqrt(q.v[i] / k2) + EPS); };
    for (const q of [W, b, V, c]) for (let i = 0; i < q.w.length; i++) adam(q, i, lr);
    grid.forEach((q, k) => { for (const a of touched[k]) for (let f = 0; f < F; f++) if (q.g[a + f]) { adam(q, a + f, .022); q.g[a + f] = 0; } });
    this.loss += (sum / batch - this.loss) * (t < 20 ? .5 : .12); return this.loss;
  }
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  let net = null, run = false, calm = 0, sent = 0;
  const loop = () => {
    if (!run) return;
    const t0 = performance.now(); net.train(); const took = performance.now() - t0;
    calm = net.loss < .0006 && net.step > 420 ? calm + 1 : 0;
    if (t0 - sent > 55) { sent = t0; postMessage({ out: net.out.slice(), step: net.step, loss: net.loss, done: calm > 40 }); }
    if (calm > 60) { run = false; postMessage({ out: net.out.slice(), step: net.step, loss: net.loss, done: true }); return; } // learned: rest, and give the processor back
    setTimeout(loop, Math.max(4, 24 - took));
  };
  const go = () => { calm = 0; if (!run) { run = true; loop(); } };
  onmessage = ({ data: d }) => {
    if (d.tone) { net = new Mind(d.tone, d.mask, d.size); postMessage({ weights: net.weights, out: net.out.slice(), step: 0, loss: .25 }); }
    else if (d.hurt) { net.hurt(...d.hurt); go(); }
    else if (d.reset) { net.reset(); go(); }
    else if (d.run) { if (calm <= 60) go(); } else if (d.run === false) run = false;
  };
}
