import { VOICE, FRAMES } from './voice.js';
import { createEngine, CAM, MAX_SKILLS, MAX_LINKS, BINS, ROWS } from './engine.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);

/* ---------- colour: the whole page travels along one spectrogram colour map ---------- */
const MAP = ['03051a', '35193e', '701f57', 'ad1759', 'e13342', 'f37651', 'f6b48f', 'faebdd'].map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255));
const rocket = v => { const x = clamp(v) * (MAP.length - 1), i = Math.min(MAP.length - 2, x | 0); return MAP[i].map((c, k) => lerp(c, MAP[i + 1][k], x - i)); };
const CREAM = [1, .93, .85], HOT = [1, .55, .30], ROSE = [.80, .16, .36], INK = [.13, .03, .16];
const c4 = (c, a) => [...c, a];
// shape id, background, low and high colour, cover (0 adds light, 1 paints ink), brightness, desktop pose, rotation
const SCENES = {
  0: { id: 0, bg: .02, low: c4([.62, .12, .36], .75), hi: c4([1, .74, .48], 1), cover: .25, pose: [0, -.5, 1, 1], rot: [0, .36], name: '[my voice, slightly nervous]' },
  9: { id: 9, bg: .05, low: c4([.50, .13, .34], .55), hi: c4([1, .74, .50], 1), cover: .3, pose: [0, -.40, 1, 1], rot: [0, 0], name: '[typing, for 937 days]' },
  1: { id: 1, bg: .1, low: c4([.50, .14, .36], .7), hi: c4([1, .88, .72], 1), cover: .5, pose: [.5, -.03, .96, 1], rot: [-.22, .02], sway: .16, name: '[sound waves, holding a pose]' },
  2: { id: 2, bg: .2, low: c4([.72, .30, .50], .35), hi: c4([1, .78, .55], .9), cover: .1, pose: [.47, 0, .8, .8], rot: [0, .15], spin: .07, name: '[skills murmuring in groups]' },
  3: { id: 3, bg: .27, low: c4([.80, .36, .55], .3), hi: c4([1, .80, .58], .85), cover: .75, pose: [0, 0, 1, .8], rot: [0, 0], name: '[three projects, talking over each other]' },
  4: { id: 4, bg: .33, low: c4([.95, .50, .62], .5), hi: c4([1, .86, .62], 1), cover: .3, pose: [.5, 0, .82, .8], rot: [-.55, .16], sway: .12, name: '[a gate clanks shut on 2 of 15 actions]' },
  5: { id: 5, bg: .38, low: c4([.96, .50, .60], .6), hi: c4([1, .92, .70], 1), cover: .4, pose: [.5, -.02, .88, 1], rot: [0, .2], name: '[14,316 payments, jingling]' },
  6: { id: 6, bg: .44, low: c4([.98, .48, .52], .5), hi: c4([1, .94, .80], 1), cover: .35, pose: [.5, 0, .86, .8], rot: [0, .2], spin: .1, name: '[tutor clears its throat]' },
  7: { id: 7, bg: .78, low: c4([.45, .04, .24], .55), hi: c4(INK, 1), cover: 1, pose: [.5, -.05, .68, .95], rot: [.5, .62], spin: .06, name: '[something breaks, then gets fixed]' },
  '7b': { id: 7, bg: .87, low: c4([.60, .10, .28], .4), hi: c4(INK, 1), cover: 1, pose: [.6, -.12, .55, .85], rot: [1.3, .95], spin: .06, name: '[pages turning]' },
  8: { id: 8, bg: 1, low: c4([.20, .03, .17], .95), hi: c4([.20, .03, .17], .95), cover: 1, pose: [.5, -.06, 1, 1], rot: [0, 0], flat: 1, name: '[pause. your turn]' },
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

const PROJ = [['Bank Support Agent', ['LangGraph', 'RAG', 'SQLite', 'FastAPI', 'Streamlit', 'pytest', 'GitHub Actions']], ['Expense Tracker', ['pytest', 'GitHub Actions', 'MCP', 'PostgreSQL']], ['Voice Tutor', ['Streamlit', 'Pydantic', 'LangChain', 'Whisper', 'Text-to-speech']]];
const TO = ['LangGraph', 'RAG', 'SQLite', 'FastAPI', 'Streamlit', 'pytest', 'GitHub Actions', 'MCP', 'PostgreSQL', 'Pydantic', 'LangChain', 'Whisper', 'Text-to-speech'];
const targets = ['bank', 'expense', 'tutor'];
let head = -1;
TO.forEach(t => { const li = document.createElement('li'); li.textContent = t; $('#to').append(li); });
const fromB = PROJ.map(([n], i) => {
  const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = n; li.append(b); $('#from').append(li);
  b.onpointerenter = b.onfocus = () => setHead(i); b.onpointerleave = b.onblur = () => setHead(-1);
  b.onclick = () => $('#' + targets[i]).scrollIntoView(); return b;
});
const toL = [...$('#to').children], links = PROJ.flatMap(([, l], i) => l.map(t => [i, TO.indexOf(t)]));
function setHead(h) { head = h; fromB.forEach((b, i) => b.classList.toggle('faded', h >= 0 && i !== h)); toL.forEach((e, j) => e.classList.toggle('faded', h >= 0 && !links.some(l => l[0] === h && l[1] === j))); }

const KERNELS = { 'Vertical edges': [-1, 0, 1, -2, 0, 2, -1, 0, 1], 'Horizontal edges': [-1, -2, -1, 0, 0, 0, 1, 2, 1], 'All edges': [-1, -1, -1, -1, 8, -1, -1, -1, -1], 'Emboss': [-2, -1, 0, -1, 1, 1, 0, 1, 2], 'No filter': [0, 0, 0, 0, 1, 0, 0, 0, 0] };
let sweep = 1, kernel = KERNELS['Vertical edges']; const kNow = Float32Array.from(kernel);
const table = (el, v) => { el.innerHTML = [0, 3, 6].map(r => '<tr>' + [0, 1, 2].map(c => `<td>${v[r + c]}</td>`).join('') + '</tr>').join(''); };
table($('#patch'), Array(9).fill(0)); table($('#weights'), kernel); const cells = [...$('#patch').querySelectorAll('td')];
Object.entries(KERNELS).forEach(([n, k], i) => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = n; b.setAttribute('aria-pressed', !i);
  b.onclick = () => { kernel = k; table($('#weights'), k); [...$('#kernels').children].forEach(x => x.setAttribute('aria-pressed', x === b)); lastCell = ''; if (!still) sweep = 0; }; $('#kernels').append(b);
});

