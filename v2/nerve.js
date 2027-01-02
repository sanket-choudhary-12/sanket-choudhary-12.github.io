// Inside my mind. The portrait is read the way a network reads it, as a grid of brightness values. The camera flies
// between those numbers into a nervous system built from streaming digits. Everything is a function of one number, `pos`:
// 0 is the photo, 1 to 3 are neurons. Leaving simply runs the same flight backwards.
const TRAITS = [
  { lines: ['LEARNS', 'FAST'], name: 'Learns fast', proof: 'Day 0 was a fake news classifier. Day 63 was a fine-tuned BERT. Day 929 was a bank agent with eleven tools.' },
  { lines: ['HARD-', 'WORKING'], name: 'Hard-working', proof: '45 public projects in 937 days. That is a new one about every three weeks.' },
  { lines: ['HONEST', 'ABOUT', 'MISTAKES'], name: 'Honest about mistakes', proof: 'My agent made a choice for a customer, and my own test missed it. I wrote that down in public, then made the test stricter.' },
];
const F = 1.732, LIFE = TRAITS.length, WORD_Z = 3.2, TARGET = [.497, .122], CELLS = 180, ROW = 32;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), len = a => Math.hypot(...a), unit = a => { const l = len(a) || 1; return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/* the numbers that make the world */
const VS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
in vec4 a_a, a_b;                     // nerve: row, along, angle, radius | seed, distance at start, distance at end, kind
uniform sampler2D u_rows;             // a polyline per row: xyz and tube radius
uniform vec3 u_cam, u_X, u_Y, u_Z, u_word[3]; uniform vec3 u_st[3];
uniform vec2 u_res, u_ptr; uniform float u_calm, u_phone, u_time, u_pos, u_rush, u_on, u_cell[3];
out vec4 v_c; flat out float v_g;
float h(float n){ return fract(sin(n*91.345)*47453.5453); }
void main(){
  float seed=a_b.x, kind=a_b.w, hot=0., al=1., size; vec3 p;
  float flick=floor(u_time*(.7+seed*2.)+seed*60.); v_g=floor(h(seed*17.+flick)*10.);
  if(kind<.5||kind>3.5){                                           // nerve tissue, streaming towards the cell
    float flow=kind>3.5?-.035:.05, u=fract(a_a.y+u_time*flow*(.6+seed*.8)); float f=u*${ROW - 1}.; int i=int(f); ivec2 at=ivec2(i,int(a_a.x));
    vec4 A=texelFetch(u_rows,at,0), B=texelFetch(u_rows,at+ivec2(1,0),0), c=mix(A,B,f-float(i));
    vec3 d=normalize(B.xyz-A.xyz), n=normalize(cross(d,abs(d.y)<.9?vec3(0,1,0):vec3(1,0,0))), m=cross(d,n);
    float ang=a_a.z+(kind>3.5?u_time*.08+u*3.:0.); p=c.xyz+(n*cos(ang)+m*sin(ang))*c.w*a_a.w;
    float s=mix(a_b.y,a_b.z,u), w=fract(s*.32+u_time*.34); hot=exp(-pow((w-.5)*11.,2.))*(.55+.45*seed);
    size=(kind>3.5?.034:.026+.09*c.w)*(1.+hot*.55); al=.85+hot*.6; al*=smoothstep(0.,.05,u)*smoothstep(1.,.95,u);
  } else if(kind<1.5){                                             // the cell body
    float t=u_time*.25, c=cos(t), s=sin(t); vec3 q=vec3(a_a.x,a_a.y,a_a.z); q.xz=mat2(c,s,-s,c)*q.xz; float beat=.5+.5*sin(u_time*2.1);
    p=u_st[int(a_a.w)]+q*(1.+.07*beat); hot=.5+.5*sin(length(q.xy-vec2(.1,.12))*17.-u_time*3.+seed*1.5); size=.034; al=.95;
  } else if(kind<2.5){                                             // far numbers, for depth and speed
    p=a_a.xyz; size=.045; al=.26; hot=step(.985,h(seed+floor(u_time*.6)))*1.;
  } else {                                                         // a matrix. Cells under the letters light up and spell a trait
    int k=int(a_a.w); float near=1.-abs(u_pos-float(k+1)), f=smoothstep(.72+.2*seed,.80+.2*seed,near), m=a_a.z;
    vec3 o=u_word[k]+vec3(a_a.x*u_cell[k]*.66,a_a.y*u_cell[k],0.); float a=seed*40.;
    p=o+(1.-f)*vec3(cos(a)*1.9,sin(a*1.7)*1.5,(h(seed)-.35)*3.2);
    hot=step(.965,h(seed*3.+floor(u_time*1.4+seed*9.)))*m; size=u_cell[k]*1.04; al=f*mix(.085,1.,m); v_g=m>.5?floor(h(seed*17.+floor(u_time*(.15+seed*.5)))*10.):v_g;
  }
  vec3 q=p-u_cam; vec3 v=vec3(dot(q,u_X),dot(q,u_Y),dot(q,u_Z)); float asp=u_res.x/u_res.y;
  if(v.z<.06||al<.004){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.; v_c=vec4(0.); return; }
  vec2 s=vec2(v.x*${F}/asp,v.y*${F})/v.z; vec2 e=(s-u_ptr)*vec2(asp,1.); float touch_=exp(-dot(e,e)*34.);
  s+=normalize(e+1e-4)*touch_*.035/vec2(asp,1.); hot=max(hot,touch_*(kind>2.5&&kind<3.5?a_a.z:1.));
  gl_Position=vec4(s,0.,1.); float px=size*${F}*.5*u_res.y/v.z*(1.+u_rush*.4); gl_PointSize=clamp(px,1.,420.);
  if(!(kind>2.5&&kind<3.5)){ al*=exp(-v.z*.055); float clear=u_phone>.5?smoothstep(-.02,.34,s.y):max(smoothstep(-.10,.16,s.x),.12); al*=mix(1.,clear,u_calm); } al*=smoothstep(.06,.5,v.z)*min(1.,px*.5);
  bool word=kind>2.5&&kind<3.5; vec3 cool=word?vec3(1.):mix(vec3(.30,.43,1.),vec3(.78,.85,1.),seed*seed);
  v_c=vec4(mix(cool,vec3(1.,.36,.14),clamp(hot,0.,1.)),al*u_on);
}`;
const FS = `#version 300 es
precision mediump float; in vec4 v_c; flat in float v_g; uniform sampler2D u_font; out vec4 o;
void main(){ vec2 p=gl_PointCoord; float a=texture(u_font,vec2((v_g+clamp((p.x-.5)*.98+.5,.02,.98))/10.,p.y)).r*v_c.a; if(a<.01) discard; o=vec4(v_c.rgb*a,a*.55); }`;

/* the photo, which turns into its own pixel values as it gets close */
const PV = `#version 300 es
in vec2 a_q; uniform vec4 u_rect; out vec2 v_uv; void main(){ v_uv=a_q; gl_Position=vec4(u_rect.xy+vec2(a_q.x,-a_q.y)*u_rect.zw,0.,1.); }`;
const PF = `#version 300 es
precision highp float; in vec2 v_uv; uniform sampler2D u_photo, u_font; uniform float u_px, u_side, u_round; out vec4 o;
void main(){
  const float G=${CELLS}.; vec2 g=v_uv*G, id=floor(g), c=fract(g); vec4 smoothc=texture(u_photo,v_uv), cell=textureLod(u_photo,(id+.5)/G,2.5);
  float lum=dot(cell.rgb,vec3(.3,.59,.11)), v=floor(min(.99,lum)*100.), k=smoothstep(4.5,13.,u_px);
  vec2 d=vec2(c.x*2.,(c.y-.5)*1.35+.5); float n=c.x<.5?floor(v/10.):mod(v,10.); float ink=0.;
  if(d.y>0.&&d.y<1.) ink=textureGrad(u_font,vec2((n+clamp((fract(d.x)-.5)*.92+.5,.02,.98))/10.,d.y),vec2(.2*G/u_side/10.*2.,0.)*.5,vec2(0.,G/u_side)).r;
  vec3 bright=mix(cell.rgb*1.5+.22,cell.rgb*.35,smoothstep(.45,.62,lum)); float back=1.-smoothstep(26.,95.,u_px);
  vec3 tile=mix(cell.rgb,cell.rgb*.9,k); vec3 far=mix(smoothc.rgb,tile,k*.9); vec3 col=mix(far,bright,ink*k); float a=max(back,ink*k);
  a*=1.-smoothstep(900.,2600.,u_px);                                // the last numbers slip past the camera
  vec2 e=abs(v_uv-.5)*u_side-(.5*u_side-u_round); float r=length(max(e,0.))-u_round; a*=1.-smoothstep(-.7,.7,r);
  o=vec4(mix(col,bright,1.-back)*a,a);
}`;

export function createNerve({ still, poster, vein, onOpen, onClose }) {
  const $ = s => document.querySelector(s), root = $('#nerve'), cv = $('#nc'), html = document.documentElement;
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
  let W = 1, H = 1, D = 1, mobile, N = 0, count = 0, path, cams = [], marks = [0], alive = false, pos = 0, from = 0, to = 0, t0 = 0, span = 1, time = 0, last = 0, leaving = false, slow = 0, back = null;
  let P, Q, rows, font, photo, vaoW, vaoQ, buf; const L = new Map(), U = (p, n) => { const k = (p === P ? 'w' : 'q') + n; if (!L.has(k)) L.set(k, gl.getUniformLocation(p, n)); return L.get(k); };
  const ptr = { x: 9, y: 9, tx: 0, ty: 0, sx: 0, sy: 0 };
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  const program = (v, f, attrs) => {
    const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    attrs.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p;
  };
  const canvasTex = (unit, c) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  function init() {
    P = program(VS, FS, ['a_a', 'a_b']); Q = program(PV, PF, ['a_q']);
    let c = document.createElement('canvas'), x; c.width = 1280; c.height = 128; x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 128); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 124px ui-monospace,Menlo,Consolas,monospace'; for (let i = 0; i < 10; i++) x.fillText(i, i * 128 + 64, 70); font = canvasTex(0, c);
    c = document.createElement('canvas'); c.width = c.height = 1000; x = c.getContext('2d'); x.fillStyle = '#ff4a1c'; x.fillRect(0, 0, 1000, 1000); x.drawImage(poster, 0, 0, 1000, 1000); x.lineCap = 'round';
    for (const p of vein.querySelectorAll('.base path,.lead path')) { const lead = p.parentNode.classList.contains('lead'); x.strokeStyle = lead ? '#0a1e3a' : '#ffe3d8'; x.shadowColor = '#ff4a1c'; x.shadowBlur = lead ? 0 : 9; x.lineWidth = +p.getAttribute('stroke-width'); x.stroke(new Path2D(p.getAttribute('d'))); } photo = canvasTex(1, c);
    rows = gl.createTexture(); buf = gl.createBuffer(); vaoW = gl.createVertexArray(); gl.bindVertexArray(vaoW); gl.bindBuffer(gl.ARRAY_BUFFER, buf); [0, 1].forEach(i => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); });
    vaoQ = gl.createVertexArray(); gl.bindVertexArray(vaoQ); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  const CELL = [[0, 0, -9], [5.5, 2, -29], [-3.5, -2.2, -50]], word = [], unitCell = [];
  /* the camera's route: to a neuron, through its cell body, along its axon, and out at the next one */
  function build() {
    seed = 7; const asp = W / H, px = z => z / F * 2 / H;
    cams = CELL.map(c => mobile ? [c[0], c[1] - 5.6 / F * .50, c[2] + 5.6] : [c[0] - Math.min(.46 * asp, .95) * 4.6 / F, c[1] - .12, c[2] + 4.6]);
    const pts = [[cams[0][0] + 2.4, cams[0][1] + 1.5, cams[0][2] + 24], [cams[0][0] + 1.6, cams[0][1] + .9, cams[0][2] + 15], [cams[0][0] + .1, cams[0][1] + .1, cams[0][2] + 5]], keys = [0];
    CELL.forEach((c, i) => { keys.push(pts.length); pts.push(cams[i]); const n = cams[i + 1]; if (n) pts.push(c, [lerp(c[0], n[0], .18) + .5, lerp(c[1], n[1], .1) - .6, c[2] - 4], [lerp(c[0], n[0], .75), lerp(c[1], n[1], .8) + .5, n[2] + 7], [n[0], n[1], n[2] + 2.6]); });
    const fine = [], K = 40; marks = [0];
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < K; k++) { const t = k / K; fine.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } } fine.push(pts.at(-1));
    const acc = [0]; for (let i = 1; i < fine.length; i++) acc.push(acc[i - 1] + len(sub(fine[i], fine[i - 1]))); marks = keys.map(k => acc[Math.min(k * K, acc.length - 1)]);
    path = s => { s = clamp(s, 0, acc.at(-1)); let lo = 0, hi = acc.length - 2; while (lo < hi) { const m = lo + hi + 1 >> 1; acc[m] <= s ? lo = m : hi = m - 1; } return add(fine[lo], sub(fine[lo + 1], fine[lo]), (s - acc[lo]) / (acc[lo + 1] - acc[lo] || 1)); };

    const R = [], info = [], row = (pl, rad, d0, d1, kind) => { const n = pl.length - 1; for (let i = 0; i < ROW; i++) { const f = i / (ROW - 1) * n, k = Math.min(n - 1, f | 0); R.push(...[0, 1, 2].map(j => lerp(pl[k][j], pl[k + 1][j], f - k)), rad(i / (ROW - 1))); } let l = 0; for (let i = 1; i <= n; i++) l += len(sub(pl[i], pl[i - 1])); info.push({ d0, d1, kind, w: l * (kind ? 3.6 : d1 === 9 ? .5 : .7 + rad(.5) * 22) }); };
    const tube = (a, b, open) => { const pl = []; for (let i = 0; i < 64; i++) pl.push(path(lerp(a, b, i / 63))); row(pl, t => .42 + .10 * Math.sin(t * 26) ** 2 + open * .9 * t ** 9, 0, (b - a) * .3, 4); };
    tube(marks[0] + 1, marks[1] - 2.2, 1); for (let i = 1; i < LIFE; i++) { const thru = len(sub(CELL[i - 1], cams[i - 1])); tube(marks[i] + thru + .25, marks[i + 1] - 1.8, 1); }
    const branch = (p, d, l, r, s, depth) => { const pl = [p]; let a = p; for (let i = 0; i < 7; i++) { d = unit(d.map(v => v + (rnd() - .5) * .62)); a = add(a, d, l / 7); pl.push(a); } row(pl, t => r * (1 - .5 * t), s, s + l, 0); if (depth < 3) { const n = rnd() > .6 ? 3 : 2; for (let j = 0; j < n; j++) branch(a, unit(d.map(v => v + (rnd() - .5) * 1.5)), l * (.58 + rnd() * .3), r * .54, s + l, depth + 1); } };
    for (const c of CELL) for (let i = 0; i < 13; i++) { const z = 1 - 2 * (i + .5) / 13, q = i * 2.4, k = Math.sqrt(1 - z * z); let d = [Math.cos(q) * k, z, Math.sin(q) * k]; if (d[2] > .55) d = unit([d[0], d[1], .2]); branch(add(c, d, .27), d, .66 + rnd() * .42, .105, 0, 0); } // dendrites
    for (let i = 0; i < 46; i++) { const s = rnd() * marks.at(-1), c = path(s), q = rnd() * 6.28, r = 3.2 + rnd() * 5; let a = [c[0] + Math.cos(q) * r, c[1] + Math.sin(q) * r, c[2] - 4], d = unit([rnd() - .5, rnd() - .5, -(.4 + rnd())]); const pl = [a]; for (let k = 0; k < 14; k++) { d = unit(d.map(v => v + (rnd() - .5) * .7)); a = add(a, d, .75); pl.push(a); } row(pl, () => .05 + rnd() * .02, rnd() * 5, 9, 0); } // other nerves
    const nr = info.length; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, rows); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, ROW, nr, 0, gl.RGBA, gl.FLOAT, new Float32Array(R)); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);

    /* the words, sampled onto a grid of cells */
    const grid = [], svh = innerHeight, pad = clamp(.045 * W, 20, 76), wide = mobile ? W - pad * 2 : Math.min(.47 * W, 720), top = mobile ? svh * .36 : Math.max(84, svh * .14), foot = svh * .58, cell = mobile ? 7.2 : 10;
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), face = s => `850 ${s}px Anybody,sans-serif`;
    TRAITS.forEach(({ lines }, k) => {
      x.font = face(100); const mw = Math.max(...lines.map(l => [...l].reduce((a, ch) => a + x.measureText(ch).width + 6, 0))) / 100, fs = Math.min(wide / mw, (foot - top) / lines.length / .84, mobile ? 120 : 190), lh = fs * .84, w = mw * fs, h = lh * lines.length, cols = Math.ceil(w / (cell * .66)), nrow = Math.ceil(h / cell);
      c.width = cols * 4; c.height = nrow * 4; x.fillStyle = '#fff'; x.font = face(fs); x.setTransform(4 / (cell * .66), 0, 0, 4 / cell, 0, 0); x.textBaseline = 'alphabetic'; lines.forEach((l, i) => { let at = 0; for (const ch of l) { x.fillText(ch, at, lh * (i + 1) - lh * .07); at += x.measureText(ch).width + fs * .06; } }); const im = x.getImageData(0, 0, c.width, c.height).data;
      for (let r = 0; r < nrow; r++) for (let q = 0; q < cols; q++) { let m = 0; for (let j = 0; j < 16; j++) m += im[(((r * 4 + (j >> 2)) * c.width) + q * 4 + (j & 3)) * 4 + 3]; grid.push(q + .5, -(r + .5), step(.25, .7, m / 4080), k, rnd(), 0, 0, 3); }
      unitCell[k] = cell * px(WORD_Z); word[k] = [cams[k][0] + (pad - W / 2) * px(WORD_Z), cams[k][1] + (H / 2 - (foot - h)) * px(WORD_Z), cams[k][2] - WORD_Z];
    });
    const sum = info.reduce((a, r) => a + r.w, 0), body = mobile ? 34000 : 92000, out = [];
    info.forEach((r, i) => { const n = Math.max(20, Math.round(r.w / sum * body)); for (let k = 0; k < n; k++) out.push(i, rnd(), rnd() * 6.2832, r.kind ? .94 + rnd() * .12 : Math.sqrt(rnd()), rnd(), r.d0, r.d1, r.kind); });
    for (let k = 0; k < LIFE; k++) for (let i = 0, n = mobile ? 1100 : 2600; i < n; i++) { const y = 1 - 2 * (i + .5) / n, q = i * 2.39996, s = Math.sqrt(1 - y * y), ca = Math.cos(q) * s, sa = Math.sin(q) * s, r = .34 * (1 + .10 * Math.sin(ca * 4 + y * 3) + .08 * Math.sin(sa * 5 - y * 4)) * (i % 4 ? 1 : .55 + .4 * rnd()); out.push(Math.cos(q) * s * r, y * r, Math.sin(q) * s * r, k, rnd(), 0, 0, 1); }
    for (let i = 0, n = mobile ? 2500 : 6500; i < n; i++) { const s = rnd() * marks.at(-1), p = path(s), q = rnd() * 6.28, r = 1.3 + rnd() ** 1.5 * 9; out.push(p[0] + Math.cos(q) * r, p[1] + Math.sin(q) * r, p[2] - rnd() * 6, 0, rnd(), 0, 0, 2); }
    const m = out.length / 8; for (let i = m - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; for (let k = 0; k < 8; k++) { const t = out[i * 8 + k]; out[i * 8 + k] = out[j * 8 + k]; out[j * 8 + k] = t; } } // shuffled, so a slow device can simply draw fewer
    const all = new Float32Array(grid.length + out.length); all.set(grid); all.set(out, grid.length); N = count = all.length / 8; build.words = grid.length / 8; gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, all, gl.STATIC_DRAW);
  }
  function resize() { const w = cv.clientWidth, h = cv.clientHeight; if (!w || (w === W && h === H && N)) return; W = w; H = h; mobile = W < 821; D = Math.min(devicePixelRatio || 1, mobile ? 2 : 1.6); cv.width = W * D; cv.height = H * D; gl.viewport(0, 0, cv.width, cv.height); build(); }

  const shown = () => { const k = Math.round(to) - 1; if (k < 0) return; const t = TRAITS[k]; $('#tname').textContent = t.name; $('#tproof').textContent = t.proof; $('#tn').textContent = `${k + 1} of ${LIFE}`; $('#tprev').hidden = k === 0; $('#tnext').textContent = k === LIFE - 1 ? 'Back to the photo' : 'Next nerve'; };
  const fly = (k, secs) => { from = pos; to = k; t0 = performance.now(); span = still || !gl ? 1 : secs * 1000; root.classList.remove('at'); if (still || !gl) arrive(); else if (!fly.raf) { last = t0; fly.raf = requestAnimationFrame(frame); } };
  function arrive() {
    pos = to; if (pos === 0) return close(); shown(); root.classList.add('at');
    if (still && gl) { time = 2; draw(); }
  }
  const go = k => { if (!alive || leaving) return; if (k < 1) return; if (k > LIFE) return leave(); if (to === k) return; fly(k, 3.3 * Math.max(.75, Math.min(1.5, Math.abs(k - pos)))); };
  function enter() {
    if (alive) return; alive = true; leaving = false; back = document.activeElement; root.hidden = false; html.classList.add('inside'); onOpen(); for (const e of document.querySelectorAll('header.top,main')) e.inert = true;
    if (gl) resize(); else root.classList.add('plain'); pos = 0; root.classList.add('in'); root.focus({ preventScroll: true }); cv.style.opacity = 0; poster.parentNode.classList.add('going'); setTimeout(() => { if (gl && !still) draw(); cv.style.opacity = 1; if (!leaving) fly(1, 5.2); }, still ? 0 : 240);
  }
  function leave() { if (!alive || leaving) return; leaving = true; fly(0, 2.2 + pos * .75); root.classList.remove('in'); }
  function close() { alive = leaving = false; root.hidden = true; root.classList.remove('in', 'at'); html.classList.remove('inside'); for (const e of document.querySelectorAll('header.top,main')) e.inert = false; onClose(); poster.parentNode.classList.remove('going'); $('#enter').focus({ preventScroll: true }); }

  function frame(now) {
    fly.raf = 0; if (!alive) return; fly.raf = requestAnimationFrame(frame); if (document.hidden) { last = now; return; }
    const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; time += dt; slow = lerp(slow, raw > .024 ? 1 : 0, .04); if (slow > .8 && count > N * .45) { count = Math.max(build.words, count * .82 | 0); slow = 0; }
    if (pos !== to) { const t = clamp((now - t0) / span); pos = lerp(from, to, t < .5 ? 8 * t ** 4 : 1 - 8 * (1 - t) ** 4); pos = lerp(pos, lerp(from, to, t * t * (3 - 2 * t)), .65); if (t >= 1) { arrive(); if (!alive) return; } }
    draw();
  }
  let was = 0;
  function draw() {
    resize(); const i = Math.min(LIFE - 1, Math.floor(pos)), f = pos - i, near = 1 - step(0, .16, Math.abs(pos - Math.round(pos))) * 1; // near a neuron the camera settles and looks straight ahead
    const inn = pos < 1 ? step(.16, 1, pos) : f, s = lerp(marks[i], marks[Math.min(LIFE, i + 1)], inn), cam = path(s), at = pos > .84 ? near : 0;
    ptr.sx = lerp(ptr.sx, ptr.tx, .06); ptr.sy = lerp(ptr.sy, ptr.ty, .06);
    let dir = unit(sub(path(s + .9), path(s - .3))); dir = unit(add(dir.map(v => v * (1 - at)), [0, 0, -1], at + 1e-3)); dir = unit(add(dir, [ptr.sx * lerp(.09, .018, at), ptr.sy * lerp(.07, .014, at), 0]));
    const X = unit(cross(dir, [Math.sin(s * .12) * .25 * (1 - at), 1, 0])), Y = cross(X, dir), rush = still ? 0 : clamp(Math.abs(s - was) * 2.2); was = s;
    const bgA = pos < 1 ? step(.03, .22, pos) : 1; gl.clearColor(.022 * bgA, .062 * bgA, .145 * bgA, bgA); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(P); gl.bindVertexArray(vaoW); gl.uniform1i(U(P, 'u_font'), 0); gl.uniform1i(U(P, 'u_rows'), 2);
    gl.uniform3fv(U(P, 'u_cam'), cam); gl.uniform3fv(U(P, 'u_X'), X); gl.uniform3fv(U(P, 'u_Y'), Y); gl.uniform3fv(U(P, 'u_Z'), dir); gl.uniform3fv(U(P, 'u_word'), word.flat()); gl.uniform3fv(U(P, 'u_st'), CELL.flat()); gl.uniform1fv(U(P, 'u_cell'), unitCell);
    gl.uniform2f(U(P, 'u_res'), cv.width, cv.height); gl.uniform2f(U(P, 'u_ptr'), ptr.x, ptr.y); gl.uniform1f(U(P, 'u_time'), time); gl.uniform1f(U(P, 'u_calm'), at); gl.uniform1f(U(P, 'u_phone'), +mobile); gl.uniform1f(U(P, 'u_pos'), pos); gl.uniform1f(U(P, 'u_rush'), rush); gl.uniform1f(U(P, 'u_on'), pos < 1 ? step(.2, .42, pos) : 1);
    if (pos > .2) gl.drawArrays(gl.POINTS, 0, count);
    if (pos < .62) { // the photo, zoomed about the nerve
      const r = poster.getBoundingClientRect(), z = pos / .6, k = Math.exp(7.1 * (z * z * .55 + z * .45)), side = r.width * k, tx = r.left + TARGET[0] * r.width, ty = r.top + TARGET[1] * r.height, e = step(0, .75, z), cx = lerp(tx, W / 2, e), cy = lerp(ty, H / 2, e);
      const u = Math.round(TARGET[0] * CELLS) / CELLS, v = Math.round(TARGET[1] * CELLS) / CELLS, gx = lerp(TARGET[0], u, e), gy = lerp(TARGET[1], v, e);
      gl.useProgram(Q); gl.bindVertexArray(vaoQ); gl.uniform1i(U(Q, 'u_font'), 0); gl.uniform1i(U(Q, 'u_photo'), 1); gl.uniform4f(U(Q, 'u_rect'), (cx - gx * side) / W * 2 - 1, 1 - (cy - gy * side) / H * 2, side / W * 2, side / H * 2); gl.uniform1f(U(Q, 'u_px'), side / CELLS); gl.uniform1f(U(Q, 'u_side'), side); gl.uniform1f(U(Q, 'u_round'), 14 * k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  /* controls: buttons, keys, wheel, swipe */
  $('#exit').onclick = leave; $('#tnext').onclick = () => go(Math.round(to) + 1); $('#tprev').onclick = () => go(Math.round(to) - 1);
  addEventListener('keydown', e => {
    if (!alive) return; const k = e.key; if (k === 'Escape') { e.preventDefault(); leave(); } else if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(k)) { e.preventDefault(); if (pos === to) go(to + 1); } else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(k)) { e.preventDefault(); if (pos === to) go(to - 1); } else if (['Home', 'End'].includes(k) || (k === ' ' && e.target.tagName !== 'BUTTON')) e.preventDefault();
    else if (k === 'Tab') { const b = [...root.querySelectorAll('button')].filter(x => !x.hidden && getComputedStyle(x).visibility === 'visible'), i = b.indexOf(document.activeElement); e.preventDefault(); b[(i + (e.shiftKey ? (i < 0 ? 0 : -1) : 1) + b.length) % b.length]?.focus(); }
  });
  let roll = 0, rest = 0, sx = 0, sy = 0;
  root.addEventListener('wheel', e => { e.preventDefault(); const n = performance.now(); if (pos !== to) { roll = 0; rest = n + 350; return; } if (n < rest) { rest = n + 120; return; } roll += e.deltaY; if (Math.abs(roll) > 60) { const d = Math.sign(roll); roll = 0; if (to + d <= LIFE) go(to + d); } }, { passive: false });
  root.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true }); root.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  root.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy, d = Math.abs(dx) > Math.abs(dy) ? dx : dy; if (Math.abs(d) > 50 && pos === to && to + (d < 0 ? 1 : -1) <= LIFE) go(to + (d < 0 ? 1 : -1)); ptr.x = ptr.y = 9; });
  root.addEventListener('pointermove', e => { ptr.x = ptr.tx = e.clientX / W * 2 - 1; ptr.y = ptr.ty = 1 - e.clientY / H * 2; if (e.pointerType === 'touch') ptr.tx = ptr.ty = 0; });
  if (gl) { init(); cv.addEventListener('webglcontextlost', () => { if (alive) { to = pos = 0; close(); } }); }
  return document.fonts.load('850 100px Anybody', 'LEARNS').then(() => ({ enter, leave, go, get pos() { return pos; }, set(p) { pos = from = to = p; draw(); } }));
}
