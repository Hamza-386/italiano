{
const $ = s => document.querySelector(s), app = $('#app');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const DAY = 864e5, GAPS = [0, 1, 2, 4, 8, 16, 30];
const today = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

/* ---------- الحفظ ---------- */
const KEY = 'parla-v1';
let S = { cards: {}, done: {}, days: {}, part: {}, set: { name: '', country: 0, rate: 0.85, ts: 0 } };
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.cards) S = { ...S, ...o, set: { ...S.set, ...o.set } }; } catch {}
let ref = null, saveT = 0, busy = false;
function merge(o) {
  if (!o) return;
  for (const k in o.cards || {}) if (!S.cards[k] || S.cards[k].ts < o.cards[k].ts) S.cards[k] = { ...o.cards[k] };
  for (const k in o.done || {}) S.done[k] ||= o.done[k];
  for (const k in o.days || {}) S.days[k] = Math.max(S.days[k] || 0, o.days[k]);
  for (const k in o.part || {}) if (!S.done[k] && o.part[k].ts > (S.part[k]?.ts || 0)) S.part[k] = o.part[k];
  if (o.set && o.set.ts > S.set.ts) S.set = { ...S.set, ...o.set };
}
const local = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
function save() { local(); if (ref) { clearTimeout(saveT); saveT = setTimeout(push, 1500); } }
async function push() {
  if (busy) { saveT = setTimeout(push, 1500); return; }
  busy = true;
  try {
    const snap = await ref.get();           // دمج ما حُفظ من جهاز آخر قبل الكتابة
    if (snap.metadata?.fromCache) { saveT = setTimeout(push, 15000); return; }
    if (snap.exists) merge(snap.data());
    local(); await ref.set(JSON.parse(JSON.stringify(S)));
  } catch {} finally { busy = false; }
}

/* ---------- المحتوى ---------- */
const fill = p => {
  const c = COUNTRIES[S.set.country] || COUNTRIES[0];
  const f = s => s && s.replaceAll('{name}', S.set.name || 'Karim').replaceAll('{fromPr}', c[2]).replaceAll('{from}', c[1]).replaceAll('{country}', c[0]);
  return { ...p, it: f(p.it), pr: f(p.pr), ar: f(p.ar) };
};
const card = id => { const [l, i] = id.split('.'); return fill({ ...LESSONS.find(x => x.id === l).p[i], id }); };
const valid = id => { const [l, i] = id.split('.'); return LESSONS.find(x => x.id === l)?.p[i]; };
const due = () => Object.keys(S.cards).filter(k => valid(k) && S.cards[k].due <= Date.now()).sort((a, b) => S.cards[a].due - S.cards[b].due);
function grade(id, ok) {
  const c = S.cards[id] || { box: 0 }, box = ok ? Math.min(c.box + 1, GAPS.length - 1) : 0;
  S.cards[id] = { box, due: Date.now() + (ok ? GAPS[box] * DAY - 36e5 * 4 : 6e5), ts: Date.now() };
  S.days[today()] = (S.days[today()] || 0) + 1; save();
}

// نسخة التقدّم ملف يختاره المستخدم: لا نقبل منه إلا ما نعرف شكله
function clean(o) {
  const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, num = x => Number.isFinite(x) && x >= 0, pickIf = (x, f) => Object.fromEntries(Object.entries(obj(x)).filter(([k, v]) => f(k, v)));
  if (!o || o.app !== KEY || !o.cards) return null;
  const les = k => LESSONS.some(l => l.id === k), s = obj(o.set);
  return {
    cards: pickIf(o.cards, (k, c) => /^l\d+\.\d+$/.test(k) && valid(k) && c && Number.isInteger(c.box) && c.box >= 0 && c.box < GAPS.length && num(c.due) && num(c.ts)),
    done: pickIf(o.done, (k, v) => les(k) && num(v)), days: pickIf(o.days, (k, v) => /^\d+-\d+-\d+$/.test(k) && num(v)),
    part: pickIf(o.part, (k, v) => les(k) && v && Number.isInteger(v.i) && v.i > 0 && num(v.ts) && num(v.n) && Array.isArray(v.again) && v.again.every(x => typeof x === 'string' && x.startsWith(k + '.') && valid(x))),
    set: typeof s.name === 'string' && COUNTRIES[s.country] && [.7, .85, 1].includes(s.rate) && num(s.ts) ? { name: s.name.slice(0, 30), country: s.country, rate: s.rate, ts: s.ts } : null
  };
}

/* ---------- الصوت ---------- */
const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1);
let voice = null, tts = null, warned = false, utter = null;
const diag = { sound: 'لم يُجرَّب', mic: 'لم يُجرَّب', log: [] };
const synth = window.speechSynthesis;
const pick = () => { const v = (synth?.getVoices() || []).filter(x => /^it([-_]|$)/i.test(x.lang)); voice = v.find(x => /natural|google/i.test(x.name)) || v[0] || null; };
pick(); synth?.addEventListener?.('voiceschanged', pick);
function say(text, slow) {
  stopMic();
  const rate = slow ? 0.55 : S.set.rate;
  if (!voice) pick();
  if (!voice && tts) { tts.speak(text, { language: 'it', rate: Math.max(0.7, rate) }).catch(e => { if (!['stopped', 'replaced', 'aborted'].includes(e?.code)) toast('تعذّر تشغيل الصوت الآن. جرّب مرة أخرى.'); }); return; }
  if (!synth) return toast('هذا المتصفح لا يدعم النطق. ' + OPEN);
  if (!voice && !warned) { warned = true; toast('لا يوجد صوت إيطالي هنا. ' + OPEN); }
  // Safari: إلغاء ثم نطق في اللحظة نفسها قد يُسقط الجملة، والمتغيّر يجب أن يبقى محفوظًا حتى تنتهي
  const u = utter = new SpeechSynthesisUtterance(text);
  u.lang = 'it-IT'; if (voice) u.voice = voice; u.rate = rate;
  let begun = false;
  u.onstart = () => { begun = true; diag.sound = 'يعمل'; };
  u.onerror = e => { if (utter !== u || /cancel|interrupt/.test(e.error)) return; begun = true; diag.sound = 'خطأ: ' + e.error; toast('تعذّر تشغيل الصوت. اضغط «استمع» مرة أخرى.'); };
  const start = () => { if (utter !== u) return; synth.resume(); synth.speak(u); setTimeout(() => { if (utter === u && !begun && !synth.speaking) { diag.sound = 'لم يبدأ النطق'; toast('لم يبدأ الصوت. أغلق الصفحة وافتحها من جديد في Safari.'); } }, 3000); };
  if (synth.speaking || synth.pending) { synth.cancel(); setTimeout(() => settled(start, 4000), 80); } else settled(start, 4000);
}
function quiet() { utter = null; if (synth?.speaking || synth?.pending) synth.cancel(); tts?.stop?.(); }