/* ---------- every public repository, by creation date ---------- */
const REPOS = `2024-06-08 Fake news detection|2024-06-10 House price prediction|2024-06-15 Loan risk prediction|2024-06-26 Cats and dogs classifier|2024-06-29 Digit classification|2024-07-03 Next word prediction|2024-07-06 Face mask detection|2024-07-17 Film review sentiment|2024-07-22 IPL score prediction|2024-07-23 Flipkart review sentiment|2024-08-02 Calories burnt prediction|2024-08-03 Medical insurance prices|2024-08-06 Volume control by hand|2024-08-10 Hate speech detection with BERT|2024-08-15 Text summarizer|2024-08-18 Car counter|2024-09-17 Amazon review sentiment|2024-09-24 Toxic comment classifier|2024-12-05 Government scheme summaries|2025-01-21 Manufacturing predictions|2025-01-25 Travel planner|2025-02-04 Loyal customer analysis|2025-02-08 Hiring assistant chatbot|2025-02-09 Task extraction pipeline|2025-02-11 AI blog generator|2025-02-23 Financial data extraction|2025-03-04 Deep research agent|2025-05-21 YouTube chatbot with RAG|2025-06-12 AI agent for websites|2025-06-14 Career pathway recommender|2025-06-14 Parent query assistant|2025-06-21 Trader behaviour analysis|2025-07-14 Reddit persona generator|2025-07-16 Aave credit scoring|2025-07-26 Wallet risk scoring|2025-07-28 Ad brand AI suite|2025-08-01 GitHub talent analyzer|2025-11-18 Code for AI testing|2026-09-04 Git journey|2026-10-04 Voice tutor, first version|2026-10-13 Voice-based Python tutor|2026-11-07 Agentic AI learning log|2026-11-18 Expense tracker MCP server|2026-12-24 Bank support agent|2027-01-01 This website`.split('|').map(r => ({ day: Math.round((Date.parse(r.slice(0, 10)) - Date.parse('2024-06-08')) / 864e5), name: r.slice(11) }));
const MILES = { 'Fake news detection': 'The first one. Logistic regression on news articles.', 'Cats and dogs classifier': 'A convolutional network, 18 days in.', 'Film review sentiment': 'An LSTM that reads film reviews.', 'Hate speech detection with BERT': 'A fine-tuned transformer, two months in.', 'Deep research agent': 'A LangGraph agent that searches the web.', 'YouTube chatbot with RAG': 'Answers that come from retrieved sources.', 'Voice-based Python tutor': 'Speech in, speech out, with my university team.', 'Expense tracker MCP server': 'Tools for Claude, with measured precision and recall.', 'Bank support agent': 'Eleven tools, 29 test conversations and a safety gate.', 'This website': 'WebGL, sound and my own voice. Still going.' };
$('#total').textContent = REPOS.length; let repoAt = -1;
$('#milelist').innerHTML = REPOS.filter(r => MILES[r.name]).map(r => `<li>Day ${r.day}: ${r.name}. ${MILES[r.name]}</li>`).join('');
function learn(p) {
  const x = clamp(p) * (REPOS.length - 1), i = Math.floor(x), n = REPOS[Math.min(REPOS.length - 1, i + 1)];
  $('#day').textContent = Math.round(lerp(REPOS[i].day, n.day, x - i));
  if (i !== repoAt) { repoAt = i; $('#repo').textContent = REPOS[i].name; $('#count').textContent = i + 1; let m = i; while (!MILES[REPOS[m].name]) m--; $('#mile').textContent = m === i ? MILES[REPOS[m].name] : ''; }
}

