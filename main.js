import { createEngine, CAM, MAX_SKILLS } from './engine.js?v=3';
import { neuralCursor } from './cursor.js?v=3';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);

const hex = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const PAPER = hex('ecf0f2'), NAVY = hex('0a1e3a'), COBALT = hex('1b34d6'), ORANGE = hex('ff4a1c'), WHITE = [1, 1, 1];
const c4 = (c, a) => [...c, a], ink = a => c4(NAVY, a);
// shape id, background, low and high colour, cover (0 adds light, 1 paints), pose: x, y, scale, strength; rotation
const SCENES = {
  0: { id: 0, bg: PAPER, low: ink(.9), hi: c4(ORANGE, 1), cover: 1, pose: [.40, .20, .92, 1], rot: [0, .05], sway: .28 },
  1: { id: 1, bg: PAPER, low: ink(1), hi: c4(ORANGE, 1), cover: 1, pose: [.47, -.05, 1, 1], rot: [-.06, 0], sway: .06 },
  9: { id: 9, bg: COBALT, low: c4([.62, .70, 1], .55), hi: c4(WHITE, 1), cover: .9, pose: [0, -.40, 1, 1], rot: [0, 0] },
  2: { id: 2, bg: PAPER, low: ink(.34), hi: c4(ORANGE, .95), cover: 1, pose: [.47, 0, .8, .9], rot: [0, .15], spin: .07 },
  4: { id: 4, bg: NAVY, low: c4([.45, .58, 1], .75), hi: c4([1, .42, .22], 1), cover: .6, pose: [.5, 0, .82, .95], rot: [-.55, .16], sway: .12 },
  5: { id: 5, bg: COBALT, low: c4([.62, .70, 1], .6), hi: c4(WHITE, 1), cover: .8, pose: [.5, -.02, .88, 1], rot: [0, .2] },
  6: { id: 6, bg: ORANGE, low: ink(.75), hi: c4(WHITE, 1), cover: 1, pose: [.5, 0, .9, .95], rot: [0, .2], spin: .1 },
  7: { id: 7, bg: PAPER, low: ink(.42), hi: c4(ORANGE, 1), cover: 1, pose: [.5, -.05, .68, .95], rot: [.5, .62], spin: .06 },
  '7b': { id: 7, bg: PAPER, low: ink(.25), hi: c4(ORANGE, .8), cover: 1, pose: [.6, -.12, .55, .85], rot: [1.3, .95], spin: .06 },
  8: { id: 8, bg: PAPER, low: ink(1), hi: ink(1), cover: 1, pose: [.5, -.06, 1, 1], rot: [0, 0], flat: 1 },
};

/* ---------- content ---------- */
const GROUPS = [
  ['LLMs and agents', [.35, .45, .25], ['LangGraph', 'LangChain', 'Tool calling', 'MCP', 'Prompt engineering', 'Structured outputs', 'Human-in-the-loop', 'Guardrails']],
  ['RAG and evaluation', [-.55, .55, -.2], ['Embeddings', 'Vector search', 'FAISS', 'BM25', 'Hybrid search', 'Reranking', 'LLM evaluation']],
  ['Speech technology', [-.72, -.2, .3], ['Speech recognition', 'Text-to-speech', 'Whisper', 'MFCC features', 'HMM/GMM models', 'Language models']],
  ['Machine and deep learning', [-.02, -.72, -.25], ['CNNs', 'LSTMs', 'Transformers', 'scikit-learn', 'TensorFlow', 'Hugging Face', 'Pandas', 'NumPy']],
  ['Backend and tools', [.78, -.18, -.2], ['FastAPI', 'PostgreSQL', 'SQLite', 'Pydantic', 'pytest', 'GitHub Actions', 'Streamlit']],
  ['Programming', [.15, .02, -.75], ['Python', 'SQL', 'JavaScript']],
];
const skills = []; GROUPS.forEach(([, c, list], g) => list.forEach((name, i) => {
  const a = i * 2.39996, y = 1 - 2 * (i + .5) / list.length, s = Math.sqrt(1 - y * y), R = .33;
  skills.push({ name, g, p: [c[0] + Math.cos(a) * s * R, c[1] + y * R * .85, c[2] + Math.sin(a) * s * R] });
}));
const names = GROUPS.map(([n, p]) => { const e = document.createElement('span'); e.className = 'area'; e.textContent = n; $('#labels').append(e); return { e, p }; });
let group = 0;
const box = $('#groups');
GROUPS.forEach(([name, , list], g) => {
  const d = document.createElement('div'); d.className = 'grp';
  d.innerHTML = `<button type="button" aria-expanded="${!g}" aria-controls="g${g}">${name}</button><p id="g${g}" ${g ? 'hidden' : ''}>${list.join(', ')}</p>`;
  d.firstChild.onclick = () => { group = g; $$('.grp').forEach((e, i) => { e.firstChild.setAttribute('aria-expanded', i === g); e.lastChild.hidden = i !== g; }); };
  box.append(d);
});
const labels = skills.map(s => { const e = document.createElement('span'); e.textContent = s.name; $('#labels').append(e); return e; });

