// Inside my mind. The photo zooms in until it becomes its own pixel values, and the camera slips between them into a
// nervous system made of streaming digits. Words roam along the nerves. Each one is a way further in:
// the web (level 1), one cell (level 2), the inside of that cell (level 3), and from there a jump to any other cell.
const MIND = [
  { word: 'restless', text: 'House prices, car counters, cricket scores, crypto wallets. I rarely leave an idea alone until I have built it.', ask: 'How restless?', num: ['45'], why: 'public projects in 937 days. That is a new one about every three weeks.' },
  { word: 'sceptical', text: 'I do not trust a model with anyone’s money. It may propose. My code decides.', ask: 'How sceptical?', num: ['2 / 15'], why: 'actions my bank agent proposed in its final test run were refused by code.' },
  { word: 'stubborn', text: 'A better prompt did not fix my agent. So I moved the rule into Python, where the model cannot skip it.', ask: 'How stubborn?', num: ['4 / 4'], why: 'runs passed after that. Before it, the agent broke the rule in 2 of 4.' },
  { word: 'impatient', text: 'I built a smarter search, timed it, and switched it off again.', ask: 'How impatient?', num: ['140×'], why: 'slower: 1.4 seconds instead of 10 milliseconds. It also found the right document less often.' },
  { word: 'exact', text: '“Roughly right” is no use on a bank statement. The model reads the question. Code does the arithmetic.', ask: 'How exact?', num: ['99.6%'], why: 'precision at finding subscriptions in 14,316 synthetic payments. A simple rule reached 68.8%.' },
  { word: 'all ears', text: 'I study how machines hear people, and I enjoy it most when they mishear.', ask: 'What did it hear?', num: ['TWO', 'PULL'], why: 'is what Whisper heard when someone said “tuple”. A list of Python words as a hint reduces mistakes like that.' },
  { word: 'unfinished', text: 'A master’s in progress, and a long list of things I cannot do yet. That list is the fun part.', ask: 'How far along?', num: ['DAY', '937'], why: 'and counting. Day 0 was a fake news classifier.' },
];
const F = 1.732, WORD_Z = 3.2, CELLS = 180, ROW = 32, M = MIND.length;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), len = a => Math.hypot(...a), unit = a => { const l = len(a) || 1; return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/* the numbers that make the world */
const VS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
in vec4 a_a, a_b;                     // nerve: row, along, angle, radius | seed, distance at start, distance at end, kind
uniform sampler2D u_rows;             // a polyline per row: xyz and tube radius
uniform vec3 u_cam, u_X, u_Y, u_Z, u_word, u_room, u_st[8];
uniform vec2 u_res, u_ptr; uniform float u_calm, u_phone, u_time, u_form, u_rush, u_on, u_cell, u_lit, u_inner;
out vec4 v_c; flat out float v_g;
float h(float n){ return fract(sin(n*91.345)*47453.5453); }
void main(){
  float seed=a_b.x, kind=mod(a_b.w,10.), nid=floor(a_b.w/10.), hot=0., al=1., size; vec3 p;
  float flick=floor(u_time*(.7+seed*2.)+seed*60.); v_g=floor(h(seed*17.+flick)*10.);
  if(kind<.5||(kind>3.5&&kind<4.5)){                                           // nerve tissue, streaming towards the cell
    float flow=kind>3.5?-.035:.05, u=fract(a_a.y+u_time*flow*(.6+seed*.8)); float f=u*${ROW - 1}.; int i=int(f); ivec2 at=ivec2(i,int(a_a.x));
    vec4 A=texelFetch(u_rows,at,0), B=texelFetch(u_rows,at+ivec2(1,0),0), c=mix(A,B,f-float(i));
    vec3 d=normalize(B.xyz-A.xyz), n=normalize(cross(d,abs(d.y)<.9?vec3(0,1,0):vec3(1,0,0))), m=cross(d,n);
    float ang=a_a.z+(kind>3.5?u_time*.08+u*3.:0.); p=c.xyz+(n*cos(ang)+m*sin(ang))*c.w*a_a.w;
    float s=mix(a_b.y,a_b.z,u), w=fract(s*.32+u_time*.34); hot=exp(-pow((w-.5)*11.,2.))*(.55+.45*seed);
    size=(kind>3.5?.034:.026+.09*c.w)*(1.+hot*.55); al=.85+hot*.6; al*=smoothstep(0.,.05,u)*smoothstep(1.,.95,u); if(nid>.5&&abs(nid-u_lit)<.5){ hot=max(hot,.35+.65*step(.45,fract(s*.8+u_time*1.3))); size*=1.25; al=1.2; }
  } else if(kind<1.5){                                             // the cell body
    float t=u_time*.25, c=cos(t), s=sin(t); vec3 q=vec3(a_a.x,a_a.y,a_a.z); q.xz=mat2(c,s,-s,c)*q.xz; float beat=.5+.5*sin(u_time*2.1);
    p=u_st[int(a_a.w)]+q*(1.+.07*beat)*(a_a.w<.5?1.7:1.); hot=.5+.5*sin(length(q.xy-vec2(.1,.12))*17.-u_time*3.+seed*1.5); size=.034; al=.95;
  } else if(kind<2.5){                                             // far numbers, for depth and speed
    p=a_a.xyz; size=.045; al=.26; hot=step(.985,h(seed+floor(u_time*.6)))*1.;
  } else if(kind>4.5){                                             // the inside of a cell: a slow globe of numbers around you
    float t=u_time*.05+(a_a.w-.5)*.02, c=cos(t), s=sin(t); vec3 q=a_a.xyz; q.xz=mat2(c,s,-s,c)*q.xz; float wave=sin(q.y*7.+q.x*3.-u_time*1.1);
    p=u_room+q*(4.3+.35*wave); size=.062; hot=smoothstep(.86,1.,wave); al=(.34+.3*seed+hot*.5)*u_inner;
  } else {                                                         // a matrix. Cells under the letters light up and spell a word
    float f=smoothstep(.55*seed,.45+.55*seed,u_form), m=a_a.z; float a=seed*40.;
    p=u_word+vec3(a_a.x*u_cell*.66,a_a.y*u_cell,0.)+(1.-f)*vec3(cos(a)*1.7,sin(a*1.7)*1.3,(h(seed)-.6)*2.6);
    hot=step(.965,h(seed*3.+floor(u_time*1.4+seed*9.)))*m; size=u_cell*1.04; al=f*f*mix(.085,1.,m); v_g=m>.5?floor(h(seed*17.+floor(u_time*(.15+seed*.5)))*10.):v_g;
  }
  vec3 q=p-u_cam; vec3 v=vec3(dot(q,u_X),dot(q,u_Y),dot(q,u_Z)); float asp=u_res.x/u_res.y;
  if(v.z<.06||al<.004){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.; v_c=vec4(0.); return; }
  vec2 s=vec2(v.x*${F}/asp,v.y*${F})/v.z; vec2 e=(s-u_ptr)*vec2(asp,1.); float touch_=exp(-dot(e,e)*34.);
  s+=normalize(e+1e-4)*touch_*.035/vec2(asp,1.); hot=max(hot,touch_*(kind>2.5&&kind<3.5?a_a.z:1.));
  gl_Position=vec4(s,0.,1.); float px=size*${F}*.5*u_res.y/v.z*(1.+u_rush*.4); gl_PointSize=clamp(px,1.,420.);
  if(!(kind>2.5&&kind<3.5)){ al*=exp(-v.z*.026); float clear=u_phone>.5?smoothstep(-.02,.34,s.y):max(smoothstep(-.10,.16,s.x),.12); al*=mix(1.,clear,u_calm); } al*=smoothstep(.06,.5,v.z)*min(1.,px*.5);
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

export function createNerve({ still, poster, target, onOpen, onClose, onTalk }) {
  const $ = s => document.querySelector(s), root = $('#nerve'), cv = $('#nc'), html = document.documentElement;
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
  let W = 1, H = 1, D = 1, mobile, N = 0, count = 0, alive = false, pos = 0, time = 0, last = 0, slow = 0, rush = 0, T = [.5, .2];
  let cams = {}, ranges = [], polys = {}, here = '0', goal = '0', trip = null, eye = [0, 0, 40], look = [0, 0, -1], lit = -1, calm = 0, inner = 0, show = null; const forms = {};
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
    photo = canvasTex(1, c);
    rows = gl.createTexture(); buf = gl.createBuffer(); vaoW = gl.createVertexArray(); gl.bindVertexArray(vaoW); gl.bindBuffer(gl.ARRAY_BUFFER, buf); [0, 1].forEach(i => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); });
    vaoQ = gl.createVertexArray(); gl.bindVertexArray(vaoQ); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  /* the map. Keys: '0' the photo, '1' the web, '2k' a cell, '3k' inside that cell */
  let CELL = [], ROOM = [];
  const curve = (pts, per = 30) => { const out = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < per; k++) { const t = k / per; out.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } } out.push(pts.at(-1)); return out; };
  const along = pl => { const acc = [0]; for (let i = 1; i < pl.length; i++) acc.push(acc[i - 1] + len(sub(pl[i], pl[i - 1]))); const all = acc.at(-1), f = u => { const s = clamp(u) * all; let lo = 0, hi = acc.length - 2; while (lo < hi) { const m = lo + hi + 1 >> 1; acc[m] <= s ? lo = m : hi = m - 1; } return add(pl[lo], sub(pl[lo + 1], pl[lo]), (s - acc[lo]) / (acc[lo + 1] - acc[lo] || 1)); }; f.len = all; return f; };
  function build() {
    seed = 7; const asp = W / H, zo = 12, hv = zo / F, hw = hv * asp; cams = { 0: [0, 0, 40], 1: [0, 0, zo] }; CELL = []; ROOM = []; polys = {};
    for (let k = 0; k < M; k++) { const a = Math.PI / 2 - k / M * 6.2832 * 3, z = -6 - 3 * (k % 3), g = (zo - z) / zo, rx = mobile ? .62 : .72, ry = mobile ? .66 : .70; CELL.push([Math.cos(a) * hw * rx * g, (Math.sin(a) * hv * ry + (mobile ? .35 : .1)) * g, z]); ROOM.push([CELL[k][0] * .8, CELL[k][1] * .8, z - 20]); }
    CELL.forEach((c, k) => { cams['2' + k] = mobile ? [c[0], c[1] - 5.6 / F * .50, c[2] + 5.6] : [c[0] - Math.min(.46 * asp, .95) * 4.6 / F, c[1] - .12, c[2] + 4.6]; cams['3' + k] = ROOM[k]; });

    const R = [], info = [], row = (pl, rad, d0, d1, kind, nid = 0, much = 1) => { const n = pl.length - 1; for (let i = 0; i < ROW; i++) { const f = i / (ROW - 1) * n, k = Math.min(n - 1, f | 0); R.push(...[0, 1, 2].map(j => lerp(pl[k][j], pl[k + 1][j], f - k)), rad(i / (ROW - 1))); } let l = 0; for (let i = 1; i <= n; i++) l += len(sub(pl[i], pl[i - 1])); info.push({ d0, d1, kind: kind + nid * 10, w: l * (kind ? 3.2 : .6 + rad(.5) * 18) * much }); };
    const branch = (p, d, l, r, s, depth, max) => { const pl = [p]; let a = p; for (let i = 0; i < 7; i++) { d = unit(d.map(v => v + (rnd() - .5) * .62)); a = add(a, d, l / 7); pl.push(a); } row(pl, t => r * (1 - .5 * t), s, s + l, 0); if (depth < max) { const n = rnd() > .6 ? 3 : 2; for (let j = 0; j < n; j++) branch(a, unit(d.map(v => v + (rnd() - .5) * 1.5)), l * (.58 + rnd() * .3), r * .54, s + l, depth + 1, max); } };
    const cell = (c, n, l, r, max) => { for (let i = 0; i < n; i++) { const z = 1 - 2 * (i + .5) / n, q = i * 2.4, k = Math.sqrt(1 - z * z); let d = [Math.cos(q) * k, z, Math.sin(q) * k]; if (d[2] > .55) d = unit([d[0], d[1], .2]); branch(add(c, d, .25), d, l + rnd() * l * .6, r, 0, 0, max); } };
    cell([0, 0, 0], 8, .8, .10, 2);
    CELL.forEach((c, k) => {
      cell(c, 11, .64, .098, 2);
      const mid = [0, 1, 2].map(j => c[j] * .5), side = unit([-c[1], c[0], 0]), w = (k % 2 ? 1 : -1) * .9, main = curve([[0, 0, 0], add(mid.map(v => v * .55), side, w * .7), add(mid, side, w), add(mid.map(v => v * 1.5), side, w * .2), c], 12); polys['1' + k] = along(main);
      for (let s = 0; s < 3; s++) { const q = s * 2.1, pl = main.map((p, i) => { const t = i / (main.length - 1), b = Math.sin(t * Math.PI), a = q + t * 9; return add(p, [Math.cos(a) * .13 * b, Math.sin(a) * .13 * b, 0]); }); row(pl, t => .05 + .045 * Math.abs(t - .5), 0, len(c) * .5, 0, k + 1, 1.5); } // three strands, twisted
      const tube = curve([c, [c[0] + .25, c[1] - .2, c[2] - 5], [ROOM[k][0] - .2, ROOM[k][1] + .25, ROOM[k][2] + 8], [...ROOM[k].slice(0, 2), ROOM[k][2] + 3.2]], 16); polys['t' + k] = tube; row(tube, t => .42 + .10 * Math.sin(t * 26) ** 2 + 1.1 * t ** 8, 0, 5, 4);
      const hook = curve(mobile ? [add(c, [-.2, -.1, .3]), add(c, [-.85, -.45, .6]), add(c, [0, -.92, .7]), add(c, [1.05, -.6, .5])] : [add(c, [.1, .2, .3]), add(c, [.75, .75, .7]), add(c, [1.5, .55, .6]), add(c, [1.75, -.5, .4]), add(c, [1.3, -1.25, .3])], 10); polys['2' + k] = along(hook); row(hook, () => .06, 0, 2, 0, 0, 2.4);
      const r = ROOM[k], X = d => d / F * asp, Y = d => d / F; // nerves that cross the inside of the cell, where the next words travel
      [[[-1.25, .60, 4.4], [-.4, .80, 4], [.35, .56, 4.2], [1.3, .82, 5]], [[-1.3, -.60, 5], [-.45, -.70, 4.2], [.3, -.56, 4], [1.25, -.74, 4.6]], [[-1.2, -.80, 4.4], [-.3, -.88, 4], [.5, -.76, 4.3], [1.3, -.92, 5]]].forEach((pts, n) => { const pl = curve(pts.map(([x, y, z]) => [r[0] + x * X(z), r[1] + y * Y(z), r[2] - z]), 10); polys['3' + k + n] = along(pl); row(pl, () => .055, n, n + 2, 0, 0, .5); });
    });
    for (let i = 0; i < 40; i++) { let a = [(rnd() - .5) * hw * 4, (rnd() - .5) * hv * 4, -rnd() * 26 + 2], d = unit([rnd() - .5, rnd() - .5, (rnd() - .5) * .6]); const pl = [a]; for (let k = 0; k < 14; k++) { d = unit(d.map(v => v + (rnd() - .5) * .7)); a = add(a, d, .8); pl.push(a); } row(pl, () => .05, rnd() * 5, 9, 0, 0, .35); }
    row(curve([[1.4, .8, 40], [.7, .4, 32], [0, 0, 24], [0, 0, 16]], 10), t => .6 + .1 * Math.sin(t * 20) ** 2 + 2.4 * t ** 7, 0, 7, 4); // the way in
    const nr = info.length; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, rows); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, ROW, nr, 0, gl.RGBA, gl.FLOAT, new Float32Array(R)); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);

    /* the big words, sampled onto a grid of cells */
    const grid = [], px = WORD_Z / F * 2 / H, svh = innerHeight, pad = clamp(.045 * W, 20, 76), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), face = s => `850 ${s}px Anybody,sans-serif`; ranges = {};
    const spell = (key, lines, centre) => {
      const wide = mobile ? W - pad * 2 : centre ? Math.min(.62 * W, 900) : Math.min(.47 * W, 720), top = svh * (mobile ? centre ? .30 : .40 : centre ? .27 : .2), foot = svh * .58;
      x.font = face(100); const wl = l => [...l].reduce((a, ch) => a + x.measureText(ch).width + 6, 0), mw = Math.max(...lines.map(wl)) / 100, fs = Math.min(wide / mw, (foot - top) / lines.length / .84, mobile ? 150 : 260), lh = fs * .84, size = clamp(lh / 11.5, mobile ? 4.4 : 6.5, mobile ? 7 : 10), w = mw * fs, h = lh * lines.length, cols = Math.ceil(w / (size * .66)), nrow = Math.ceil(h / size);
      c.width = cols * 4; c.height = nrow * 4; x.fillStyle = '#fff'; x.font = face(fs); x.setTransform(4 / (size * .66), 0, 0, 4 / size, 0, 0); lines.forEach((l, i) => { let at = centre ? (w - wl(l) * 0 - [...l].reduce((a, ch) => a + x.measureText(ch).width + fs * .06, 0)) / 2 : 0; for (const ch of l) { x.fillText(ch, at, lh * (i + 1) - lh * .07); at += x.measureText(ch).width + fs * .06; } });
      const im = x.getImageData(0, 0, c.width, c.height).data, from = grid.length / 8; for (let r = 0; r < nrow; r++) for (let q = 0; q < cols; q++) { let m = 0; for (let j = 0; j < 16; j++) m += im[(((r * 4 + (j >> 2)) * c.width) + q * 4 + (j & 3)) * 4 + 3]; grid.push(q + .5, -(r + .5), step(.25, .7, m / 4080), 0, rnd(), 0, 0, 3); }
      const at = cams[key]; ranges[key] = { from, n: grid.length / 8 - from, cell: size * px, at: [at[0] + ((centre ? (W - w) / 2 : pad) - W / 2) * px, at[1] + (H / 2 - (foot - h)) * px, at[2] - WORD_Z] };
    };
    MIND.forEach((o, k) => { const w = o.word.toUpperCase(); spell('2' + k, w.includes(' ') ? w.split(' ') : [w], false); spell('3' + k, o.num, true); });

    const sum = info.reduce((a, r) => a + r.w, 0), body = mobile ? 46000 : 125000, out = [];
    info.forEach((r, i) => { const n = Math.max(20, Math.round(r.w / sum * body)); for (let k = 0; k < n; k++) out.push(i, rnd(), rnd() * 6.2832, r.kind % 10 ? .94 + rnd() * .12 : Math.sqrt(rnd()), rnd(), r.d0, r.d1, r.kind); });
    for (let k = 0; k <= M; k++) for (let i = 0, n = mobile ? 900 : 1900; i < n; i++) { const y = 1 - 2 * (i + .5) / n, q = i * 2.39996, s = Math.sqrt(1 - y * y), ca = Math.cos(q) * s, sa = Math.sin(q) * s, r = .34 * (1 + .10 * Math.sin(ca * 4 + y * 3 + k) + .08 * Math.sin(sa * 5 - y * 4)) * (i % 4 ? 1 : .55 + .4 * rnd()); out.push(ca * r, y * r, sa * r, k, rnd(), 0, 0, 1); }
    for (let i = 0, n = mobile ? 2200 : 5000; i < n; i++) { const y = 1 - 2 * (i + .5) / n, q = i * 2.39996, s = Math.sqrt(1 - y * y); out.push(Math.cos(q) * s, y, Math.sin(q) * s, rnd(), rnd(), 0, 0, 5); }
    for (let i = 0, n = mobile ? 2500 : 6000; i < n; i++) out.push((rnd() - .5) * hw * 5, (rnd() - .5) * hv * 5, 38 - rnd() * 76, 0, rnd(), 0, 0, 2);
    const m = out.length / 8; for (let i = m - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; for (let k = 0; k < 8; k++) { const t = out[i * 8 + k]; out[i * 8 + k] = out[j * 8 + k]; out[j * 8 + k] = t; } } // shuffled, so a slow device can simply draw fewer
    const all = new Float32Array(grid.length + out.length); all.set(grid); all.set(out, grid.length); build.words = grid.length / 8; N = count = m; gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, all, gl.STATIC_DRAW);
    if (here !== '0' && !trip) eye = [...cams[here]];
  }
  function resize() { const w = cv.clientWidth, h = cv.clientHeight; if (!w || (w === W && h === H && N)) return; W = w; H = h; mobile = W < 821; D = Math.min(devicePixelRatio || 1, mobile ? 2 : 1.6); cv.width = W * D; cv.height = H * D; gl.viewport(0, 0, cv.width, cv.height); const t = trip; build(); if (t) { place(goal); arrive(); } }

  /* ---------- words that roam along the nerves ---------- */
  const tags = [], box = $('#tags');
  const tag = (text, act, poly, a, b, k, big) => { const e = document.createElement('button'); e.type = 'button'; e.className = 'tag' + (big ? ' big' : ''); e.textContent = text; e.onclick = act; const on = () => { lit = k; }, off = () => { if (lit === k) lit = -1; }; e.onpointerenter = e.onfocus = on; e.onpointerleave = e.onblur = off; box.append(e); tags.push({ e, poly, a, b, ph: tags.length * 1.7, k, w: e.offsetWidth }); };
  function label(key) {
    box.textContent = ''; tags.length = 0; lit = -1; const k = +key[1]; $('#up').hidden = key === '1';
    if (key === '1') MIND.forEach((o, i) => tag(o.word, () => go('2' + i), '1' + i, mobile ? .60 : .50, mobile ? .84 : .86, i + 1, 1));
    else if (key[0] === '2') tag(MIND[k].ask, () => go('3' + k), '2' + k, mobile ? .34 : .22, mobile ? .95 : .62, 0, 1);
    else { tag(MIND[(k + 3) % M].word, () => go('2' + (k + 3) % M), '3' + k + 0, .2, .8, 0); tag(MIND[(k + 5) % M].word, () => go('2' + (k + 5) % M), '3' + k + 1, .18, .48, 0); tag('say something to me', () => leave(true), '3' + k + 2, .45, .78, 0); }
    const o = MIND[k]; $('#trait').className = 'l' + key[0]; $('#tname').textContent = key === '1' ? 'Inside my mind' : key[0] === '2' ? o.word : o.num.join(' '); $('#tproof').textContent = key === '1' ? 'Pick a thought and follow it in.' : key[0] === '2' ? o.text : o.why;
  }
  function roam(X, Y, Z) {
    for (const t of tags) {
      const u = lerp(t.a, t.b, .5 + .5 * Math.sin(time * .21 + t.ph)), q = sub(polys[t.poly](u), eye), z = dot(q, Z), x = (dot(q, X) * F / (W / H) / z * .5 + .5) * W, y = (.5 - dot(q, Y) * F / z * .5) * H, m = mobile ? 12 : 26; if (!t.w) t.w = t.e.offsetWidth;
      const lx = clamp(x, m + t.w / 2, W - m - t.w / 2); t.e.style.transform = `translate(${(lx - t.w / 2).toFixed(1)}px,${clamp(y - 40, 70, H - 60).toFixed(1)}px)`; t.e.style.setProperty('--dot', (x - lx).toFixed(1) + 'px');
    }
  }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  /* ---------- travelling ---------- */
  const smooth = t => t * t * t * (t * (t * 6 - 15) + 10);
  const down = (a, k) => a === '2' ? polys['t' + k].filter((_, i) => i % 8 === 0) : [];
  function route(a, b) { // points between two places on the map
    const ka = a[1], kb = b[1], A = cams[a], B = cams[b], far = ka !== undefined && ka !== kb ? cams['2' + ka] : null;
    const out = a[0] === '3' && !(b === a) ? [...down('2', ka).reverse(), cams['2' + ka]] : [], pts = [eye, ...out];
    if (b === '0') { pts.push(...(a === '1' ? [] : [cams[1]]), [.2, .1, 26], cams[0]); return pts; }
    if (a === '0') return [cams[0], [.5, .3, 28], [0, 0, 18], B];
    if (b[0] === '3') { pts.push(...down('2', kb), B); return pts; }
    if (b === '1') { pts.push(B); return pts; }
    if (far) { const S = cams['2' + ka]; pts.push([lerp(S[0], B[0], .5), lerp(S[1], B[1], .5), Math.max(S[2], B[2]) + 5]); }
    if (a === '1') pts.push(add(polys['1' + kb](.45), [0, .25, 2.6]));
    if (!(a[0] === '3' && ka === kb)) pts.push(B); return pts;
  }
  function place(key) { here = goal = key; eye = [...cams[key]]; look = [0, 0, -1]; pos = key === '0' ? 0 : 1; }
  function go(key) {
    if (!alive || trip || key === here) return; root.classList.remove('at'); if (root.contains(document.activeElement)) root.focus({ preventScroll: true }); goal = key;
    if (!gl || still) { here = key; if (gl && key !== '0') { place(key); } arrive(); return; }
    const clean = route(here, key).filter((p, i, a) => !i || len(sub(p, a[i - 1])) > .05), path = along(curve(clean)), home = key === '0' || here === '0'; trip = { path, t0: performance.now(), ms: here === '0' ? 5400 : key === '0' ? 2600 + path.len * 26 : clamp(1700 + path.len * 75, 2300, 4200), home };
    last = performance.now(); if (!raf) raf = requestAnimationFrame(frame);
  }
  let raf = 0, talk = false;
  function arrive() { here = goal; trip = null; if (here === '0') return close(); label(here); root.classList.add('at'); if (still && gl) { time = 4; for (const k in forms) forms[k] = 0; forms[here] = 1; calm = here[0] === '2' ? 1 : 0; inner = here[0] === '3' ? 1 : 0; draw(0); } }
  function enter() {
    if (alive) return; alive = true; talk = false; root.hidden = false; html.classList.add('inside'); onOpen(); for (const e of document.querySelectorAll('header.top,main')) e.inert = true; T = target();
    here = goal = '0'; pos = 0; lit = -1; for (const k in forms) forms[k] = 0; if (gl) resize(); else root.classList.add('plain'); eye = [...(cams[0] || [0, 0, 40])]; look = [0, 0, -1]; root.classList.add('in'); root.focus({ preventScroll: true }); cv.style.opacity = 0; poster.parentNode.classList.add('going');
    setTimeout(() => { if (gl && !still) draw(0); cv.style.opacity = 1; go('1'); }, still ? 0 : 240);
  }
  function leave(say) { if (!alive || goal === '0') return; talk = say === true; if (trip) { if (here === '0') { trip = { ...trip, back: pos, t0: performance.now(), ms: 700 + 2200 * pos }; goal = '0'; root.classList.remove('in'); return; } trip = null; goal = here; } root.classList.remove('in'); go('0'); }
  function close() { alive = false; trip = null; here = goal = '0'; root.hidden = true; root.classList.remove('in', 'at'); html.classList.remove('inside'); for (const e of document.querySelectorAll('header.top,main')) e.inert = false; poster.parentNode.classList.remove('going'); onClose(); talk ? onTalk() : $('#enter').focus({ preventScroll: true }); }
  const up = () => { if (trip || !alive) return; here === '1' ? leave() : go(here[0] === '3' ? '2' + here[1] : '1'); }, deeper = () => { if (here[0] === '2') go('3' + here[1]); else if (here === '1' && lit > 0) go('2' + (lit - 1)); };

  function frame(now) {
    raf = 0; if (!alive) return; raf = requestAnimationFrame(frame); if (document.hidden) { if (trip) trip.t0 += now - last; last = now; return; }
    const was = eye, rawt = (now - last) / 1000, dt = Math.min(.05, rawt); if (trip && rawt > .1) trip.t0 += (rawt - .05) * 1000; last = now; time += dt; slow = lerp(slow, rawt > .024 ? 1 : 0, .04); if (slow > .8 && count > N * .35) { count = count * .82 | 0; slow = 0; }
    if (trip) {
      const t = clamp((now - trip.t0) / trip.ms), e = smooth(t); let s;
      if (trip.back !== undefined) { pos = trip.back * (1 - e); s = step(.16, 1, pos); } else if (here === '0') { pos = lerp(t, e, .7); s = step(.16, 1, pos); } else if (goal === '0') { const o = clamp((t - .18) / .82); pos = 1 - lerp(o, smooth(o), .7); s = step(0, .8, t); } else s = lerp(e, step(0, 1, t), .4);
      const p = trip.path, to = p(s); eye = eye.map((v, j) => lerp(v, to[j], 1 - Math.exp(-dt * 16))); const d = unit(sub(p(s + 1.1 / p.len), p(s - .4 / p.len))), lean = trip.back !== undefined ? 0 : Math.max(0, -d[2]) * clamp(Math.min(t, 1 - t) * 4); look = look.map((v, j) => lerp(v, lerp([0, 0, -1][j], d[j], lean * .8), 1 - Math.exp(-dt * 7)));
      if (t >= 1) { arrive(); if (!alive) return; }
    } else { eye = eye.map((v, j) => lerp(v, cams[here][j], 1 - Math.exp(-dt * 9))); look = look.map((v, j) => lerp(v, [0, 0, -1][j], 1 - Math.exp(-dt * 6))); }
    rush = lerp(rush, clamp(len(sub(eye, was)) / (dt || .016) / 16), .15);
    const near = trip && here !== '0' ? clamp((now - trip.t0) / trip.ms) > .62 ? goal : null : trip ? pos > .8 ? goal : null : here; for (const k in ranges) { const to = k === near ? 1 : 0, f = forms[k] || 0; forms[k] = clamp(f + Math.sign(to - f) * dt / (to ? 1.25 : .55)); if (Math.abs(f - to) < dt) forms[k] = to; }
    calm = lerp(calm, near && near[0] === '2' ? 1 : 0, 1 - Math.exp(-dt * 4)); const room = (k => k && k[0] === '3')(near) || (here[0] === '3' && (!trip || now - trip.t0 < 500)); inner = lerp(inner, room ? 1 : 0, 1 - Math.exp(-dt * 3.2)); if (near && near[0] === '3') show = +near[1];
    draw(rush);
  }
  function draw(rush) {
    resize(); ptr.sx = lerp(ptr.sx, ptr.tx, .05); ptr.sy = lerp(ptr.sy, ptr.ty, .05); const web = here === '1' && !trip, sway = still ? 0 : 1;
    const par = calm > .5 || inner > .5 ? .018 : .06, Z = unit(add(look, [ptr.sx * par + .012 * Math.sin(time * .31) * (1 - calm) * sway, ptr.sy * par * .8, 0])), X = unit(cross(Z, [0, 1, 0])), Y = cross(X, Z); if (still && here[0] === '3') show = +here[1];
    const bgA = pos < 1 ? step(.03, .22, pos) : 1; gl.clearColor(.022 * bgA, .062 * bgA, .145 * bgA, bgA); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(P); gl.bindVertexArray(vaoW); gl.uniform1i(U(P, 'u_font'), 0); gl.uniform1i(U(P, 'u_rows'), 2);
    gl.uniform3fv(U(P, 'u_cam'), eye); gl.uniform3fv(U(P, 'u_X'), X); gl.uniform3fv(U(P, 'u_Y'), Y); gl.uniform3fv(U(P, 'u_Z'), Z); gl.uniform3fv(U(P, 'u_st'), [0, 0, 0, ...CELL.flat()]); gl.uniform3fv(U(P, 'u_room'), ROOM[show ?? 0]);
    for (const [n, v] of [['u_time', time], ['u_calm', calm], ['u_phone', +mobile], ['u_rush', rush], ['u_lit', lit], ['u_inner', inner], ['u_on', pos < 1 ? step(.2, .42, pos) : 1]]) gl.uniform1f(U(P, n), v); gl.uniform2f(U(P, 'u_res'), cv.width, cv.height); gl.uniform2f(U(P, 'u_ptr'), ptr.x, ptr.y);
    if (pos > .2) { gl.drawArrays(gl.POINTS, build.words, count); for (const k in ranges) if (forms[k] > 0) { const r = ranges[k]; gl.uniform3fv(U(P, 'u_word'), r.at); gl.uniform1f(U(P, 'u_cell'), r.cell); gl.uniform1f(U(P, 'u_form'), forms[k]); gl.drawArrays(gl.POINTS, r.from, r.n); } }
    if (pos < .62) { // the photo, zoomed about the point under the lens
      const r = poster.getBoundingClientRect(), z = pos / .6, k = Math.exp(7.1 * (z * z * .55 + z * .45)), side = r.width * k, tx = r.left + T[0] * r.width, ty = r.top + T[1] * r.height, e = step(0, .75, z), cx = lerp(tx, W / 2, e), cy = lerp(ty, H / 2, e);
      const u = Math.round(T[0] * CELLS) / CELLS, v = Math.round(T[1] * CELLS) / CELLS, gx = lerp(T[0], u, e), gy = lerp(T[1], v, e);
      gl.useProgram(Q); gl.bindVertexArray(vaoQ); gl.uniform1i(U(Q, 'u_font'), 0); gl.uniform1i(U(Q, 'u_photo'), 1); gl.uniform4f(U(Q, 'u_rect'), (cx - gx * side) / W * 2 - 1, 1 - (cy - gy * side) / H * 2, side / W * 2, side / H * 2); gl.uniform1f(U(Q, 'u_px'), side / CELLS); gl.uniform1f(U(Q, 'u_side'), side); gl.uniform1f(U(Q, 'u_round'), 14 * k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (!trip) roam(X, Y, Z);
  }

  /* controls: words, keys, wheel, swipe */
  $('#exit').onclick = () => leave(); $('#up').onclick = up;
  addEventListener('keydown', e => {
    if (!alive) return; const k = e.key; if (k === 'Escape') { e.preventDefault(); up(); } else if (['ArrowDown', 'PageDown'].includes(k)) { e.preventDefault(); deeper(); } else if (['ArrowUp', 'PageUp'].includes(k)) { e.preventDefault(); up(); } else if (['Home', 'End'].includes(k) || (k === ' ' && e.target.tagName !== 'BUTTON')) e.preventDefault();
    else if (['Tab', 'ArrowLeft', 'ArrowRight'].includes(k)) { const b = [...root.querySelectorAll('button')].filter(x => !x.hidden && getComputedStyle(x).visibility === 'visible'), i = b.indexOf(document.activeElement), back = e.shiftKey || k === 'ArrowLeft'; e.preventDefault(); b[(i + (back ? (i < 0 ? 0 : -1) : 1) + b.length) % b.length]?.focus(); }
  });
  let roll = 0, rest = 0, sx = 0, sy = 0;
  root.addEventListener('wheel', e => { e.preventDefault(); const n = performance.now(); if (trip) { roll = 0; rest = n + 350; return; } if (n < rest) { rest = n + 120; return; } roll += e.deltaY; if (Math.abs(roll) > 60) { const d = roll; roll = 0; rest = n + 400; d > 0 ? deeper() : here !== '1' && up(); } }, { passive: false });
  root.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true }); root.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  root.addEventListener('touchend', e => { const dy = e.changedTouches[0].clientY - sy; if (Math.abs(dy) > 60) dy < 0 ? deeper() : here !== '1' && up(); ptr.x = ptr.y = 9; });
  root.addEventListener('pointermove', e => { ptr.x = ptr.tx = e.clientX / W * 2 - 1; ptr.y = ptr.ty = 1 - e.clientY / H * 2; if (e.pointerType === 'touch') ptr.tx = ptr.ty = 0; });
  if (gl) { init(); cv.addEventListener('webglcontextlost', () => { if (alive) { trip = null; close(); } }); }
  return document.fonts.load('850 100px Anybody', 'LEARNS').then(() => ({ enter, leave, go }));
}