/* ---------- الميكروفون ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const mic = !!SR; let rec = null;
// خلل في Safari منذ iOS 27 (webkit.org/b/321436): قطع التسجيل بـ stop أو abort يجعل كل تسجيل بعده أصمّ حتى يُغلق Safari.
// وبدء تسجيل جديد قبل انتهاء القديم يقطعه أيضًا. لا ينتهي التسجيل وحده إلا بعد كلام ثم سكوت.
// لذلك على iPhone لا نقطعه أبدًا: يبقى في ghost حتى ينتهي، أو نكمل به نفسه إن لم يسمع شيئًا بعد.
let ghost = null;
function settled(fn, ms, late = fn) {
  const g = ghost; if (!g || !g.heard || g.slow) return fn();
  let done = false; const go = f => { if (done) return; done = true; clearTimeout(t); f(); };
  const t = setTimeout(() => { g.slow = true; go(late); }, ms);
  g.after = () => go(fn);
}
// والتسجيل يعمل بعد عبارة منطوقة قصيرة تنتهي قبله مباشرة
function cue(fn) {
  if (!synth) return fn();
  const u = utter = new SpeechSynthesisUtterance('Prego, tocca a te'); u.lang = 'it-IT'; if (voice) u.voice = voice;
  let done = false; const go = () => { if (done) return; done = true; clearTimeout(t); fn(); };
  const t = setTimeout(() => { if (utter === u) synth.cancel(); go(); }, 4000);
  u.onend = u.onerror = go;
  setTimeout(() => { if (utter === u) { synth.resume(); synth.speak(u); } }, 80);
}
function stopMic() { if (rec) { const r = rec; rec = null; if (!ios) { try { r.abort(); } catch {} } else if (r.live) ghost = r; } document.querySelectorAll('[data-t]').forEach(b => { b.classList.remove('on'); b.textContent = b.dataset.t; delete b.dataset.t; }); }
const MICERR = {
  'not-allowed': 'لم يُسمح بالميكروفون. اسمح به لهذا الموقع من إعدادات Safari، أو استعمل خانة الكتابة.',
  'service-not-allowed': 'خدمة الكلام متوقفة. فعّل الإملاء: الإعدادات ← عام ← لوحة المفاتيح ← تمكين الإملاء. أو استعمل خانة الكتابة.',
  'audio-capture': 'لم أصل إلى الميكروفون. أغلق أي تطبيق يستعمله وأعد المحاولة.',
  'no-speech': 'لم أسمع شيئًا. اقترب من الميكروفون وأعد المحاولة.',
  network: 'التعرّف على الصوت يحتاج إلى الإنترنت.'
};
function listen(btn, cb, target) {
  if (rec) { if (ios) rec.done(); else try { rec.stop(); } catch {} return; }
  quiet();
  if (ghost && (!ghost.heard || ghost.slow)) return ghost.adopt(btn, cb, target);
  const r = rec = new SR(); let got = null, failed = false, begun = false, t = 0;
  // Safari على iPhone قد لا يرسل نتيجة نهائية: نأخذ النتائج المؤقتة ونوقف بعد الصمت
  r.lang = 'it-IT'; r.maxAlternatives = 5; r.interimResults = true; r.continuous = false;
  btn.dataset.t = btn.textContent; btn.textContent = 'لحظة…';
  const finish = () => { if (rec !== r) return; clearTimeout(t); stopMic(); if (got) { diag.mic = 'يعمل'; cb(got); } else if (!failed) { diag.mic = 'لم يصل كلام'; toast(ios ? 'لم يصلني صوتك. إذا تكلّمت فعلًا، أغلق Safari تمامًا ثم افتحه من جديد.' : MICERR['no-speech']); } };
  r.done = () => { if (!got) failed = true; finish(); };
  // سجل الفحص: متى حدث كل شيء في آخر التسجيلات، بالثواني
  const t0 = Date.now(), trail = [], log = k => { trail.push(k + ' ' + ((Date.now() - t0) / 1000).toFixed(1)); };
  diag.log.push(trail); if (diag.log.length > 6) diag.log.shift();
  for (const k of ['start', 'speechstart', 'audioend', 'end']) r.addEventListener?.(k, () => log(k));
  r.adopt = (b, c, t2) => { ghost = null; rec = r; btn = b; cb = c; target = t2; got = null; failed = false; log('again'); b.dataset.t ||= b.textContent; b.textContent = 'تكلّم الآن'; b.classList.add('on'); halt(10000); };
  const halt = ms => { clearTimeout(t); t = setTimeout(() => { if (rec !== r) return; if (ios) return finish(); try { r.stop(); } catch {} setTimeout(finish, got ? 150 : 1200); }, ms); };
  r.onstart = () => { begun = true; if (rec !== r) return; btn.textContent = 'تكلّم الآن'; btn.classList.add('on'); halt(10000); };
  r.onresult = e => {
    if (!r.heard) { r.heard = true; log('result'); }
    if (rec !== r) return;
    const parts = Array.from(e.results);
    got = parts.length === 1 ? Array.from(parts[0]).map(a => a.transcript) : [parts.map(x => x[0].transcript).join(' ')];
    got = got.filter(x => x.trim()); if (!got.length) { got = null; return; }
    // الجملة اكتملت: لا ننتظر. ناقصة: نترك وقتًا للتفكير
    if (target && best(target, got).score >= .99) return finish();
    halt(parts.at(-1).isFinal ? 600 : target ? 1300 : 1100);
  };
  r.onerror = e => { log(e.error); if (rec !== r || e.error === 'aborted') return; failed = true; diag.mic = 'خطأ: ' + e.error; toast(MICERR[e.error] || 'توقّف الميكروفون. أعد المحاولة أو استعمل خانة الكتابة.'); setTimeout(finish, 400); };
  r.onend = () => { r.live = false; if (ghost === r) ghost = null; r.after?.(); finish(); };
  const begin = () => {
    if (rec !== r) return;
    try { r.start(); r.live = true; } catch (e) { failed = true; diag.mic = 'خطأ: ' + e.name; finish(); toast('لم يبدأ الميكروفون. استعمل خانة الكتابة.'); return; }
    t = setTimeout(() => { if (rec === r && !begun) { failed = true; diag.mic = 'لم يبدأ'; finish(); toast('لم يبدأ الميكروفون. استعمل خانة الكتابة تحت الجملة.'); } }, 15000);
  };
  if (ios) settled(() => { if (rec === r) cue(begin); }, 8000, () => { if (rec === r) ghost.adopt(btn, cb, target); }); else begin();
}
const NUM = { 1: 'uno', 2: 'due', 3: 'tre', 4: 'quattro', 5: 'cinque', 6: 'sei', 7: 'sette', 8: 'otto', 9: 'nove', 10: 'dieci', 11: 'undici', 12: 'dodici', 13: 'tredici', 15: 'quindici', 20: 'venti', 30: 'trenta', 40: 'quaranta', 50: 'cinquanta', 60: 'sessanta', 70: 'settanta', 80: 'ottanta', 90: 'novanta', 100: 'cento' };
NUM[14] = 'quattordici'; NUM[16] = 'sedici'; NUM[17] = 'diciassette'; NUM[18] = 'diciotto'; NUM[19] = 'diciannove';
for (let t = 20; t < 100; t += 10) for (let u = 1; u < 10; u++) NUM[t + u] = (u === 1 || u === 8 ? NUM[t].slice(0, -1) : NUM[t]) + NUM[u];
// المتصفح يكتب الأسعار والساعات أرقامًا: 2,50 € و 3:30
const words = s => s.toLowerCase().replace(/quant['’]\s*è/g, 'quanto è').replace(/buon[ao]? (giorno|sera|notte)/g, (x, w) => (w === 'giorno' ? 'buon' : 'buona') + w)
  .replace(/€\s*(\d+)[,.](\d\d)\b/g, '$1 euro e $2').replace(/€\s*(\d+)/g, '$1 euro').replace(/(\d+)[,.](\d\d)\s*(?:€|euro)/g, '$1 euro e $2')
  .replace(/(\d+)[:.]30\b/g, '$1 e mezza').replace(/(\d+)[:.]00\b/g, '$1').replace(/€/g, ' euro ')
  .replace(/\d+/g, n => ' ' + (NUM[n] || (n.length < 10 && [...n].every(d => NUM[d]) ? [...n].map(d => NUM[d]).join(' ') : n)) + ' ')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
// أطول تتابع مشترك بين ما قيل والمطلوب
const VAL = Object.fromEntries(Object.entries(NUM).map(([n, w]) => [w, n]));
// أرقام كتبها المتصفح ملتصقة: 152030 بدل 15 20 30
function unglue(a, said) {
  const v = a.map(w => VAL[w]);
  return said.replace(/\d{3,}/g, n => { for (let i = 0; i < v.length; i++) for (let j = i, t = ''; j < v.length && v[j]; j++) if ((t += v[j]) === n && j > i) return v.slice(i, j + 1).join(' '); return n; });
}
const same = (x, y) => x === y || (y === 'uno' && (x === 'un' || x === 'una'));   // قد يكتب «1 caffè»
function match(target, said) {
  const a = words(target), b = words(unglue(a, said)), m = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) m[i][j] = same(a[i], b[j]) ? 1 + m[i + 1][j + 1] : Math.max(m[i + 1][j], m[i][j + 1]);
  const hit = []; let i = 0, j = 0;
  while (i < a.length && j < b.length) if (same(a[i], b[j])) { hit.push(i); i++; j++; } else if (m[i + 1][j] >= m[i][j + 1]) i++; else j++;
  // المتصفح لا يعرف كتابة الأسماء العربية: يكفي أن يُقال شيء مكان الاسم
  const name = words(S.set.name || ''); if (b.length >= a.length) a.forEach((w, k) => { if (name.includes(w) && !hit.includes(k)) hit.push(k); });
  return { said, score: a.length ? hit.length / a.length : 0, html: a.map((w, k) => `<span class="${hit.includes(k) ? 'hit' : 'miss'}">${esc(w)}</span>`).join(' ') };
}
const best = (t, alts) => alts.map(x => match(t, x)).sort((a, b) => b.score - a.score)[0];
const heard = r => r ? `<div><p class="it" style="font-size:24px">${r.html}</p><p class="soft sm">${r.score >= .99 ? 'ممتاز، مفهوم تمامًا' : r.score >= .7 ? 'جيد، سيفهمك الإيطالي' : 'أعد الكلمات المسطّرة'} — سمعتُ: <span class="it">${esc(r.said)}</span></p></div>` : '';

/* ---------- الواجهة ---------- */
let V = { tab: 'home', q: '', grp: 0, a: 0, b: 0 };   // ما يظهر على الشاشة
let run = null, dlg = null, chat = null, sample = null, tt = 0;
const toast = m => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 5000); };
const btn = (act, label, cls = '', arg = '') => `<button type="button" data-a="${act}" data-v="${esc(arg)}" class="${cls}">${label}</button>`;
const typed = () => `<details class="typ"${V.typ || !mic ? ' open' : ''}><summary>${mic ? 'الميكروفون لا يعمل؟ اكتب الجملة' : 'اكتب الجملة'}</summary><form id="tf" class="line"><input id="ti" lang="it" dir="ltr" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="اكتب الجملة بالإيطالية" placeholder="Scrivi qui"><button>صحّح</button></form></details>`;
const notSafari = ios && (navigator.standalone || /CriOS|FxiOS|EdgiOS|GSA|FBAN|FBAV|Instagram|WhatsApp|Line|Telegram/i.test(ua) || !/Safari/.test(ua));
const OPEN = ios ? 'انسخ رابط الموقع وافتحه في Safari.' : 'افتح الموقع في تطبيق Chrome.';
const jumal = n => n === 1 ? 'جملة واحدة' : n === 2 ? 'جملتين' : n % 100 >= 3 && n % 100 <= 10 ? `${n} جمل` : `${n} جملة`;
const hear = t => btn('say', 'استمع', 'hear', t) + btn('slow', 'ببطء', '', t);
const TABS = [['home', 'الدروس'], ['talk', 'حوارات'], ['book', 'الجمل'], ['sos', 'طوارئ']];
const PARENT = { run: 'home', set: 'home', snd: 'home', dlg: 'talk', chat: 'talk', marco: 'talk', build: 'book' }, FOCUS = ['run', 'dlg', 'chat'];
const head = (t, back, label = 'رجوع') => `<div class="row top"><h1>${t}</h1>${btn('tab', label, '', back)}</div>`;
const foot = b => `<div class="foot"><div>${b}</div></div>`;
const seg = on => `<div class="seg">${[['book', 'ابحث عن جملة'], ['build', 'ركّب جملة']].map(([k, t]) => `<button type="button" data-a="tab" data-v="${k}" aria-pressed="${k === on}">${t}</button>`).join('')}</div>`;