/* ---------- every public repository, by creation date ---------- */
const REPOS = `2024-06-08 Fake news detection|2024-06-10 House price prediction|2024-06-15 Loan risk prediction|2024-06-26 Cats and dogs classifier|2024-06-29 Digit classification|2024-07-03 Next word prediction|2024-07-06 Face mask detection|2024-07-17 Film review sentiment|2024-07-22 IPL score prediction|2024-07-23 Flipkart review sentiment|2024-08-02 Calories burnt prediction|2024-08-03 Medical insurance prices|2024-08-06 Volume control by hand|2024-08-10 Hate speech detection with BERT|2024-08-15 Text summarizer|2024-08-18 Car counter|2024-09-17 Amazon review sentiment|2024-09-24 Toxic comment classifier|2024-12-05 Government scheme summaries|2025-01-21 Manufacturing predictions|2025-01-25 Travel planner|2025-02-04 Loyal customer analysis|2025-02-08 Hiring assistant chatbot|2025-02-09 Task extraction pipeline|2025-02-11 AI blog generator|2025-02-23 Financial data extraction|2025-03-04 Deep research agent|2025-05-21 YouTube chatbot with RAG|2025-06-12 AI agent for websites|2025-06-14 Career pathway recommender|2025-06-14 Parent query assistant|2025-06-21 Trader behaviour analysis|2025-07-14 Reddit persona generator|2025-07-16 Aave credit scoring|2025-07-26 Wallet risk scoring|2025-07-28 Ad brand AI suite|2025-08-01 GitHub talent analyzer|2025-11-18 Code for AI testing|2026-09-04 Git journey|2026-10-04 Voice tutor, first version|2026-10-13 Voice-based Python tutor|2026-11-07 Agentic AI learning log|2026-11-18 Expense tracker MCP server|2026-12-24 Bank support agent|2027-01-01 This website`.split('|').map(r => ({ day: Math.round((Date.parse(r.slice(0, 10)) - Date.parse('2024-06-08')) / 864e5), name: r.slice(11) }));
const MILES = { 'Fake news detection': 'The first one. Logistic regression on news articles.', 'Cats and dogs classifier': 'A convolutional network, 18 days in.', 'Film review sentiment': 'An LSTM that reads film reviews.', 'Hate speech detection with BERT': 'A fine-tuned transformer, two months in.', 'Deep research agent': 'A LangGraph agent that searches the web.', 'YouTube chatbot with RAG': 'Answers that come from retrieved sources.', 'Voice-based Python tutor': 'Speech in, speech out, with my university team.', 'Expense tracker MCP server': 'Tools for Claude, with measured precision and recall.', 'Bank support agent': 'Eleven tools, 29 test conversations and a safety gate.', 'This website': 'It learns my face while you watch. Still going.' };
$('#total').textContent = REPOS.length; let repoAt = -1;
$('#milelist').innerHTML = REPOS.filter(r => MILES[r.name]).map(r => `<li>Day ${r.day}: ${r.name}. ${MILES[r.name]}</li>`).join('');
function learn(p) {
  const x = clamp(p) * (REPOS.length - 1), i = Math.floor(x), n = REPOS[Math.min(REPOS.length - 1, i + 1)];
  $('#day').textContent = Math.round(lerp(REPOS[i].day, n.day, x - i));
  if (i !== repoAt) { repoAt = i; $('#repo').textContent = REPOS[i].name; $('#count').textContent = i + 1; let m = i; while (!MILES[REPOS[m].name]) m--; $('#mile').textContent = m === i ? MILES[REPOS[m].name] : ''; }
}