let gate = 0;
$('#amt').oninput = e => { const v = +e.target.value, s = v >= 2000; gate = +s; $('#amtv').textContent = '$' + v.toLocaleString('en-US'); const m = s ? 'Rules pass, but it is $2,000 or more. The customer confirms, then a supervisor must approve it.' : 'Rules pass. The customer confirms, and it runs.'; if ($('#verdict').textContent !== m) $('#verdict').textContent = m; };

/* ---------- vacancy matcher: plain keywords, nothing leaves the page ---------- */
const HAVE = { Python: 'python', SQL: 'sql', JavaScript: 'javascript|js', LangGraph: 'langgraph', LangChain: 'langchain', 'AI agents': 'ai agents?|agentic|llm agents?|agents', 'Tool calling': 'tool[- ](?:calling|use)|function calling', MCP: 'mcp|model context protocol', 'Prompt engineering': 'prompt(?:ing| engineering)?s?', 'Structured outputs': 'structured outputs?', Guardrails: 'guardrails?', LLMs: 'llms?|large language models?|gen(?:erative )?ai', RAG: 'rag|retrieval[- ]augmented(?: generation)?', Embeddings: 'embeddings?', 'Vector search': 'vector (?:search|databases?|dbs?|stores?)|faiss', 'LLM evaluation': 'evals?|evaluation|evaluate', 'Speech recognition': 'asr|speech[- ](?:recognition|to[- ]text)|stt|whisper', 'Text-to-speech': 'tts|text[- ]to[- ]speech|speech synthesis', 'Machine learning': 'machine learning|ml', 'Deep learning': 'deep learning|neural networks?', Transformers: 'transformers?|bert', 'scikit-learn': 'scikit[- ]learn|sklearn', TensorFlow: 'tensorflow|keras', 'Hugging Face': 'hugging ?face', Pandas: 'pandas', NumPy: 'numpy', FastAPI: 'fastapi', 'REST APIs': 'rest(?:ful)?(?: apis?)?|apis?', PostgreSQL: 'postgres(?:ql)?', SQLite: 'sqlite', Pydantic: 'pydantic', 'Automated testing': 'pytest|unit tests?|automated tests?|testing', Git: 'git|github', 'CI/CD': 'ci ?/ ?cd|ci|github actions|continuous integration', Streamlit: 'streamlit', English: 'english' };
const LACK = { PyTorch: 'pytorch', AWS: 'aws|amazon web services', Azure: 'azure', GCP: 'gcp|google cloud', Kubernetes: 'kubernetes|k8s', Terraform: 'terraform', Java: 'java', 'C++': 'c\\+\\+', 'C#': 'c#|\\.net', Go: 'golang', Rust: 'rust', Scala: 'scala', TypeScript: 'typescript', React: 'react', 'Node.js': 'node(?:\\.?js)?', Spark: 'spark|pyspark', Databricks: 'databricks', Snowflake: 'snowflake', Airflow: 'airflow', Kafka: 'kafka', MLflow: 'mlflow', dbt: 'dbt', 'Fine-tuning': 'fine[- ]?tun(?:e|ing)|lora', Dutch: 'dutch|nederlands', LlamaIndex: 'llama ?index', Docker: 'docker' };
const find = (d, t) => Object.keys(d).filter(k => new RegExp(`(?<![\\w+#.-])(?:${d[k]})(?![\\w+#])`, 'i').test(t));
const EXAMPLE = 'Junior AI Engineer. You build LLM agents in Python with LangGraph or LangChain, connect them to our APIs, and improve our RAG pipeline with better embeddings and evaluation. You write automated tests and work with Git and CI/CD. Experience with PostgreSQL, Docker and AWS is a plus. Good English is required.';
const chips = (a, no) => `<ul class="chips ${no ? 'no' : ''}">${a.map(x => `<li>${x}</li>`).join('')}</ul>`;
$('#match').onsubmit = e => {
  e.preventDefault(); const t = $('#jd').value, y = find(HAVE, t), n = find(LACK, t), r = $('#result');
  if (!t.trim()) { r.textContent = 'Paste a job description first, or use the example.'; return; }
  if (!y.length && !n.length) { r.textContent = 'I found no technical skills in that text. Try pasting the requirements section.'; return; }
  r.innerHTML = `<strong>${y.length} of ${y.length + n.length} skills match</strong>${y.length ? '<p>On my resume</p>' + chips(y) : ''}${n.length ? '<p>Not on my resume yet</p>' + chips(n, 1) : ''}`;
};
$('#demo').onclick = () => { $('#jd').value = EXAMPLE; $('#match').requestSubmit(); };