function tile(i, on) {
  const b = on ? '#1b3fa8' : '#c9d5f6', y = on ? '#ffd426' : '#eef2fd', g = on ? '#2f8f5b' : '#dbe4fa', k = i % 4;
  const petal = [
    `<path d="M50 50C30 30 35 12 50 6 65 12 70 30 50 50Z" fill="${b}"/>`,
    `<path d="M50 50C36 40 26 26 26 10 40 14 48 28 50 50Z" fill="${g}"/><circle cx="50" cy="16" r="7" fill="${b}"/>`,
    `<path d="M50 50 38 22 50 4 62 22Z" fill="${b}"/><path d="M50 34 45 22 50 13 55 22Z" fill="${y}"/>`,
    `<path d="M50 44C34 34 40 16 50 16S66 34 50 44Z" fill="${g}"/><path d="M30 6Q50 22 70 6" fill="none" stroke="${b}" stroke-width="5"/>`][k];
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#fff"/>${[[0, 0], [100, 0], [0, 100], [100, 100]].map(([x, z]) => `<circle cx="${x}" cy="${z}" r="24" fill="${b}"/><circle cx="${x}" cy="${z}" r="13" fill="${y}"/>`).join('')}${[0, 90, 180, 270].map(r => `<g transform="rotate(${r} 50 50)">${petal}</g>`).join('')}<circle cx="50" cy="50" r="19" fill="${y}" stroke="${b}" stroke-width="3"/><text x="50" y="58" text-anchor="middle" font-size="23" font-weight="800" fill="#10204f">${i + 1}</text></svg>`;
}