let gate = 0;
$('#amt').oninput = e => { const v = +e.target.value, s = v >= 2000; gate = +s; $('#amtv').textContent = '$' + v.toLocaleString('en-US'); const m = s ? 'Rules pass, but it is $2,000 or more. The customer confirms, then a supervisor must approve it.' : 'Rules pass. The customer confirms, and it runs.'; if ($('#verdict').textContent !== m) $('#verdict').textContent = m; };

/* ---------- the network that learns my portrait (mind.js, in a worker) ---------- */
let brain = null, fresh = null, netOn = false, known = false;
function wake(E) {
  const show = d => { fresh = d.out || fresh; $('#step').textContent = d.step.toLocaleString('en-US'); $('#err').textContent = (Math.sqrt(d.loss) * 100).toFixed(1) + '%'; if (d.weights) $('#nw').textContent = d.weights.toLocaleString('en-US'); known = !!d.done; $('#forget').textContent = known ? 'Make it forget me' : 'Start again'; };
  const quiet = () => { $('.live.nums').hidden = $('#forget').hidden = $('#mindnote').hidden = true; $('#mind h2').textContent = 'Hello, I am Sanket.'; $('#mind h2+p').textContent = 'This portrait is made of 47,000 dots of ink.'; };
  if (still || !window.Worker) return quiet();
  brain = new Worker('mind.js?v=3', { type: 'module' }); brain.onmessage = e => show(e.data);
  brain.onerror = () => { brain = null; fresh = E.tone; quiet(); };
  brain.postMessage({ tone: E.tone, mask: E.mask, size: E.size }); $('#forget').onclick = () => brain?.postMessage({ reset: 1 });
}

/* ---------- the name breathes: letters widen in a slow rhythm ---------- */
const letters = [['#first', 'Sanket'], ['#sur', 'Choudhary']].flatMap(([s, t]) => { $(s).innerHTML = [...t].map(c => `<span>${c}</span>`).join(''); return [...$(s).children]; }), lw = letters.map(() => 0);
function nameBreathes(time, air) {
  const phone = innerWidth < 821;
  letters.forEach((e, i) => { const base = phone ? (i < 6 ? 118 : 76) : 83, to = (air - .6) * 15 + Math.sin(time * 1.3 - i * .55) * 6 - 12; lw[i] += (to - lw[i]) * .12; e.style.fontStretch = clamp(base + lw[i] - (phone && i < 6 ? 8 : 0), 50, 150).toFixed(1) + '%'; });
}