/* ---------- sound: synthetic speech until the visitor switches the microphone on ---------- */
const hist = new Uint8Array(BINS * ROWS), frame = new Float32Array(BINS); let mic = null, rowClock = 0;
const mine = Uint8Array.from(atob(VOICE), c => c.charCodeAt(0)), clip = new Audio('assets/hello.m4a'); clip.preload = 'none';
// my recording, looping quietly, or in step with the audio while it plays
function myVoice(t) {
  const playing = !clip.paused, x = playing ? clip.currentTime * 20 : (t * 11) % (FRAMES + 8), i = Math.floor(x), u = x - i, k = playing ? 1.15 : .9;
  for (let b = 0; b < BINS; b++) { const a0 = i < FRAMES ? mine[i * BINS + b] : 0, a1 = i + 1 < FRAMES ? mine[(i + 1) * BINS + b] : 0; frame[b] = clamp(lerp(a0, a1, u) / 255 * k + .02 * Math.random()); }
}
function listen() {
  mic.an.getByteFrequencyData(mic.buf); const top = mic.buf.length * .36;
  for (let k = 0; k < BINS; k++) { const p = Math.pow(k / BINS, 1.5) * top, i = p | 0; frame[k] = Math.pow(lerp(mic.buf[i], mic.buf[i + 1] || 0, p - i) / 255, 1.5) * 1.25; }
}
const sig = new Float32Array(2048); let humming = false;
function pitch() { // autocorrelation, for 80 to 500 Hz
  mic.an.getFloatTimeDomainData(sig); const sr = mic.ctx.sampleRate, n = 1024; let e = 0; for (let i = 0; i < n; i++) e += sig[i] * sig[i]; if (e / n < 6e-5) return 0;
  let best = 0, at = 0; for (let l = Math.floor(sr / 500); l < Math.min(1024, sr / 80); l++) { let c = 0, q = 0; for (let i = 0; i < n; i += 2) { c += sig[i] * sig[i + l]; q += sig[i + l] * sig[i + l]; } c /= Math.sqrt(e / 2 * q) + 1e-9; if (c > best + .01) { best = c; at = l; } } return best > .88 ? sr / at : 0;
}
async function toggleMic() {
  const b = $('#mic'), n = $('#micnote');
  if (mic) { humming = false; $('#hum').setAttribute('aria-pressed', false); $('#hum').textContent = 'Hum to scroll'; mic.stream.getTracks().forEach(t => t.stop()); mic.ctx.close(); mic = null; b.textContent = 'Use yours'; b.setAttribute('aria-pressed', false); n.textContent = 'Microphone off.'; return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } }), ctx = new AudioContext(), an = ctx.createAnalyser();
    an.fftSize = 2048; an.smoothingTimeConstant = .55; ctx.createMediaStreamSource(stream).connect(an);
    mic = { stream, ctx, an, buf: new Uint8Array(an.frequencyBinCount) }; b.textContent = 'Stop listening'; b.setAttribute('aria-pressed', true); n.textContent = 'Listening. Talk, hum or whistle. Nothing is recorded or sent.';
  } catch { n.textContent = 'The microphone is blocked or missing. You can allow it in your browser settings.'; $('#hum').textContent = 'Microphone blocked'; }
}
$('#mic').onclick = toggleMic;
$('#hum').onclick = async () => { if (humming || mic) { await toggleMic(); if (humming) return; } else { await toggleMic(); if (mic) { humming = true; $('#hum').setAttribute('aria-pressed', true); $('#hum').textContent = 'Hum a note'; } } };
$('#play').onclick = async () => { if (mic) await toggleMic(); clip.currentTime = 0; try { await clip.play(); $('#micnote').textContent = 'Playing: “Hello, I’m Sanket.”'; recognise(700); } catch { $('#micnote').textContent = 'Your browser could not play the recording.'; } };
clip.onended = () => { $('#micnote').textContent = 'The landscape is my voice as a spectrogram.'; };