const views = {
home() {
  const n = LESSONS.findIndex(l => !S.done[l.id]), cur = LESSONS[n], at = cur && part(cur), d = due().length, ok = LESSONS.filter(l => S.done[l.id]).length;
  return `<section class="w stack"><div class="row top"><h1>تكلّم إيطالي</h1>${btn('tab', 'الإعدادات', '', 'set')}</div>
  ${notSafari || !synth ? `<div class="note"><p>${ios ? 'الصوت والميكروفون يعملان في تطبيق Safari. انسخ الرابط، ثم افتح Safari والصقه في الأعلى.' : 'هذا المتصفح لا يدعم النطق. انسخ الرابط وافتحه في تطبيق Chrome.'}</p>${btn('link', 'انسخ الرابط')}</div>` : ''}
  <div class="today">${cur ? `<p>الدرس ${n + 1} من ${LESSONS.length}</p><h2>${cur.t}</h2><p>${at ? where(cur, at) : cur.s}</p>${btn('lesson', at ? 'تابع الدرس' : 'ابدأ الدرس', 'go', n)}` : `<h2>أنهيت كل الدروس</h2><p>راجع الجمل كل يوم حتى لا تنساها.</p>${btn('tab', 'اذهب إلى الحوارات', 'go', 'talk')}`}</div>
  ${d ? `<button type="button" class="link" data-a="review"><span>راجع ${jumal(d)}<small>جمل تعلّمتها وحان وقت تذكّرها</small></span></button>` : ''}
  ${S.set.name ? '' : `<button type="button" class="link" data-a="tab" data-v="set"><span>اكتب اسمك وبلدك<small>لتكون الجمل عنك</small></span></button>`}
  <button type="button" class="link" data-a="tab" data-v="snd"><span>كيف تُقرأ الحروف<small>اضغط واسمع، عشر دقائق تكفي</small></span></button>
  <div class="row top sub"><h2>كل الدروس</h2><span class="soft sm">أنهيت ${ok} من ${LESSONS.length}</span></div>
  <div class="les">${LESSONS.map((l, i) => `<button type="button" data-a="lesson" data-v="${i}"><i class="th">${tile(i, S.done[l.id])}</i><span>${l.t}<small>${part(l) ? where(l, part(l)) : l.s}</small></span>${S.done[l.id] ? '<small class="tag">منجز</small>' : ''}</button>`).join('')}</div></section>`;
},
set() {
  return `<section class="w stack">${head('الإعدادات', 'home')}
  <label>اسمك بحروف لاتينية<input id="name" dir="ltr" maxlength="30" autocomplete="given-name" placeholder="Karim" value="${esc(S.set.name)}"></label>
  <label>بلدك<select id="country">${COUNTRIES.map((c, i) => `<option value="${i}"${i == S.set.country ? ' selected' : ''}>${c[0]}</option>`).join('')}</select></label>
  <label>سرعة الصوت<select id="rate">${[[.7, 'بطيئة'], [.85, 'متوسطة'], [1, 'طبيعية']].map(([v, t]) => `<option value="${v}"${v == S.set.rate ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
  <h2 class="sub">فحص الصوت والميكروفون</h2><div class="two">${btn('say', 'جرّب الصوت', 'hear', 'Ciao, come stai?')}${mic ? btn('test', 'جرّب الميكروفون') : ''}</div>
  ${ios ? '<p class="soft sm">لا تسمع شيئًا؟ أوقف الوضع الصامت وارفع الصوت.</p>' : ''}
  ${V.diag ? `<p class="sm">الصوت: <bdi>${esc(diag.sound)}</bdi><br>الصوت الإيطالي: <bdi>${esc(voice ? voice.name : tts ? 'Claude' : 'غير موجود')}</bdi><br>الميكروفون: <bdi>${mic ? esc(diag.mic) : 'هذا المتصفح لا يدعمه'}</bdi><br>${diag.log.map((x, i) => `<bdi dir="ltr">${i + 1}) ${esc(x.join(', '))}</bdi><br>`).join('')}<bdi dir="ltr">${esc(ua)}</bdi></p>` : btn('diag', 'أظهر نتيجة الفحص')}
  <h2 class="sub">نسخة من تقدّمك</h2><p class="soft sm">يُحفظ التقدّم في هذا المتصفح فقط. احفظ نسخة كل أسبوع في تطبيق «الملفات»، وإذا ضاع تقدّمك أو غيّرت الهاتف فاستعدها من هنا.</p>
  <div class="two">${btn('export', 'احفظ نسخة')}${btn('import', 'استعد نسخة')}</div><input id="file" type="file" hidden></section>`;
},
snd() {
  return `<section class="w stack">${head('كيف تُقرأ الحروف', 'home')}<p class="soft">الإيطالية تُنطق كما تُكتب تقريبًا. هذه هي الاستثناءات. اضغط لتسمع.</p>
  <div class="snd">${SOUNDS.map(s => `<button type="button" data-a="say" data-v="${s[2]}"><span><bdi>${s[0]}</bdi> = ${s[1]}</span><span class="it" style="justify-self:start">${s[2]}</span><small>${s[3]} — ${s[4]}</small></button>`).join('')}</div></section>`;
},
run() {
  const st = run.q[run.i];
  if (!st) return `<section class="w stack">${head(run.l ? 'أنهيت الجمل' : 'انتهت المراجعة', 'home', 'خروج')}${fresh()}<p>${run.l ? 'بقي حوار قصير تستعمل فيه هذه الجمل، وبه يكتمل الدرس.' : 'ستعود كل جملة في الوقت المناسب قبل أن تنساها.'}</p></section>${foot(run.l ? btn('dlg', 'ابدأ الحوار', 'go', LESSONS.indexOf(run.l)) : btn('tab', 'العودة إلى الدروس', 'go', 'home'))}`;
  const p = card(st.id), learn = st.k === 'learn', show = learn || run.show;
  return `<section class="w stack"><div class="row top"><h2 class="ttl">${run.l ? run.l.t : 'مراجعة'}</h2>${btn('tab', 'خروج', '', 'home')}</div>
  <div class="prog"><div class="bar" role="progressbar" aria-valuenow="${run.i}" aria-valuemax="${run.q.length}" aria-label="التقدّم"><i style="width:${run.i / run.q.length * 100}%"></i></div><span class="soft sm">${run.i + 1} من ${run.q.length}</span></div>${fresh()}
  <div class="card"><p class="ask">${learn ? 'اسمع ثم كرّر بصوت عالٍ' : show ? 'هذا هو الجواب' : 'كيف تقولها بالإيطالية؟'}</p>
  <p class="ar">${esc(p.ar)}</p>${show ? `<p class="it" lang="it">${esc(p.it)}</p><p class="pr">${esc(p.pr)}</p><div class="two">${hear(p.it)}</div>` : ''}
  ${mic ? btn('mic', run.res ? 'أعد المحاولة' : 'اضغط وتكلّم', 'blue') : ''}${heard(run.res)}
  ${show && p.note ? `<p class="soft sm">${p.note}</p>` : ''}</div>${typed()}</section>
  ${foot(learn ? btn('next', 'التالي', 'go') : show ? (run.res?.score >= .7 ? btn('ok', 'التالي', 'go') : btn('no', 'لم أعرفها') + btn('ok', 'عرفتها', 'go')) : btn('show', 'أظهر الجواب'))}`;
},
dlg() {
  const D = LESSONS[dlg.n].d, L = D.l.map(fill), cur = L[dlg.i];
  const say1 = m => `<div class="msg ${m.me ? 'me' : ''}"><span class="it" lang="it" style="font-size:19px">${esc(m.it)}</span><span class="soft sm">${esc(m.ar)}</span>${btn('say', 'استمع', '', m.it)}</div>`;
  if (!cur) return `<section class="w">${head('أحسنت، حوار كامل', 'home', 'خروج')}<div class="chat">${L.map(say1).join('')}</div></section>${foot(btn('dlg', 'أعده', '', dlg.n) + (dlg.n + 1 < LESSONS.length ? btn('lesson', 'الدرس التالي', 'go', dlg.n + 1) : btn('tab', 'العودة إلى الدروس', 'go', 'home')))}`;
  return `<section class="w"><div class="row top"><h2 class="ttl">${D.t}</h2>${btn('tab', 'خروج', '', 'talk')}</div>
  <div class="chat">${L.slice(0, dlg.i).map(say1).join('')}</div>
  <div class="card"><p class="ask">دورك، قل بالإيطالية:</p><p class="ar">${esc(cur.ar)}</p>${dlg.show ? `<p class="it" lang="it">${esc(cur.it)}</p><p class="pr">${esc(cur.pr)}</p><div class="two">${hear(cur.it)}</div>` : ''}
  ${mic ? btn('mic', dlg.res ? 'أعد المحاولة' : 'اضغط وتكلّم', 'blue') : ''}${heard(dlg.res)}</div>${typed()}</section>
  ${foot((dlg.show ? '' : btn('show', 'أظهر الجواب')) + (dlg.show || dlg.res ? btn('turn', 'التالي', 'go') : ''))}`;
},
talk() {
  return `<section class="w stack"><h1>حوارات</h1><p class="soft">اختر موقفًا. يكلّمك إيطالي وتردّ أنت.</p>
  <button type="button" class="link" data-a="tab" data-v="marco"><span>محادثة حرّة مع ماركو<small>قل ما تريد، ويصحّح أخطاءك بالعربية</small></span></button>
  <div class="les">${LESSONS.map((l, i) => `<button type="button" data-a="dlg" data-v="${i}"><i class="th">${tile(i, S.done[l.id])}</i><span>${l.d.t}<small>${l.t}</small></span></button>`).join('')}</div></section>`;
},
marco() {
  return `<section class="w stack">${head('محادثة مع ماركو', 'talk')}${ready() ? `<p class="soft">اختر موقفًا لتبدأ.</p><div class="les">${SCENES.map((x, i) => `<button type="button" data-a="chat" data-v="${i}"><span>${x[0]}</span></button>`).join('')}</div>${sample ? '' : btn('unkey', 'احذف المفتاح من هذا الجهاز')}` : hosted ? '<p>المحادثة غير متاحة الآن.</p>' : setup()}</section>`;
},
chat() {
  const last = chat.m.at(-1);
  return `<section class="w"><div class="row top"><h2>${SCENES[chat.s][0]}</h2>${btn('tab', 'خروج', '', 'marco')}</div>
  <div class="chat">${chat.m.map(m => m.me ? `<div class="msg me"><span class="it">${esc(m.it)}</span></div>` : `${m.fix ? `<p class="note">${esc(m.fix)}</p>` : ''}<div class="msg"><span class="it" lang="it" style="font-size:19px">${esc(m.it)}</span><span class="soft">${esc(m.pr)}</span><span class="sm">${esc(m.ar)}</span>${btn('say', 'استمع', '', m.it)}</div>`).join('')}${chat.wait ? '<p class="soft">ماركو يفكّر…</p>' : ''}</div>
  ${chat.err ? `<p class="note">${chat.err}</p>${btn('retry', 'أعد المحاولة', 'go')}` : ''}
  ${!chat.wait && last && !last.me ? `<h3>يمكنك أن تقول:</h3>${(last.tips || []).map(t => `<div class="ph"><div><span class="it">${esc(t.it)}</span><div class="soft sm">${esc(t.pr)} — ${esc(t.ar)}</div></div>${btn('say', 'استمع', '', t.it)}</div>`).join('')}
  <form id="cf" class="line" style="margin-top:14px">${mic ? btn('cmic', 'تكلّم', 'blue') : ''}<input id="ci" aria-label="جوابك" placeholder="اكتب بالإيطالية أو العربية" autocomplete="off" maxlength="400" value="${esc(chat.draft || '')}"><button class="go">أرسل</button></form>` : ''}</section>`;
},
build() {
  const g = BUILD[V.grp], a = g.a[V.a], b = g.b[V.b], s = sentence();
  const sel = (id, list, on) => `<select id="${id}">${list.map((x, i) => `<option value="${i}"${i === on ? ' selected' : ''}>${esc(x.ar)}</option>`).join('')}</select>`;
  return `<section class="w stack"><h1>الجمل</h1>${seg('build')}
  <label>ماذا تريد أن تقول؟<select id="grp">${BUILD.map((x, i) => `<option value="${i}"${i === V.grp ? ' selected' : ''}>${x.t}</option>`).join('')}</select></label>
  <div class="two"><label>البداية${sel('ba', g.a, V.a)}</label><label>التكملة${sel('bb', g.b, V.b)}</label></div>
  <div class="card"><p class="ar">${a.ar} ${b.ar}</p><p class="it" lang="it">${esc(s)}</p><p class="pr">${a.pr} ${b.pr}</p><div class="two">${hear(s)}</div>${mic ? btn('mic', V.res ? 'أعد المحاولة' : 'اضغط وتكلّم', 'blue') : ''}${heard(V.res)}</div>${btn('rnd', 'جملة أخرى', 'go')}${typed()}</section>`;
},
book() {
  return `<section class="w stack"><h1>الجمل</h1>${seg('book')}<input id="q" type="search" aria-label="بحث" placeholder="ابحث: إيجار، قطار، caffè" value="${esc(V.q)}"><div id="res" class="stack">${found()}</div></section>`;
},
sos() {
  return `<section class="w stack"><div class="card" style="background:#c8281e;color:#fff"><h1>اتصل بـ 112</h1><p>رقم الطوارئ في إيطاليا: مجاني، للشرطة والإسعاف والإطفاء. قل أولًا أين أنت. إذا لم يُجب: 118 للإسعاف و115 للإطفاء.</p><div class="row"><a href="tel:112" style="background:#fff;color:#a01c14;padding:10px 22px;border-radius:12px;font-weight:800;text-decoration:none">112</a></div></div>
  <div>${SOS.map(line).join('')}</div></section>`;
}};
const line = p => `<div class="ph"><div><div>${esc(p.ar)}</div><span class="it" lang="it">${esc(p.it)}</span><div class="soft sm">${esc(p.pr)}</div></div>${btn('say', 'استمع', '', p.it)}</div>`;
const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0655]/g, '').replace(/ة/g, 'ه');
function found() {
  const q = plain(V.q.trim());
  const all = q ? [...LESSONS, { t: 'أماكن', p: BUILD[1].b }, { t: 'طوارئ', p: SOS }] : LESSONS;
  const out = all.map(l => { const r = l.p.map(fill).filter(p => !q || plain([p.it, p.ar, l.t].join(' ')).includes(q)); return r.length ? `<details class="grp"${q ? ' open' : ''}><summary>${l.t}</summary>${r.map(line).join('')}</details>` : ''; }).join('');
  return out || '<p>لا توجد جملة بهذه الكلمة. جرّب كلمة أقصر أو مرادفًا.</p>';
}
const sentence = () => { const g = BUILD[V.grp], a = g.a[V.a].it; return `${a} ${g.b[V.b].it}${/dov'è/i.test(a) ? '?' : ''}`; };

let shown = '';
function draw() {
  stopMic();
  app.innerHTML = views[V.tab]();
  const t = PARENT[V.tab] || V.tab; $('#nav').hidden = FOCUS.includes(V.tab);
  $('#nav').innerHTML = TABS.map(([k, l]) => `<button type="button" data-a="tab" data-v="${k}"${k === t ? ' aria-current="page"' : ''}>${l}</button>`).join('');
  if (shown !== V.tab) { scrollTo(0, 0); shown = V.tab; }
}
const go = tab => { V.tab = tab; V.res = null; draw(); };

/* ---------- الدرس والحوار ---------- */
function queue(l) {
  const q = [];
  for (let i = 0; i < l.p.length; i += 3) {    // ثلاث جمل جديدة ثم استرجاعها فورًا
    const ids = l.p.slice(i, i + 3).map((_, k) => `${l.id}.${i + k}`);
    q.push(...ids.map(id => ({ k: 'learn', id })), ...ids.map(id => ({ k: 'recall', id })));
  }
  return q;
}
// مكان التوقف في الدرس: رقم البطاقة، والجمل التي طُلبت إعادتها. يُهمل إذا تغيّر عدد جمل الدرس
const total = l => l.p.length * 2;
const part = l => { const a = S.part[l.id]; return a && a.n === l.p.length && a.i <= total(l) + a.again.length ? a : null; };
const where = (l, a) => { const t = total(l) + a.again.length; return a.i >= t ? 'بقي الحوار فقط' : `وصلت إلى ${a.i + 1} من ${t}`; };
const fresh = () => run.back ? btn('fresh', 'ابدأ هذا الدرس من البداية') : '';
function keep() {
  if (!run.l) return;
  S.part[run.l.id] = { i: run.i, n: run.l.p.length, again: run.q.slice(total(run.l)).map(x => x.id), ts: Date.now() }; save();
}
function startLesson(n) {
  const l = LESSONS[n], a = part(l), q = queue(l);
  if (a) q.push(...a.again.map(id => ({ k: 'recall', id, again: true })));
  run = { l, q, i: a ? a.i : 0, back: !!a }; go('run'); auto();
}
const auto = () => { const s = run.q[run.i]; if (s?.k === 'learn') say(card(s.id).it); };
function step() { run.i++; run.res = null; run.show = false; run.back = false; keep(); draw(); auto(); }
function advance() {
  const L = LESSONS[dlg.n].d.l; let last = null;
  while (L[dlg.i] && !L[dlg.i].me) last = L[dlg.i++];
  const l = LESSONS[dlg.n];   // فتح الحوار وحده لا يُنجز الدرس: يجب أن تُراجع جمله أيضًا
  if (!L[dlg.i] && !S.done[l.id] && l.p.every((_, i) => S.cards[`${l.id}.${i}`])) { S.done[l.id] = Date.now(); save(); }
  if (!L[dlg.i] && part(l)?.i >= total(l)) { delete S.part[l.id]; save(); }
  dlg.show = false; dlg.res = null; go('dlg');
  if (last) say(fill(last).it);
  if (dlg.i > 1 && LESSONS[dlg.n].d.l[dlg.i]) app.querySelector('.card').scrollIntoView({ block: 'center' });
}

/* ---------- المحادثة الحرّة ---------- */
// بدون Claude: مفتاح Groq مجاني يكتبه المستخدم. يبقى في متصفحه ولا يدخل في الكود ولا في التقدّم المحفوظ.
const GK = 'parla-groq', hosted = !!window.claude?.use;
let key = ''; try { key = localStorage.getItem(GK) || ''; } catch {}
const ready = () => !!(sample || (!hosted && key));
async function groq(prompt) {
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, signal: AbortSignal.timeout(40000),
    body: JSON.stringify({ model: 'openai/gpt-oss-120b', reasoning_effort: 'low', response_format: { type: 'json_object' }, messages: [{ role: 'user', content: prompt }] })
  });
  if (!r.ok) throw { code: { 401: 'bad_key', 403: 'bad_key', 429: 'rate_limited', 404: 'no_model' }[r.status] };
  return JSON.parse((await r.json()).choices[0].message.content);
}
const VOICE = () => `أنت ماركو، إيطالي لطيف يساعدني على التحدث بالإيطالية. أنا مبتدئ تمامًا، ولغتي العربية، وأعيش في إيطاليا.
تكلّم معي بالإيطالية ببطء، بجملة أو جملتين قصيرتين جدًا (مستوى A1)، واختم دائمًا بسؤال بسيط. إذا أخطأت فصحّح لي باختصار بالعربية ثم أكمل الحوار. إذا تكلمت بالعربية فعلّمني كيف أقولها بالإيطالية واطلب مني تكرارها.
مثّل هذا الموقف: ${SCENES[V.scene || 0][0]}. ابدأ الآن.`;
const setup = () => `<p class="soft">اختر إحدى الطريقتين، وكلتاهما مجانية.</p>
  <details class="grp"><summary>بالصوت، في ChatGPT أو Gemini</summary><div class="stack in"><label>1. اختر الموقف<select id="scene">${SCENES.map((x, i) => `<option value="${i}"${i == (V.scene || 0) ? ' selected' : ''}>${x[0]}</option>`).join('')}</select></label>${btn('copy', '2. انسخ التعليمات', 'go')}<textarea id="vp" readonly hidden rows="6"></textarea><p>3. الصقها في التطبيق وشغّل المحادثة الصوتية.</p></div></details>
  <details class="grp"><summary>هنا في الموقع، بمفتاح Groq</summary><div class="stack in"><p>1. أنشئ حسابًا مجانيًا في <a href="https://console.groq.com/keys" target="_blank" rel="noopener">console.groq.com/keys</a></p><p>2. اضغط Create API Key وانسخ المفتاح.</p>
  <form id="kf" class="line"><input id="key" type="password" dir="ltr" autocomplete="off" aria-label="مفتاح Groq" placeholder="gsk_..."><button class="go">احفظ</button></form>
  <p class="soft sm">يبقى المفتاح على هذا الجهاز فقط. يُرسل كلامك إلى Groq، فلا تكتب معلومات خاصة، ولا تعطِ المفتاح لأحد.</p></div></details>`;
const SCENES = [['تعارف', 'a friendly neighbour meeting the learner for the first time'], ['في البار', 'a barista taking the order'], ['البحث عن غرفة', 'a landlord answering about a room to rent'], ['مقابلة عمل', 'a restaurant owner interviewing the learner for a job'], ['عند الطبيب', 'a doctor asking what is wrong'], ['في المكتب', 'a clerk at an Italian public office helping with documents']];
async function ask() {
  const c = chat; c.wait = true; c.err = ''; draw();
  const sys = `You are Marco, role-playing in Italian as ${SCENES[c.s][1]}, to help an absolute-beginner Arabic speaker living in Italy practise speaking.
Rules: reply with ONE or TWO very short A1 sentences in natural Italian, ending with a simple question. Stay in the scene. If the learner writes Arabic or is stuck, understand it, and put the Italian way to say it in "fix".
"fix": simple Modern Standard Arabic; correct only real mistakes in the learner's last message by giving the correct Italian sentence and a few words why. Ignore punctuation, capitals and accents (it may come from speech recognition). Empty string if it was fine.
"pr": pronunciation in Arabic letters using پ for p, ڤ for v, گ for hard g, shadda for double consonants.
"tips": 2 short, different replies the learner could say next, first person.
Answer with JSON only: {"it":"","pr":"","ar":"","fix":"","tips":[{"it":"","pr":"","ar":""}]}
Conversation so far:
${c.m.slice(-14).map(m => (m.me ? 'LEARNER: ' : 'MARCO: ') + m.it).join('\n') || '(none yet: open the scene with a greeting)'}`;
  try {
    const r = await (sample ? sample.json(sys, { modelTier: 'default', cache: false }) : groq(sys));
    if (typeof r?.it !== 'string') throw {};
    c.m.push({ it: r.it, pr: r.pr, ar: r.ar, fix: r.fix, tips: Array.isArray(r.tips) ? r.tips.slice(0, 3).filter(t => t?.it) : [] });
  } catch (e) { c.err = e?.code === 'not_granted' ? 'لم تسمح للصفحة باستعمال Claude، لذلك لا يمكن بدء المحادثة.' : e?.code === 'bad_key' ? 'المفتاح غير صحيح أو أُلغي. اخرج، احذف المفتاح، والصق مفتاحًا جديدًا.' : e?.code === 'no_model' ? 'خدمة Groq غيّرت النموذج المستعمل، ويجب تحديث التطبيق.' : e?.code === 'rate_limited' ? 'وصلت إلى حدّ الاستخدام الآن. جرّب بعد قليل، والحوارات الجاهزة تعمل دائمًا.' : 'لم يصل ردّ ماركو. أعد المحاولة.'; }
  c.wait = false;
  if (chat === c && V.tab === 'chat') { draw(); if (!c.err) say(c.m.at(-1).it); (app.querySelector('.msg:last-of-type') || app).scrollIntoView({ block: 'start' }); }
}
function send(t) { t = t.trim(); if (!t || chat.wait) return; chat.m.push({ me: true, it: t }); chat.draft = ''; ask(); }

/* ---------- التصحيح: من الميكروفون أو من خانة الكتابة ---------- */
const wanted = () => V.tab === 'build' ? sentence() : V.tab === 'dlg' ? fill(LESSONS[dlg.n].d.l[dlg.i]).it : card(run.q[run.i].id).it;
function check(alts) {
  const tab = V.tab, r = best(wanted(), alts), o = tab === 'build' ? V : tab === 'dlg' ? dlg : run;
  o.res = r; if (r.score >= .7) o.show = true; draw();
}
/* ---------- الأحداث ---------- */
const act = {
  tab: v => { quiet(); go(v); }, say: v => say(v), slow: v => say(v, true),
  lesson: v => startLesson(+v), review: () => { run = { l: null, i: 0, q: due().slice(0, 25).map(id => ({ k: 'recall', id })) }; go('run'); },
  fresh: () => { const n = LESSONS.indexOf(run.l); delete S.part[run.l.id]; save(); startLesson(n); scrollTo(0, 0); },
  export: () => {
    const a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify({ app: KEY, ...S })], { type: 'application/json' }));
    a.href = u; a.download = `italiano-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000);
    toast('اختر «تنزيل» إذا سألك Safari. ستجد النسخة في «الملفات» ← «التنزيلات».');
  },
  import: () => $('#file').click(),
  next: step, show: () => { const o = V.tab === 'dlg' ? dlg : run; o.show = true; draw(); say(V.tab === 'dlg' ? fill(LESSONS[dlg.n].d.l[dlg.i]).it : card(run.q[run.i].id).it); },
  ok: () => { const s = run.q[run.i]; if (!s.again) grade(s.id, true); step(); },
  no: () => { const s = run.q[run.i]; grade(s.id, false); run.q.push({ ...s, again: true }); step(); },
  dlg: v => { dlg = { n: +v, i: 0 }; advance(); }, turn: () => { dlg.i++; advance(); },
  mic: (v, el) => listen(el, check, wanted()),
  test: (v, el) => listen(el, a => { draw(); toast('سمعتُ: ' + a[0]); }),
  diag: () => { V.diag = true; draw(); },
  chat: v => { chat = { s: +v, m: [] }; go('chat'); ask(); }, retry: ask,
  cmic: (v, el) => listen(el, a => { const i = $('#ci'); i.value = chat.draft = a[0]; i.focus(); }),
  link: async () => { const u = location.origin + location.pathname; try { await navigator.clipboard.writeText(u); toast('نُسخ الرابط. افتح ' + (ios ? 'Safari' : 'Chrome') + ' والصقه.'); } catch { prompt('انسخ هذا الرابط:', u); } },
  unkey: () => { key = ''; try { localStorage.removeItem(GK); } catch {} draw(); toast('حُذف المفتاح'); },
  copy: async () => { try { await navigator.clipboard.writeText(VOICE()); toast('نُسخت. الصقها في ChatGPT أو Gemini.'); } catch { const t = $('#vp'); t.hidden = false; t.value = VOICE(); t.select(); toast('انسخ النص الظاهر يدويًا.'); } },
  rnd: () => { const g = BUILD[V.grp]; V.a = Math.random() * g.a.length | 0; V.b = Math.random() * g.b.length | 0; V.res = null; draw(); say(sentence()); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) act[b.dataset.a](b.dataset.v, b); });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'cf') send($('#ci').value);
  if (e.target.id === 'tf') { const v = $('#ti').value.trim(); if (v) { document.activeElement?.blur(); check([v]); } }
  if (e.target.id === 'kf') { const k = $('#key').value.trim(); if (!/^gsk_\w{20,}$/.test(k)) return toast('المفتاح يبدأ بـ gsk_ . انسخه كاملًا.'); key = k; try { localStorage.setItem(GK, k); } catch {} draw(); toast('حُفظ. اختر موقفًا وابدأ.'); } });
document.addEventListener('input', e => { if (e.target.id === 'q') { V.q = e.target.value; $('#res').innerHTML = found(); } if (e.target.id === 'ci') chat.draft = e.target.value; });
async function restore(f) {
  let o = null; try { o = f.size < 1e6 ? clean(JSON.parse(await f.text())) : null; } catch {}
  if (!o) return toast('هذا ليس ملف تقدّم صالحًا. اختر ملفًا يبدأ اسمه بـ italiano.');
  merge(o); save(); if (V.tab === 'set') draw();   // دمج يحتفظ بالأحدث: نسخة قديمة لا تمسح تقدّمًا جديدًا
  toast(`استُعيد التقدّم. الدروس المنجزة: ${LESSONS.filter(l => S.done[l.id]).length} من ${LESSONS.length}`);
}
document.addEventListener('change', e => {
  const { id, value } = e.target;
  if (id === 'file') { if (e.target.files[0]) restore(e.target.files[0]); e.target.value = ''; return; }
  if (id === 'grp' || id === 'ba' || id === 'bb') {
    if (id === 'grp') { V.grp = +value; V.a = V.b = 0; } else V[id[1]] = +value;
    V.res = null; draw(); return say(sentence());
  }
  if (id === 'scene') { V.scene = +value; return; }
  if (id === 'name') S.set.name = value.trim(); else if (id === 'country') S.set.country = +value; else if (id === 'rate') S.set.rate = +value; else return;
  S.set.ts = Date.now(); save(); toast('حُفظ');
});
document.addEventListener('toggle', e => { if (e.target.className === 'typ') V.typ = e.target.open; }, true);

/* ---------- التشغيل ---------- */
const hot = window.claude?.hot;
hot?.snapshot?.(() => JSON.parse(JSON.stringify({ V, dlg, chat: chat && { ...chat, wait: false }, run: run && { ...run, l: run.l?.id } })));
const boot = d => {
  if (d?.V && views[d.V.tab]) { V = d.V; dlg = d.dlg; chat = d.chat; run = d.run && { ...d.run, l: LESSONS.find(l => l.id === d.run.l) || null }; }
  draw();
};
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
const idle = () => { if (['home', 'talk', 'marco'].includes(V.tab) && !/INPUT|SELECT/.test(document.activeElement?.tagName)) draw(); };
if (window.claude?.use) {
  claude.use('tts').then(t => tts = t).catch(() => {});
  claude.use('sample').then(s => { sample = s; idle(); }).catch(() => {});
  Promise.all([claude.use('db'), claude.use('user')]).then(async ([db, user]) => {
    const id = db && user && await user.id(); if (!id) return;
    ref = db.doc(`data/users/${id}/progress`);
    const snap = await ref.get();
    if (snap.exists) { merge(snap.data()); local(); idle(); }
    if (Object.keys(S.cards).length) save();
  }).catch(() => {});
}
}
