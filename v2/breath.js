// Hears the difference between breathing in and breathing out.
// In through the nose is a high hiss, out through the mouth is a low rush. Two breaths teach it yours:
// it keeps the average sound of each (a nearest-centroid classifier) and compares every new breath with them.
const EDGES = [200, 400, 700, 1100, 1700, 2600, 3800, 5500, 8000], BANDS = EDGES.length - 1;
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;

export class Breath {
  constructor(analyser, rate) {
    this.an = analyser; analyser.fftSize = 2048; analyser.smoothingTimeConstant = .35;
    this.db = new Float32Array(analyser.frequencyBinCount); this.wave = new Float32Array(1024);
    this.cut = EDGES.map(f => Math.round(f / rate * 2048)); this.rate = rate;
    this.floor = null; this.on = 0; this.off = 9; this.sum = new Float32Array(BANDS); this.n = 0; this.proto = {}; this.stage = 'in'; this.loud = 0; this.kind = 0; this.age = 0; this.count = 0; this.quiet = 0; this.peak = -200;
  }
  voiced() { // a clear pitch means talking or music, not breath
    this.an.getFloatTimeDomainData(this.wave); const x = this.wave, n = 512; let e = 0, best = 0; for (let i = 0; i < n; i++) e += x[i] * x[i];
    for (let l = Math.floor(this.rate / 400); l < 512; l += 2) { let c = 0, q = 0; for (let i = 0; i < n; i += 2) { c += x[i] * x[i + l]; q += x[i + l] * x[i + l]; } best = Math.max(best, c / (Math.sqrt(e / 2 * q) + 1e-9)); }
    return best > .8;
  }
  // returns { kind: 1 in, -1 out, 0 silence, loud: 0..1, age: seconds, event }
  update(dt) {
    this.an.getFloatFrequencyData(this.db); let event = null;
    const f = Array.from({ length: BANDS }, (_, b) => { let s = 0; for (let i = this.cut[b]; i < this.cut[b + 1]; i++) s += 10 ** (Math.max(-130, this.db[i]) / 10); return 10 * Math.log10(s / (this.cut[b + 1] - this.cut[b]) + 1e-13); });
    const level = Math.max(mean(f.slice(0, 4)), mean(f.slice(4, 7)));
    if (this.floor === null || !isFinite(this.floor)) this.floor = Math.max(-104, level);
    this.floor += level < this.floor ? (level - this.floor) * Math.min(1, dt * 6) : Math.min(level - this.floor, dt * (this.on ? 1.2 : 5)); this.floor = Math.max(-104, this.floor);
    const over = level - this.floor, sounding = over > (this.on ? 7 : 11) && level > this.peak - 20 && !this.voiced(); // over: how far above the room noise
    this.peak = sounding ? Math.max(this.peak, level) : this.peak - dt * 60;
    this.loud = Math.max(0, Math.min(1, (over - 8) / 30));
    if (sounding) {
      this.off = 0; this.quiet = 0; if (!this.on) { this.n = 0; this.sum.fill(0); this.kind = 0; } this.on += dt;
      const m = mean(f); f.forEach((v, b) => this.sum[b] += v - m); this.n++;
      if (this.stage === 'go' && this.on > .18) {
        const a = [...this.sum].map(v => v / this.n), near = p => p.reduce((s, v, b) => s + (v - a[b]) ** 2, 0), k = near(this.proto.in) < near(this.proto.out) ? 1 : -1;
        if (!this.kind) { event = k > 0 ? 'inhale' : 'exhale'; this.count++; } if (!this.kind || this.on < .5) this.kind = k;
      }
    } else if (this.on) {
      this.off += dt;
      if (this.off > .14) {
        const a = [...this.sum].map(v => v / this.n), long = this.on > .35; this.on = 0; this.kind = 0;
        if (long && this.stage === 'in') { this.proto.in = a; this.stage = 'out'; event = 'heard-in'; }
        else if (long && this.stage === 'out') {
          const d = Math.sqrt(a.reduce((s, v, b) => s + (v - this.proto.in[b]) ** 2, 0));
          if (d > 6) { this.proto.out = a; this.stage = 'go'; event = 'ready'; } else { this.stage = 'in'; event = 'alike'; }
        }
      }
    } else this.quiet += dt;
    return { kind: this.kind, loud: this.loud, age: this.on, event, quiet: this.quiet };
  }
}