/* ---------- the name: real guesses from Whisper models hearing my recording, worst to best ---------- */
const GUESSES = [['Sancaid', 67], ['Sun Kitt', 50], ['Sunkit', 33], ['Sankit', 17], ['Sanket', 0]], words = [];
const fit = b => innerWidth < 821 && b > 100 ? (b > 120 ? 114 : 88) : b;
function setWord(el, text, base) { el.innerHTML = [...text].map(c => c === ' ' ? '<i class="gap"></i>' : `<span>${c}</span>`).join(''); const k = words.findIndex(w => w.root === el), w = { root: el, base, el: [...el.querySelectorAll('span')] }; w.v = w.el.map(() => k < 0 ? 0 : -30); w.el.forEach(e => e.style.fontStretch = fit(base) + '%'); k < 0 ? words.push(w) : words[k] = w; }
const wide = t => t.replace(' ', '').length > 6 ? 114 : 140; let asr = 0;
function recognise(wait = 500) {
  const run = ++asr, root = document.documentElement; root.classList.add('learning');
  GUESSES.forEach(([t, e], i) => setTimeout(() => {
    if (run !== asr) return; setWord($('#guess'), t, wide(t));
    $('#score').textContent = e ? `Attempt ${i + 1}. The speech model hears “${t}”. ${e}% of the letters are wrong.` : 'Got it. All five are real guesses by Whisper models, sorted from worst to best.';
    if (!e) root.classList.remove('learning');
  }, i ? wait + i * 950 : 0));
}
setWord($('#guess'), 'Sanket', 140); setWord($('#sur'), 'Choudhary', 88);
if (!still) recognise();
function breathe() {
  words.forEach(({ base, el, v }) => {
    const e = el.map((_, i) => { const a = Math.floor(i / el.length * 88) + 3; let s = 0; for (let k = 0; k < 10; k++) s += frame[a + k]; return s / 10; }), mean = e.reduce((a, b) => a + b) / e.length;
    el.forEach((s, i) => { v[i] += ((e[i] - mean) * 105 - v[i]) * .14; s.style.fontStretch = clamp(fit(base) - 6 + v[i], 50, 150).toFixed(1) + '%'; });
  });
}

/* ---------- main loop ---------- */
const img = new Image(); img.src = 'assets/portrait.webp';
let lastCell = '', E = null;
const poster = $('#poster');
Promise.all([img.decode(), poster.decode()]).then(start).catch(err => console.error('The 3D layer could not start', err));