/* ---------- a lens on the last portrait: through it you see what a machine sees. It is also the way in (nerve.js) ---------- */
const inside = { open: false, mod: null, ready() { return this.mod ??= import('./nerve.js?v=3').then(m => m.createNerve({ still, poster: $('#poster'), target: () => [lens.x, lens.y], onOpen: () => { inside.open = true; }, onClose: () => { inside.open = false; }, onTalk: () => $('#msg').focus({ preventScroll: true }) })); } };
$('#enter').onclick = () => inside.ready().then(n => n.enter()).catch(e => console.error('The way in could not open', e));
const lens = { x: .6, y: .14, r: .115, pull: 0, tx: 0, ty: 0, grow: 1, sheet: null };
function makeSheet() { // the whole portrait written out as brightness values from 00 to 99
  const G = 64, S = 26, c = document.createElement('canvas'), s = document.createElement('canvas'); s.width = s.height = G; let x = s.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#ff4a1c'; x.fillRect(0, 0, G, G); x.imageSmoothingQuality = 'high'; x.drawImage($('#poster'), 0, 0, G, G); const d = x.getImageData(0, 0, G, G).data;
  c.width = c.height = G * S; x = c.getContext('2d'); x.font = '700 17px ui-monospace,Menlo,Consolas,monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const [r, g, b] = d.slice((j * G + i) * 4), v = r * .3 + g * .59 + b * .11, hot = r > 200 && b < 90; x.fillStyle = hot ? '#e03a10' : '#0a1e3a'; x.fillRect(i * S, j * S, S, S); x.fillStyle = hot ? '#ffd9cc' : `rgba(${v > 150 ? '255,255,255' : '150,175,255'},${(.35 + v / 255 * .65).toFixed(2)})`; x.fillText(String(Math.min(99, Math.round(v / 2.56))).padStart(2, '0'), (i + .5) * S, (j + .5) * S + 1); }
  lens.sheet = c;
}
$('#enter').addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = $('#poster').getBoundingClientRect(); lens.pull = 1; lens.tx = clamp((e.clientX - r.left) / r.width, .1, .9); lens.ty = clamp((e.clientY - r.top) / r.height, .1, .9); });
$('#enter').addEventListener('pointerleave', () => { lens.pull = 0; });
function drawLens(time) {
  const c = $('#lens'), w = c.clientWidth, D = Math.min(2, devicePixelRatio || 1); if (!w) return; if (!lens.sheet) makeSheet(); if (c.width !== Math.round(w * D)) c.width = c.height = Math.round(w * D);
  const hx = .49 + .15 * Math.sin(time * .43), hy = .145 + .035 * Math.sin(time * .67 + 1), k = lens.pull ? .16 : .035; lens.x = lerp(lens.x, lens.pull ? lens.tx : hx, k); lens.y = lerp(lens.y, lens.pull ? lens.ty : hy, k); lens.grow = lerp(lens.grow, lens.pull ? 1.3 : 1, .1);
  const x = c.getContext('2d'), W = c.width, cx = lens.x * W, cy = lens.y * W, R = lens.r * W * lens.grow, Z = 1.55, S = lens.sheet.width, sw = 2 * R / W * S / Z; x.clearRect(0, 0, W, W); x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fillStyle = '#0a1e3a'; x.shadowColor = 'rgba(10,30,58,.45)'; x.shadowBlur = 26 * D; x.shadowOffsetY = 8 * D; x.fill(); x.shadowColor = 'transparent'; x.clip();
  x.drawImage(lens.sheet, lens.x * S - sw / 2, lens.y * S - sw / 2, sw, sw, cx - R, cy - R, 2 * R, 2 * R); x.restore(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.lineWidth = 5 * D; x.strokeStyle = '#fff'; x.stroke();
}

/* ---------- inbox: your letters turn into numbers and fly into my head ---------- */
const INBOX_KEY = 'dcfcd384-9fb7-496b-a0ae-f69518fefe38'; // a public Web3Forms access key. Without one, the visitor's own email app opens with the message filled in
const TO = 'sanketchoudhary.ai@gmail.com', form = $('#inbox'), msg = $('#msg'), told = t => { $('#sent').textContent = t; };
msg.addEventListener('input', () => { $('#codes').textContent = [...msg.value].slice(-60).map(c => c.codePointAt(0)).join(' '); });
function flyIn() {
  if (still) return Promise.resolve(); const cv = $('#fly'), x = cv.getContext('2d'), D = Math.min(2, devicePixelRatio || 1); cv.hidden = false; cv.width = innerWidth * D; cv.height = innerHeight * D; x.scale(D, D);
  const r = msg.getBoundingClientRect(), cs = getComputedStyle(msg), fs = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight) || fs * 1.5, pad = parseFloat(cs.paddingLeft); x.font = `500 ${fs}px Instrument,sans-serif`;
  const bits = []; let px = 0, py = 0; for (const w of msg.value.split(/(\s+)/)) { const ww = x.measureText(w).width; if (px + ww > r.width - pad * 2 && w.trim()) { px = 0; py += lh; } for (const c of w) { if (c === '\n') { px = 0; py += lh; continue; } if (c.trim() && bits.length < 420) bits.push({ c, n: String(c.codePointAt(0)), x: r.left + pad + px, y: Math.min(r.bottom - 8, r.top + pad + py - msg.scrollTop + fs), d: bits.length * Math.min(14, 1400 / msg.value.length), s: Math.random() }); px += x.measureText(c).width; } }
  msg.classList.add('gone'); const phone = innerWidth < 821, from = scrollY; if (phone) scrollTo({ top: scrollY + $('#poster').getBoundingClientRect().top - 90, behavior: 'smooth' }); lens.pull = 1; lens.tx = .49; lens.ty = .2;
  return new Promise(done => { const t0 = performance.now(); (function f(now) {
    x.clearRect(0, 0, innerWidth, innerHeight); const p = $('#poster').getBoundingClientRect(), ex = p.left + p.width * .49, ey = p.top + p.height * .2; let left = 0;
    for (const b of bits) { const t = (now - t0 - b.d) / (1500 + b.s * 600); if (t >= 1) continue; left++; const k = clamp(t), e = k * k * k * (k * (k * 6 - 15) + 10), a = (1 - e) * e * (90 + 190 * b.s), q = b.s * 6.28 + e * 7; const X = lerp(b.x, ex, e) + Math.cos(q) * a, Y = lerp(b.y, ey, e) + Math.sin(q) * a * .8 - a * .3, size = lerp(fs, 9, e); x.globalAlpha = k > .9 ? (1 - k) * 10 : 1; x.fillStyle = e > .12 ? (b.s > .6 ? '#ff4a1c' : '#1b34d6') : '#0a1e3a'; x.font = e > .12 ? `700 ${size}px ui-monospace,Menlo,monospace` : `500 ${size}px Instrument,sans-serif`; x.fillText(e > .12 ? b.n : b.c, X, Y); }
    if (left) return requestAnimationFrame(f); cv.hidden = true; lens.grow = 1.75; setTimeout(() => { lens.pull = 0; if (phone) scrollTo({ top: from, behavior: 'smooth' }); done(); }, phone ? 800 : 400);
  })(t0); });
}
form.onsubmit = async e => {
  e.preventDefault(); const bad = [[msg, 'Write a message first.'], [$('#who'), 'Add your name, so I know who is talking.'], [$('#mail'), 'Add an email address I can reply to.']].find(([f]) => !f.value.trim() || !f.checkValidity()); for (const f of [msg, $('#who'), $('#mail')]) f.removeAttribute('aria-invalid');
  if (bad) { bad[0].setAttribute('aria-invalid', true); bad[0].focus(); return told(bad[1]); }
  const d = Object.fromEntries(new FormData(form)), b = $('#send'); if (d.botcheck) return; b.disabled = true; told('');
  const reset = () => { msg.classList.remove('gone'); b.disabled = false; };
  if (!INBOX_KEY) { const url = `mailto:${TO}?subject=${encodeURIComponent('A message from ' + d.name.trim())}&body=${encodeURIComponent(d.message + '\n\n' + d.name.trim() + '\n' + d.email)}`; await flyIn(); location.href = url; reset(); return told('Your email app should open with the message ready. Press send there and it reaches me.'); }
  const post = fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ access_key: INBOX_KEY, subject: 'A message from ' + d.name.trim(), from_name: 'Portfolio inbox', name: d.name, email: d.email, message: d.message }) }).then(r => r.json()).then(r => r.success === true).catch(() => false);
  const [ok] = await Promise.all([post, flyIn()]); reset(); if (ok) { form.reset(); $('#codes').textContent = ''; told('It is in my head now. Thank you.'); } else told('It did not get through. Your message is still here: try again, or use the email address below.');
};