function start() {
  const cv = $('#gl'), small = innerWidth < 821; E = createEngine(cv, img, poster, small);
  const els = $$('[data-scene]').map(el => ({ el, s: SCENES[el.dataset.scene] }));
  let W, H, lvh, aspect, mobile, tops = [], max = 1, dpr;
  const measure = () => { tops = els.map(({ el }) => { const r = el.getBoundingClientRect(); return [r.top + scrollY, r.height]; }); max = document.documentElement.scrollHeight - innerHeight; };
  const resize = () => { const w = cv.clientWidth, h = cv.clientHeight; if (w !== W || h !== lvh) { W = w; lvh = h; aspect = W / lvh; mobile = W < 821; dpr = Math.min(devicePixelRatio || 1, mobile ? 2 : 1.6); E?.resize(W, lvh, dpr); } H = innerHeight; measure(); };
  addEventListener('resize', resize); new ResizeObserver(measure).observe(document.body);

  const skW = new Float32Array(MAX_SKILLS), lkW = new Float32Array(MAX_LINKS), lk = new Float32Array(MAX_LINKS * 4);
  if (E) { const a = new Float32Array(MAX_SKILLS * 3); skills.forEach((s, i) => a.set(s.p, i * 3)); E.v3v('u_skill', a); E.i('u_nSkill', skills.length); E.f('u_nDots', REPOS.length); }
  const learnEl = els.findIndex(x => x.s.id === 9); let level = 0, held = 0, tone = 0;
  const ptr = { x: 0, y: 0, tx: 0, ty: 0, on: 0, live: false, at: -9 }; let lens = [.4, .4], gateNow = 0, intro = still ? 1 : 0, time = 0, last = 0, slow = 0, frames = 0, lastDom = '';
  const move = e => { ptr.tx = (e.clientX / W * 2 - 1) * aspect; ptr.ty = 1 - e.clientY / lvh * 2; ptr.live = true; ptr.at = time; };
  addEventListener('pointermove', move, { passive: true }); document.addEventListener('pointerleave', () => { ptr.live = false; });
  addEventListener('touchend', () => { ptr.live = false; }, { passive: true });

  const pose = (s, sp) => {
    let [x, y, k, b] = s.pose;
    if (s.id === 9) return [0, mobile ? -.42 : y, 1, b];
    if (s.id === 8) { const r = poster.getBoundingClientRect(); return [((r.left + r.width / 2) / W * 2 - 1) * aspect, 1 - (r.top + r.height / 2) / lvh * 2, r.width / lvh * 2 / 1.9, b]; }
    if (s.id === 3) return [0, 0, 1, mobile ? .45 : b];
    if (s.id === 0) return [0, mobile ? -.34 : y, mobile ? Math.max(.62, aspect * .9) : Math.max(1, aspect / 1.9), b];
    if (mobile && s.id === 1) return [0, .32, Math.min(.56, aspect * .92), b];
    if (mobile) return [0, s.id === 7 ? .32 : .36, k * Math.min(.62, aspect * 1.02), b];
    return [aspect * x, y, k * Math.min(1, aspect / 1.55), b];
  };
  const turn = s => s.flat || s.id === 9 ? [0, 0] : [s.rot[0] + (s.spin || 0) * time + (s.sway || 0) * Math.sin(time * .5) + ptr.x / aspect * .16, s.rot[1] + (s.id === 0 || s.id === 3 ? 0 : -ptr.y * .08)];
  const project = (p, [yaw, pit], [ox, oy, k]) => { const c = Math.cos(yaw), s = Math.sin(yaw), d = Math.cos(pit), e = Math.sin(pit); let x = c * p[0] + s * p[2], z = -s * p[0] + c * p[2], y = d * p[1] - e * z; z = e * p[1] + d * z; const q = CAM / (CAM - z * k); return [(x * k + ox) * q, (y * k + oy) * q, z]; };

  function tick(now) {
    requestAnimationFrame(tick); if (document.hidden) return;
    const raw = Math.min(.25, (now - last) / 1000 || .016), dt = Math.min(.05, raw); last = now; if (!still) time += dt; intro = Math.min(1, intro + dt / 1.5);
    if (E && ++frames > 40) { slow = lerp(slow, raw > .024 ? 1 : 0, .05); if (slow > .75) { E.thin(); slow = 0; frames = 0; } }
    const sy = scrollY;

    // which two scenes are we between?
    let i = 0; for (let k = 1; k < els.length; k++) if (sy + H * .92 > tops[k][0]) i = k;
    let t = i ? clamp((sy + H * .92 - tops[i][0]) / (H * .62)) : 0;
    const A = els[i ? i - 1 : 0].s, B = els[i].s, t2 = ease(t), bgv = lerp(A.bg, B.bg, t2), bg = rocket(bgv);
    const cur = t > .5 ? B : A, dom = cur.name + '|' + (bgv > .6) + (sy > H * .5);
    const css = `rgb(${bg.map(c => Math.round(c * 255))})`; 
    if (css !== tick.css) { tick.css = css; document.documentElement.style.setProperty('--bg', css); document.documentElement.style.backgroundColor = css; }
    if (dom !== lastDom) { lastDom = dom; $('#layer').textContent = cur.name; document.documentElement.style.setProperty('--hud', bgv > .6 ? '#1d0b24' : '#fff3e8'); document.body.classList.toggle('scrolled', sy > H * .5); }
    if (sy < H * 1.2) $('#input').style.setProperty('--veil', clamp(1 - sy / (H * .3)).toFixed(2));
    $('#pin').style.top = clamp(sy / max) * 100 + '%';

    // sound
    const hears = A.id === 0 || A.id === 6 || B.id === 6 || mic || !clip.paused;
    if (hears && (!still || mic || !rowClock)) {
      if (still && !mic) { for (let r = 0; r < ROWS; r++) { myVoice(r * .11); for (let k = 0; k < BINS; k++) hist[r * BINS + k] = clamp(frame[k]) * 255; } rowClock = 1; E?.audio(hist); }
      else {
        mic ? listen() : myVoice(time); rowClock += dt * 20; while (rowClock >= 1) { rowClock--; hist.copyWithin(BINS, 0, BINS * (ROWS - 1)); }
        for (let k = 0; k < BINS; k++) hist[k] = clamp(frame[k]) * 255; E?.audio(hist);
        if (sy < H * .8 && !still) breathe();
      }
    }
    let lv = 0; if (mic || !clip.paused) { for (let k = 0; k < BINS; k++) lv += frame[k]; lv = clamp(lv / BINS * 3.5); } level = lerp(level, lv, .2);
    // hold a note and the page moves; a higher note moves it faster
    if (humming && mic) {
      if (frames % 2 === 0) { const f = pitch(); tone = f ? (tone ? lerp(tone, f, .35) : f) : 0; held = f ? held + dt * 2 : 0; const txt = tone ? `${Math.round(tone / 2) * 2} Hz` : 'Hum a note'; if ($('#hum').textContent !== txt) $('#hum').textContent = txt; }
      if (held > .2 && tone) scrollBy({ top: lerp(260, 1500, clamp((tone - 90) / 310)) * dt, behavior: 'instant' });
    }
    const lp = clamp((sy - tops[learnEl][0]) / (tops[learnEl][1] - H)); if (A.id === 9 || B.id === 9) learn(lp);
    const arrive = B.id === 8 ? clamp((t - .8) / .2) : 0; poster.parentNode.style.opacity = E ? arrive.toFixed(2) : 1;
    if (!E) return;
    E.f('u_level', level); E.f('u_prog', (lp * (REPOS.length - 1) + .6) / REPOS.length);

    ptr.x = lerp(ptr.x, ptr.tx, .1); ptr.y = lerp(ptr.y, ptr.ty, .1); ptr.on = lerp(ptr.on, ptr.live && !still ? 1 : 0, .08);
    const pA = pose(A), pB = pose(B), rA = turn(A), rB = turn(B), face = A.id === 1 || B.id === 1;
    E.i('u_A', A.id); E.i('u_B', B.id); E.f('u_mix', A === B ? 0 : t); E.f('u_time', time); E.f('u_intro', intro); E.f('u_rowShift', still ? 0 : rowClock);
    E.v4('u_poseA', pA); E.v4('u_poseB', pB); E.v2('u_rotA', rA); E.v2('u_rotB', rB);
    E.v4('u_lowA', A.low); E.v4('u_hiA', A.hi); E.v4('u_lowB', B.low); E.v4('u_hiB', B.hi); E.f('u_cover', lerp(A.cover, B.cover, t2));
    E.v3('u_ptr', [ptr.x, ptr.y, ptr.on * (face || A.id === 3 || B.id === 3 ? .25 : 1)]);

    // on phones the text scrolls over the picture, so the picture steps back
    let dim = 1; if (mobile) { const [top] = tops[i], id = B.id; const inTxt = id === 0 || id === 3 ? 0 : id === 1 ? 0 : clamp((sy - top - H * .12) / (H * .3)); dim = lerp(1, .2, inTxt);
      if (id === 1) { const y1 = $('#about .col').getBoundingClientRect(), y2 = $('#kernelbox').getBoundingClientRect(); const over = (r) => clamp((-r.top - H * .12) / (H * .3)) * clamp((r.bottom - H * .35) / (H * .3)); dim = 1 - .8 * Math.max(over(y1), over(y2)); }
      if (B === SCENES['7b']) dim = .2; if (i && els[i].s.id === 1) dim = Math.max(dim, 1 - t); }
    if (B.id === 8) dim = (mobile ? 1 : dim) * (1 - arrive);
    if (mobile && B.id === 9) dim = 1;
    E.f('u_dim', dim);

    if (face) {
      for (let k = 0; k < 9; k++) kNow[k] = lerp(kNow[k], kernel[k] * (kernel[4] === 8 ? .5 : 1), .12); E.fv('u_kernel', kNow);
      const k = els.findIndex(x => x.s.id === 1), p = clamp((sy - tops[k][0]) / tops[k][1]); sweep = Math.min(1, sweep + dt / 1.6); E.f('u_scan', sweep < 1 ? ease(sweep) * 1.14 : clamp((p - .16) / .3) * 1.14);
      // pointer to image space, or a slow wander when there is no pointer
      const P = A.id === 1 && B.id !== 1 ? pA : pB, q = .9; let u = ((ptr.x - P[0]) / P[2] / 1.9) * q + .5, v = -((ptr.y - P[1]) / P[2] / 1.9) * q + .5;
      if (!ptr.live || u < .05 || u > .95 || v < .05 || v > .95) { u = .47 + .17 * Math.sin(time * .7); v = .42 + .2 * Math.sin(time * .47 + 1); }
      lens = [lerp(lens[0], u, .12), lerp(lens[1], v, .12)]; E.v2('u_lens', lens);
      const key = Math.round(lens[0] * 150) + ',' + Math.round(lens[1] * 150);
      if (key !== lastCell && frames % 4 === 0) { lastCell = key; let o = 0; for (let n = 0; n < 9; n++) { const px = E.pixel(lens[0] + (n % 3 - 1) * 2 / 300, lens[1] + ((n / 3 | 0) - 1) * 2 / 300); cells[n].textContent = px; o += px * kernel[n]; } $('#out').textContent = o; }
    }
    const sk = A.id === 2 || B.id === 2;
    if (sk) {
      const pick = B.id === 2 ? [pB, rB, t] : [pA, rA, 1 - t], vis = clamp(pick[2] * 2.5 - 1.5) * clamp(dim * 2.5 - 1.5);
      skills.forEach((s, n) => { const on = s.g === group; skW[n] = lerp(skW[n], on ? 1 : .12, .1); const [x, y, z] = project(s.p, pick[1], pick[0]); labels[n].style.transform = `translate(${((x / aspect + 1) / 2 * W).toFixed(1)}px,${((1 - y) / 2 * lvh).toFixed(1)}px) translate(-50%,-50%)`; labels[n].style.opacity = (on ? vis : 0).toFixed(2); });
      names.forEach(({ e, p }, g) => { const [x, y] = project(p, pick[1], pick[0]); e.style.transform = `translate(${((x / aspect + 1) / 2 * W).toFixed(1)}px,${((1 - y) / 2 * lvh).toFixed(1)}px) translate(-50%,-50%)`; e.style.opacity = g === group ? 0 : (vis * .8).toFixed(2); });
      E.fv('u_skillW', skW);
    } else if (tick.sk) $$('#labels span').forEach(l => l.style.opacity = 0);
    tick.sk = sk;
    if (A.id === 3 || B.id === 3) {
      const fx = fromB.map(b => b.getBoundingClientRect()), tx = toL.map(b => b.getBoundingClientRect()), wx = x => (x / W * 2 - 1) * aspect, wy = y => 1 - y / lvh * 2;
      links.forEach(([a, b], n) => { lk.set([wx(fx[a].right), wy(fx[a].top + fx[a].height / 2), wx(tx[b].left + 6), wy(tx[b].top + tx[b].height / 2)], n * 4); const auto = head < 0 ? .55 + .45 * Math.sin(time * .9 - a * 2.1) : +(head === a); lkW[n] = lerp(lkW[n], auto, .1); });
      E.v4v('u_link', lk); E.fv('u_linkW', lkW);
    }
    gateNow = lerp(gateNow, gate, .07); E.f('u_gate', gateNow);
    E.draw(bg);
  }
  resize(); document.fonts.ready.then(measure); document.documentElement.classList.add('live'); requestAnimationFrame(tick);
}