/* ---------- main loop ---------- */
const img = new Image(); img.src = 'assets/portrait.webp?v=3';
let E = null;
const poster = $('#poster');
Promise.all([img.decode(), poster.decode()]).then(start).catch(err => console.error('The 3D layer could not start', err));
neuralCursor();

function start() {
  const cv = $('#gl'), small = innerWidth < 821; E = createEngine(cv, img, poster, small);
  const els = $$('[data-scene]').map(el => ({ el, s: SCENES[el.dataset.scene] }));
  let W, H, lvh, aspect, mobile, tops = [], max = 1, dpr;
  const measure = () => { tops = els.map(({ el }) => { const r = el.getBoundingClientRect(); return [r.top + scrollY, r.height]; }); max = document.documentElement.scrollHeight - innerHeight; };
  const resize = () => { const w = cv.clientWidth, h = cv.clientHeight; if (w !== W || h !== lvh) { W = w; lvh = h; aspect = W / lvh; mobile = W < 821; dpr = Math.min(devicePixelRatio || 1, mobile ? 2 : 1.6); E?.resize(W, lvh, dpr); } H = innerHeight; measure(); };
  addEventListener('resize', resize); new ResizeObserver(measure).observe(document.body);

  const skW = new Float32Array(MAX_SKILLS);
  if (E) { const a = new Float32Array(MAX_SKILLS * 3); skills.forEach((s, i) => a.set(s.p, i * 3)); E.v3v('u_skill', a); E.i('u_nSkill', skills.length); E.f('u_nDots', REPOS.length); wake(E); if (!brain && !still) E.net(E.tone); }
  const learnEl = els.findIndex(x => x.s.id === 9); let air = .5, lastHurt = 0;
  const ptr = { x: 0, y: 0, tx: 0, ty: 0, on: 0, live: false, at: -9 }; let gateNow = 0, intro = still ? 1 : 0, time = 0, last = 0, slow = 0, frames = 0;
  const move = e => { ptr.tx = (e.clientX / W * 2 - 1) * aspect; ptr.ty = 1 - e.clientY / lvh * 2; ptr.live = true; ptr.at = time; };
  addEventListener('pointermove', move, { passive: true }); document.addEventListener('pointerleave', () => { ptr.live = false; });
  addEventListener('touchend', () => { ptr.live = false; }, { passive: true });
  // press and drag on the portrait: wipe what the network knows there
  let P1 = null, pressing = false; const hurt = e => { if (!brain || !P1 || performance.now() - lastHurt < 30) return; lastHurt = performance.now(); const u = (((e.clientX / W * 2 - 1) * aspect - P1[0]) / P1[2]) / 1.9 + .5, v = -((1 - e.clientY / lvh * 2) - P1[1]) / P1[2] / 1.9 + .5; if (u > 0 && u < 1 && v > 0 && v < 1) brain.postMessage({ hurt: [u, v, .07] }); };
  $('#pad').addEventListener('pointerdown', e => { pressing = true; hurt(e); }); addEventListener('pointermove', e => { if (pressing) hurt(e); }, { passive: true }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { pressing = false; });

  const pose = (s, sp) => {
    let [x, y, k, b] = s.pose;
    if (s.id === 9) return [0, mobile ? -.42 : y, 1, b];
    if (s.id === 8) { const r = poster.getBoundingClientRect(); return [((r.left + r.width / 2) / W * 2 - 1) * aspect, 1 - (r.top + r.height / 2) / lvh * 2, r.width / lvh * 2 / 1.9, b]; }
    if (s.id === 0) return mobile ? [.03, -.06, .44, b] : [aspect * x, y, k * Math.min(1, aspect / 1.5), b];
    if (mobile && s.id === 1) return [.02, .33, Math.min(.56, aspect * 1.1), b];
    if (mobile) return [0, s.id === 7 ? .32 : .36, k * Math.min(.62, aspect * 1.02), b];
    return [aspect * x, y, k * Math.min(1, aspect / 1.55), b];
  };
  const turn = s => s.flat || s.id === 9 ? [0, 0] : [s.rot[0] + (s.spin || 0) * time + (s.sway || 0) * Math.sin(time * .5) + ptr.x / aspect * .16, s.rot[1] + (-ptr.y * .08)];
  const project = (p, [yaw, pit], [ox, oy, k]) => { const c = Math.cos(yaw), s = Math.sin(yaw), d = Math.cos(pit), e = Math.sin(pit); let x = c * p[0] + s * p[2], z = -s * p[0] + c * p[2], y = d * p[1] - e * z; z = e * p[1] + d * z; const q = CAM / (CAM - z * k); return [(x * k + ox) * q, (y * k + oy) * q, z]; };

  function tick(now) {
    requestAnimationFrame(tick); if (document.hidden || inside.open) return;
    const raw = Math.min(.25, (now - last) / 1000 || .016), dt = Math.min(.05, raw); last = now; if (!still) time += dt; intro = Math.min(1, intro + dt / 1.5);
    if (E && ++frames > 40) { slow = lerp(slow, raw > .024 ? 1 : 0, .05); if (slow > .75) { E.thin(); slow = 0; frames = 0; } }
    const sy = scrollY;

    // which two scenes are we between?
    let i = 0; for (let k = 1; k < els.length; k++) if (sy + H * .92 > tops[k][0]) i = k;
    let t = i ? clamp((sy + H * .92 - tops[i][0]) / (H * .62)) : 0;
    const A = els[i ? i - 1 : 0].s, B = els[i].s, t2 = ease(t), bg = A.bg.map((c, k) => lerp(c, B.bg[k], t2));
    const css = `rgb(${bg.map(c => Math.round(c * 255))})`;
    if (css !== tick.css) { tick.css = css; const st = document.documentElement.style, lum = bg[0] * .3 + bg[1] * .59 + bg[2] * .11; st.setProperty('--bg', css); st.backgroundColor = css; st.setProperty('--hud', lum > .42 ? '#0a1e3a' : '#fff'); st.setProperty('--spark', bg[0] > .9 && bg[2] < .5 ? '#fff' : '#ff4a1c'); }
    const past = sy > H * .5; if (past !== tick.past) { tick.past = past; document.body.classList.toggle('scrolled', past); }

    air = still ? .5 : .5 - .5 * Math.cos(time * 1.15);
    if (sy < H && !still) nameBreathes(time, air);
    const lp = clamp((sy - tops[learnEl][0]) / (tops[learnEl][1] - H)); if (A.id === 9 || B.id === 9) learn(lp);
    const arrive = B.id === 8 ? clamp((t - .8) / .2) : 0; poster.parentNode.style.opacity = E ? arrive.toFixed(2) : 1; if (B.id === 8) { inside.ready().catch(() => {}); if (arrive > 0) drawLens(time); }
    if (!E) return;
    E.f('u_air', air); E.f('u_prog', (lp * (REPOS.length - 1) + .6) / REPOS.length);

    ptr.x = lerp(ptr.x, ptr.tx, .1); ptr.y = lerp(ptr.y, ptr.ty, .1); ptr.on = lerp(ptr.on, ptr.live && !still ? 1 : 0, .08);
    const pA = pose(A), pB = pose(B), rA = turn(A), rB = turn(B), face = A.id === 1 || B.id === 1; P1 = pB[2] && B.id === 1 ? pB : pA;
    const look = (B.id === 1 && t > .3) || (A.id === 1 && B.id !== 1 && t < .6); if (brain && look !== netOn) { netOn = look; brain.postMessage({ run: look }); } if (fresh && face) { E.net(fresh); fresh = null; }
    E.i('u_A', A.id); E.i('u_B', B.id); E.f('u_mix', A === B ? 0 : t); E.f('u_time', time); E.f('u_intro', intro);
    E.v4('u_poseA', pA); E.v4('u_poseB', pB); E.v2('u_rotA', rA); E.v2('u_rotB', rB);
    E.v4('u_lowA', A.low); E.v4('u_hiA', A.hi); E.v4('u_lowB', B.low); E.v4('u_hiB', B.hi); E.f('u_cover', lerp(A.cover, B.cover, t2));
    E.v3('u_ptr', [ptr.x, ptr.y, ptr.on * (face ? .12 : 1)]);

    // on phones the text scrolls over the picture, so the picture steps back
    let dim = 1; if (mobile) { const [top] = tops[i], id = B.id; const inTxt = id === 0 || id === 1 ? 0 : clamp((sy - top - H * .12) / (H * .3)); dim = lerp(1, .2, inTxt);
      if (id === 1) { const y1 = $('#mind .col').getBoundingClientRect(), y2 = $('#about').getBoundingClientRect(); const over = (r) => clamp((-r.top - H * .02) / (H * .14)) * clamp((r.bottom - H * .35) / (H * .3)); dim = 1 - .8 * Math.max(over(y1), over(y2)); }
      if (B === SCENES['7b']) dim = .2; if (i && els[i].s.id === 1) dim = Math.max(dim, 1 - t); }
    if (B.id === 8) dim = (mobile ? 1 : dim) * (1 - arrive);
    if (mobile && B.id === 9) dim = 1;
    E.f('u_dim', dim);

    const sk = A.id === 2 || B.id === 2;
    if (sk) {
      const pick = B.id === 2 ? [pB, rB, t] : [pA, rA, 1 - t], vis = clamp(pick[2] * 2.5 - 1.5) * clamp(dim * 2.5 - 1.5);
      skills.forEach((s, n) => { const on = s.g === group; skW[n] = lerp(skW[n], on ? 1 : .12, .1); const [x, y, z] = project(s.p, pick[1], pick[0]); labels[n].style.transform = `translate(${((x / aspect + 1) / 2 * W).toFixed(1)}px,${((1 - y) / 2 * lvh).toFixed(1)}px) translate(-50%,-50%)`; labels[n].style.opacity = (on ? vis : 0).toFixed(2); });
      names.forEach(({ e, p }, g) => { const [x, y] = project(p, pick[1], pick[0]); e.style.transform = `translate(${((x / aspect + 1) / 2 * W).toFixed(1)}px,${((1 - y) / 2 * lvh).toFixed(1)}px) translate(-50%,-50%)`; e.style.opacity = g === group ? 0 : (vis * .8).toFixed(2); });
      E.fv('u_skillW', skW);
    } else if (tick.sk) $$('#labels span').forEach(l => l.style.opacity = 0);
    tick.sk = sk;
    gateNow = lerp(gateNow, gate, .07); E.f('u_gate', gateNow);
    E.draw(bg);
  }
  resize(); document.fonts.ready.then(measure); document.documentElement.classList.add('live'); requestAnimationFrame(tick);
}
