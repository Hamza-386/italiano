{
const $ = s => document.querySelector(s), app = $('#app');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const DAY = 864e5, GAPS = [0, 1, 2, 4, 8, 16, 30];
const today = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

/* ---------- الحفظ ---------- */
const KEY = 'parla-v1';
let S = { cards: {}, done: {}, days: {}, set: { name: '', country: 0, rate: 0.85, ts: 0 } };
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.cards) S = { ...S, ...o, set: { ...S.set, ...o.set } }; } catch {}
let ref = null, saveT = 0, busy = false;
function merge(o) {
  if (!o) return;
  for (const k in o.cards || {}) if (!S.cards[k] || S.cards[k].ts < o.cards[k].ts) S.cards[k] = { ...o.cards[k] };
  for (const k in o.done || {}) S.done[k] ||= o.done[k];
  for (const k in o.days || {}) S.days[k] = Math.max(S.days[k] || 0, o.days[k]);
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
function streak() {
  let n = 0; const d = new Date();
  if (!S.days[today()]) d.setDate(d.getDate() - 1);
  while (S.days[today(+d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/* ---------- الصوت ---------- */
let voice = null, tts = null, warned = false, utter = null;
const diag = { sound: 'لم يُجرَّب', mic: 'لم يُجرَّب' };
const synth = window.speechSynthesis;
const pick = () => { const v = (synth?.getVoices() || []).filter(x => /^it([-_]|$)/i.test(x.lang)); voice = v.find(x => /natural|google/i.test(x.name)) || v[0] || null; };
pick(); synth?.addEventListener?.('voiceschanged', pick);
function say(text, slow) {
  stopMic();
  const rate = slow ? 0.55 : S.set.rate;
  if (!voice) pick();
  if (!voice && tts) { tts.speak(text, { language: 'it', rate: Math.max(0.7, rate) }).catch(e => { if (!['stopped', 'replaced', 'aborted'].includes(e?.code)) toast('تعذّر تشغيل الصوت الآن. جرّب مرة أخرى.'); }); return; }
  if (!synth) return toast('هذا المتصفح لا يدعم النطق. استخدم Chrome.');
  if (!voice && !warned) { warned = true; toast('لا يوجد صوت إيطالي على هذا الجهاز. جرّب متصفح Chrome، أو أضف اللغة الإيطالية من إعدادات الجهاز.'); }
  // Safari: إلغاء ثم نطق في اللحظة نفسها قد يُسقط الجملة، والمتغيّر يجب أن يبقى محفوظًا حتى تنتهي
  const u = utter = new SpeechSynthesisUtterance(text);
  u.lang = 'it-IT'; if (voice) u.voice = voice; u.rate = rate;
  let begun = false;
  u.onstart = () => { begun = true; diag.sound = 'يعمل'; };
  u.onerror = e => { if (utter !== u || /cancel|interrupt/.test(e.error)) return; begun = true; diag.sound = 'خطأ: ' + e.error; toast('تعذّر تشغيل الصوت. اضغط «استمع» مرة أخرى.'); };
  const start = () => { if (utter !== u) return; synth.resume(); synth.speak(u); setTimeout(() => { if (utter === u && !begun && !synth.speaking) { diag.sound = 'لم يبدأ النطق'; toast('لم يبدأ الصوت. أغلق الصفحة وافتحها من جديد في Safari.'); } }, 3000); };
  if (synth.speaking || synth.pending) { synth.cancel(); setTimeout(start, 80); } else start();
}
function quiet() { utter = null; if (synth?.speaking || synth?.pending) synth.cancel(); tts?.stop?.(); }

/* ---------- الميكروفون ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const mic = !!SR; let rec = null;
function stopMic() { if (rec) { const r = rec; rec = null; try { r.abort(); } catch {} } document.querySelectorAll('[data-t]').forEach(b => { b.classList.remove('on'); b.textContent = b.dataset.t; delete b.dataset.t; }); }
const MICERR = {
  'not-allowed': 'لم يُسمح بالميكروفون. اسمح به لهذا الموقع من إعدادات Safari، أو استعمل خانة الكتابة.',
  'service-not-allowed': 'خدمة الكلام متوقفة. فعّل الإملاء: الإعدادات ← عام ← لوحة المفاتيح ← تمكين الإملاء. أو استعمل خانة الكتابة.',
  'audio-capture': 'لم أصل إلى الميكروفون. أغلق أي تطبيق يستعمله وأعد المحاولة.',
  'no-speech': 'لم أسمع شيئًا. اقترب من الميكروفون وأعد المحاولة.',
  network: 'التعرّف على الصوت يحتاج إلى الإنترنت.'
};
function listen(btn, cb, target) {
  if (rec) { try { rec.stop(); } catch {} return; }
  quiet();
  const r = rec = new SR(); let got = null, failed = false, begun = false, t = 0;
  // Safari على iPhone قد لا يرسل نتيجة نهائية: نأخذ النتائج المؤقتة ونوقف بعد الصمت
  r.lang = 'it-IT'; r.maxAlternatives = 5; r.interimResults = true; r.continuous = false;
  btn.dataset.t = btn.textContent; btn.textContent = 'لحظة…';
  const finish = () => { if (rec !== r) return; clearTimeout(t); stopMic(); if (got) { diag.mic = 'يعمل'; cb(got); } else if (!failed) { diag.mic = 'لم يصل كلام'; toast(MICERR['no-speech']); } };
  const halt = ms => { clearTimeout(t); t = setTimeout(() => { if (rec !== r) return; try { r.stop(); } catch {} setTimeout(finish, got ? 150 : 1200); }, ms); };
  r.onstart = () => { begun = true; if (rec !== r) return; btn.textContent = 'تكلّم الآن'; btn.classList.add('on'); halt(10000); };
  r.onresult = e => {
    const parts = [...e.results];
    got = parts.length === 1 ? [...parts[0]].map(a => a.transcript) : [parts.map(x => x[0].transcript).join(' ')];
    got = got.filter(x => x.trim()); if (!got.length) { got = null; return; }
    // الجملة اكتملت: لا ننتظر. ناقصة: نترك وقتًا للتفكير
    if (target && best(target, got).score >= .99) return finish();
    halt(parts.at(-1).isFinal ? 600 : target ? 1300 : 1100);
  };
  r.onerror = e => { if (rec !== r || e.error === 'aborted') return; failed = true; diag.mic = 'خطأ: ' + e.error; toast(MICERR[e.error] || 'توقّف الميكروفون. أعد المحاولة أو استعمل خانة الكتابة.'); setTimeout(finish, 400); };
  r.onend = finish;
  try { r.start(); } catch (e) { failed = true; diag.mic = 'خطأ: ' + e.name; finish(); toast('لم يبدأ الميكروفون. استعمل خانة الكتابة.'); return; }
  t = setTimeout(() => { if (rec === r && !begun) { failed = true; diag.mic = 'لم يبدأ'; finish(); toast('لم يبدأ الميكروفون. استعمل خانة الكتابة تحت الجملة.'); } }, 15000);
}
const NUM = { 1: 'uno', 2: 'due', 3: 'tre', 4: 'quattro', 5: 'cinque', 6: 'sei', 7: 'sette', 8: 'otto', 9: 'nove', 10: 'dieci', 11: 'undici', 12: 'dodici', 13: 'tredici', 15: 'quindici', 20: 'venti', 30: 'trenta', 40: 'quaranta', 50: 'cinquanta', 60: 'sessanta', 70: 'settanta', 80: 'ottanta', 90: 'novanta', 100: 'cento' };
NUM[14] = 'quattordici'; NUM[16] = 'sedici'; NUM[17] = 'diciassette'; NUM[18] = 'diciotto'; NUM[19] = 'diciannove';
for (let t = 20; t < 100; t += 10) for (let u = 1; u < 10; u++) NUM[t + u] = (u === 1 || u === 8 ? NUM[t].slice(0, -1) : NUM[t]) + NUM[u];
// المتصفح يكتب الأسعار والساعات أرقامًا: 2,50 € و 3:30
const words = s => s.toLowerCase().replace(/quant['’]\s*è/g, 'quanto è')
  .replace(/€\s*(\d+)[,.](\d\d)\b/g, '$1 euro e $2').replace(/(\d+)[,.](\d\d)\s*(?:€|euro)/g, '$1 euro e $2')
  .replace(/(\d+)[:.]30\b/g, '$1 e mezza').replace(/(\d+)[:.]00\b/g, '$1').replace(/€/g, ' euro ')
  .replace(/\d+/g, n => ' ' + (NUM[n] || (n.length < 10 && [...n].every(d => NUM[d]) ? [...n].map(d => NUM[d]).join(' ') : n)) + ' ')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
// أطول تتابع مشترك بين ما قيل والمطلوب
function match(target, said) {
  const a = words(target), b = words(said), m = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) m[i][j] = a[i] === b[j] ? 1 + m[i + 1][j + 1] : Math.max(m[i + 1][j], m[i][j + 1]);
  const hit = []; let i = 0, j = 0;
  while (i < a.length && j < b.length) if (a[i] === b[j]) { hit.push(i); i++; j++; } else if (m[i + 1][j] >= m[i][j + 1]) i++; else j++;
  return { said, score: a.length ? hit.length / a.length : 0, html: a.map((w, k) => `<span class="${hit.includes(k) ? 'hit' : 'miss'}">${esc(w)}</span>`).join(' ') };
}
const best = (t, alts) => alts.map(x => match(t, x)).sort((a, b) => b.score - a.score)[0];
const heard = r => r ? `<div><p class="it" style="font-size:24px">${r.html}</p><p class="soft sm">${r.score >= .99 ? 'ممتاز، مفهوم تمامًا' : r.score >= .7 ? 'جيد، سيفهمك الإيطالي' : 'أعد الكلمات المسطّرة'} — سمعتُ: <span class="it">${esc(r.said)}</span></p></div>` : '';

/* ---------- الواجهة ---------- */
let V = { tab: 'home', q: '', grp: 0, a: 0, b: 0 };   // ما يظهر على الشاشة
let run = null, dlg = null, chat = null, sample = null, tt = 0;
const toast = m => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 5000); };
const btn = (act, label, cls = '', arg = '') => `<button type="button" data-a="${act}" data-v="${esc(arg)}" class="${cls}">${label}</button>`;
const typed = () => `<form id="tf" class="row" style="flex-wrap:nowrap;width:100%"><input id="ti" lang="it" dir="ltr" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="قلها بميكروفون لوحة المفاتيح أو اكتبها" placeholder="Scrivi o detta..."><button>صحّح</button></form><p class="soft sm">الميكروفون لا يعمل؟ اضغط على الخانة، اختر لوحة المفاتيح الإيطالية، ثم رمز الميكروفون فيها.</p>`;
const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1);
const notSafari = ios && (navigator.standalone || /CriOS|FxiOS|EdgiOS|GSA|FBAN|FBAV|Instagram|WhatsApp|Line|Telegram/i.test(ua) || !/Safari/.test(ua));
const jumal = n => n === 1 ? 'جملة واحدة' : n === 2 ? 'جملتين' : n % 100 >= 3 && n % 100 <= 10 ? `${n} جمل` : `${n} جملة`;
const hear = t => btn('say', 'استمع', 'blue', t) + btn('slow', 'ببطء', '', t);
const TABS = [['home', 'الدروس'], ['build', 'ركّب جملة'], ['talk', 'حوارات'], ['book', 'كل الجمل'], ['sos', 'طوارئ']];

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
  const n = LESSONS.findIndex(l => !S.done[l.id]), cur = n < 0 ? null : LESSONS[n], d = due().length, k = Object.values(S.cards).filter(c => c.box > 0).length, st = streak();
  return `<section class="hero"><div class="w"><h1>تكلّم إيطالي من اليوم الأول</h1>
  <p>اسمع، ردّد، ثم قلها من الذاكرة. كل درس تنهيه يلوّن بلاطة في الجدار.</p>
  <div class="wall">${LESSONS.map((l, i) => `<button type="button" data-a="lesson" data-v="${i}" class="${i === n ? 'next' : ''}" aria-label="الدرس ${i + 1}: ${l.t}${S.done[l.id] ? ' (منجز)' : ''}">${tile(i, S.done[l.id])}</button>`).join('')}</div>
  ${notSafari ? '<p class="note">افتح هذا الرابط في تطبيق Safari نفسه. الميكروفون قد لا يعمل في المتصفحات الأخرى أو من أيقونة الشاشة الرئيسية.</p>' : ''}
  <div class="row">${cur ? btn('lesson', `ابدأ: ${cur.t}`, 'go', n) : ''}${d ? btn('review', `راجع ${jumal(d)}`, cur ? '' : 'go') : ''}</div>
  <p class="sm">${k ? `تقول من الذاكرة ${jumal(k)}` : 'لم تحفظ جملًا بعد'}${st ? `، وأيام متتالية: ${st}` : ''}</p></div></section>
  <section class="w stack"><div><h2>خطة أسبوعين</h2><p class="soft">درس جديد كل يوم مع المراجعة، ثم استعمل جملة واحدة منه مع شخص حقيقي في نفس اليوم.</p></div>
  <div class="les">${LESSONS.map((l, i) => `<button type="button" data-a="lesson" data-v="${i}" class="${S.done[l.id] ? 'done' : ''}"><i class="th">${tile(i, S.done[l.id])}</i><span>${l.t}<small>${l.s}</small></span><small class="tag">${S.done[l.id] ? 'منجز' : jumal(l.p.length)}</small></button>`).join('')}</div>
  <div><h2>لتكون الجمل عنك</h2><div class="row" style="margin-top:10px"><label>اسمك بحروف لاتينية<input id="name" dir="ltr" maxlength="30" autocomplete="given-name" placeholder="Karim" value="${esc(S.set.name)}"></label>
  <label>بلدك<select id="country">${COUNTRIES.map((c, i) => `<option value="${i}"${i == S.set.country ? ' selected' : ''}>${c[0]}</option>`).join('')}</select></label>
  <label>سرعة الصوت<select id="rate">${[[.7, 'بطيئة'], [.85, 'متوسطة'], [1, 'طبيعية']].map(([v, t]) => `<option value="${v}"${v == S.set.rate ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div></div>
  <div class="card"><h2>افحص الصوت والميكروفون</h2><div class="row">${btn('say', 'جرّب الصوت', 'blue', 'Ciao, come stai?')}${mic ? btn('test', 'جرّب الميكروفون', 'blue') : ''}${btn('diag', 'أظهر النتيجة')}</div>
  ${V.diag ? `<p class="sm">الصوت: <bdi>${esc(diag.sound)}</bdi><br>الصوت الإيطالي: <bdi>${esc(voice ? voice.name : tts ? 'Claude' : 'غير موجود')}</bdi><br>الميكروفون: <bdi>${mic ? esc(diag.mic) : 'هذا المتصفح لا يدعمه'}</bdi><br><bdi dir="ltr">${esc(ua)}</bdi></p>` : ''}
  ${ios ? '<p class="sm">لا تسمع شيئًا؟ أوقف الوضع الصامت في الهاتف وارفع الصوت أثناء تشغيل الجملة.</p>' : ''}</div>
  <div><h2>كيف تُقرأ الحروف</h2><p class="soft">الإيطالية تُنطق كما تُكتب تقريبًا. هذه هي الاستثناءات؛ اضغط لتسمع.</p>
  <div class="snd" style="margin-top:10px">${SOUNDS.map(s => `<button type="button" data-a="say" data-v="${s[2]}"><span><bdi>${s[0]}</bdi> = ${s[1]}</span><span class="it" style="justify-self:start">${s[2]}</span><small>${s[3]} — ${s[4]}</small></button>`).join('')}</div></div></section>`;
},
run() {
  const st = run.q[run.i];
  if (!st) return `<section class="w stack"><div class="card"><h2>${run.l ? 'أنهيت الجمل' : 'انتهت المراجعة'}</h2><p>${run.l ? 'الآن استعملها في حوار قصير، وبه يكتمل الدرس.' : 'ستعود كل جملة في الوقت المناسب قبل أن تنساها.'}</p><div class="row">${run.l ? btn('dlg', 'ابدأ الحوار', 'go', LESSONS.indexOf(run.l)) : ''}${btn('tab', 'الرئيسية', '', 'home')}</div></div></section>`;
  const p = card(st.id), learn = st.k === 'learn', show = learn || run.show;
  return `<section class="w stack"><div class="row top"><h3>${run.l ? run.l.t : 'مراجعة'}<small class="soft cnt">${run.i + 1} من ${run.q.length}</small></h3>${btn('tab', 'خروج', '', 'home')}</div>
  <div class="bar" role="progressbar" aria-valuenow="${run.i}" aria-valuemax="${run.q.length}" aria-label="التقدّم"><i style="width:${run.i / run.q.length * 100}%"></i></div>
  <div class="card play"><p class="soft">${learn ? 'اسمع ثم ردّد بصوت عالٍ' : 'قلها بالإيطالية من الذاكرة'}</p>
  ${show ? `<p class="it" lang="it">${esc(p.it)}</p><p class="pr">${esc(p.pr)}</p>` : ''}<p class="ar">${esc(p.ar)}</p>${show && p.note ? `<p class="note">${p.note}</p>` : ''}
  ${heard(run.res)}
  ${show ? `<div class="row">${hear(p.it)}</div>` : ''}
  <div class="row">${mic ? btn('mic', run.res ? 'أعد المحاولة' : 'تكلّم', 'blue') : ''}
  ${learn ? btn('next', 'التالي', 'go') : show ? (run.res?.score >= .7 ? btn('ok', 'التالي', 'go') : btn('ok', 'عرفتها', 'go') + btn('no', 'لم أعرفها')) : btn('show', 'أظهر الجواب', mic ? '' : 'go')}</div>${typed()}</div></section>`;
},
dlg() {
  const D = LESSONS[dlg.n].d, L = D.l.map(fill), cur = L[dlg.i];
  const say1 = (m, last) => `<div class="msg ${m.me ? 'me' : ''}"><span class="it" lang="it" style="font-size:19px">${esc(m.it)}</span><span class="soft sm">${esc(m.ar)}</span>${btn('say', 'استمع', '', m.it)}</div>`;
  return `<section class="w"><div class="row top"><h2>${D.t}</h2>${btn('tab', 'خروج', '', 'talk')}</div>
  <div class="chat">${L.slice(0, dlg.i).map(say1).join('')}</div>
  ${cur ? `<div class="card play"><p class="soft">دورك، قل:</p><p class="ar">${esc(cur.ar)}</p>${dlg.show ? `<p class="it" lang="it">${esc(cur.it)}</p><p class="pr">${esc(cur.pr)}</p><div class="row">${hear(cur.it)}</div>` : ''}${heard(dlg.res)}
  <div class="row">${mic ? btn('mic', dlg.res ? 'أعد المحاولة' : 'تكلّم', 'blue') : ''}${dlg.show ? '' : btn('show', 'ساعدني')}${dlg.show || dlg.res ? btn('turn', 'التالي', 'go') : ''}</div>${typed()}</div>`
  : `<div class="card"><h2>أحسنت، أجريت حوارًا كاملًا</h2><div class="row">${btn('dlg', 'أعده بدون مساعدة', 'blue', dlg.n)}${dlg.n + 1 < LESSONS.length ? btn('lesson', 'الدرس التالي', 'go', dlg.n + 1) : ''}${btn('tab', 'الرئيسية', '', 'home')}</div></div>`}</section>`;
},
talk() {
  return `<section class="w stack"><div><h1>حوارات</h1><p class="soft">يكلّمك إيطالي وتردّ أنت. اضغط «ساعدني» إذا نسيت.</p></div>
  <div class="card" style="background:var(--blue);color:#fff"><h2>محادثة حرّة مع ماركو</h2><p>${ready() ? 'اختر موقفًا. ماركو يردّ على كلامك ويصحّح أخطاءك بالعربية.' : 'يردّ على كلامك ويصحّح أخطاءك بالعربية.'}</p>${ready() ? `<div class="row">${SCENES.map((s, i) => btn('chat', s[0], 'go', i)).join('')}</div>${sample ? '' : btn('unkey', 'احذف المفتاح من هذا الجهاز')}` : hosted ? '' : setup()}</div>
  <div class="les">${LESSONS.map((l, i) => `<button type="button" data-a="dlg" data-v="${i}"><i class="th">${tile(i, S.done[l.id])}</i><span>${l.d.t}<small>${l.t}</small></span><small class="tag">ابدأ</small></button>`).join('')}</div></section>`;
},
chat() {
  const last = chat.m.at(-1);
  return `<section class="w"><div class="row top"><h2>${SCENES[chat.s][0]}</h2>${btn('tab', 'خروج', '', 'talk')}</div>
  <div class="chat">${chat.m.map(m => m.me ? `<div class="msg me"><span class="it">${esc(m.it)}</span></div>` : `${m.fix ? `<p class="note">${esc(m.fix)}</p>` : ''}<div class="msg"><span class="it" lang="it" style="font-size:19px">${esc(m.it)}</span><span class="soft">${esc(m.pr)}</span><span class="sm">${esc(m.ar)}</span>${btn('say', 'استمع', '', m.it)}</div>`).join('')}${chat.wait ? '<p class="soft">ماركو يفكّر…</p>' : ''}</div>
  ${chat.err ? `<p class="note">${chat.err}</p>${btn('retry', 'أعد المحاولة', 'go')}` : ''}
  ${!chat.wait && last && !last.me ? `<h3>يمكنك أن تقول:</h3>${(last.tips || []).map(t => `<div class="ph"><div><span class="it">${esc(t.it)}</span><div class="soft sm">${esc(t.pr)} — ${esc(t.ar)}</div></div>${btn('say', 'استمع', '', t.it)}</div>`).join('')}
  <form id="cf" class="row" style="margin-top:14px;flex-wrap:nowrap">${mic ? btn('cmic', 'تكلّم', 'blue') : ''}<input id="ci" aria-label="جوابك" placeholder="اكتب بالإيطالية أو العربية" autocomplete="off" maxlength="400" value="${esc(chat.draft || '')}"><button class="go">أرسل</button></form>` : ''}</section>`;
},
build() {
  const g = BUILD[V.grp], a = g.a[V.a], b = g.b[V.b], s = sentence();
  const chips = (list, sel, act) => `<div class="chips">${list.map((x, i) => `<button type="button" data-a="${act}" data-v="${i}" aria-pressed="${i === sel}"><span class="it">${esc(x.it)}</span> <small>${x.ar}</small></button>`).join('')}</div>`;
  return `<section class="w stack"><div><h1>ركّب جملة</h1><p class="soft">بداية واحدة + كلمات كثيرة = عشرات الجمل. هذه أسرع طريقة لتتكلم بنفسك.</p></div>
  <div class="chips" style="margin:0">${BUILD.map((x, i) => `<button type="button" data-a="grp" data-v="${i}" aria-pressed="${i === V.grp}">${x.t}</button>`).join('')}</div>
  <div class="card play"><p class="it" lang="it">${esc(s)}</p><p class="pr">${a.pr} ${b.pr}</p><p class="ar">${a.ar} ${b.ar}</p>${heard(V.res)}<div class="row">${hear(s)}${mic ? btn('mic', 'تكلّم', 'blue') : ''}${btn('rnd', 'جملة عشوائية', 'go')}</div>${typed()}</div>
  <div><h3>البداية</h3>${chips(g.a, V.a, 'ba')}<h3>التكملة</h3>${chips(g.b, V.b, 'bb')}</div></section>`;
},
book() {
  return `<section class="w stack"><div><h1>كل الجمل</h1><p class="soft">ابحث بالعربية أو الإيطالية عندما تحتاج جملة الآن.</p></div><input id="q" type="search" aria-label="بحث" placeholder="مثال: إيجار، قطار، caffè" value="${esc(V.q)}"><div id="res">${found()}</div></section>`;
},
sos() {
  return `<section class="w stack"><div class="card" style="background:#c8281e;color:#fff"><h1>اتصل بـ 112</h1><p>رقم الطوارئ في إيطاليا: مجاني، للشرطة والإسعاف والإطفاء. قل أولًا أين أنت. إذا لم يُجب: 118 للإسعاف و115 للإطفاء.</p><div class="row"><a href="tel:112" style="background:#fff;color:#a01c14;padding:10px 22px;border-radius:12px;font-weight:800;text-decoration:none">112</a></div></div>
  <div>${SOS.map(line).join('')}</div></section>`;
}};
const line = p => `<div class="ph"><div><div>${esc(p.ar)}</div><span class="it" lang="it">${esc(p.it)}</span><div class="soft sm">${esc(p.pr)}</div></div>${btn('say', 'استمع', 'blue', p.it)}</div>`;
const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه');
function found() {
  const q = plain(V.q.trim());
  const out = LESSONS.map(l => { const r = l.p.map(fill).filter(p => !q || plain([p.it, p.ar, l.t].join(' ')).includes(q)); return r.length ? `<h2 style="margin-top:22px">${l.t}</h2>${r.map(line).join('')}` : ''; }).join('');
  return out || '<p>لا توجد جملة بهذه الكلمة. جرّب كلمة أقصر أو مرادفًا.</p>';
}
const sentence = () => { const g = BUILD[V.grp], a = g.a[V.a].it; return `${a} ${g.b[V.b].it}${/dov'è/i.test(a) ? '?' : ''}`; };

let shown = '';
function draw() {
  stopMic();
  app.innerHTML = views[V.tab]();
  const t = { run: 'home', dlg: 'talk', chat: 'talk' }[V.tab] || V.tab;
  $('#nav').innerHTML = TABS.map(([k, l]) => `<button type="button" data-a="tab" data-v="${k}"${k === t ? ' aria-current="page"' : ''}>${l}</button>`).join('');
  if (shown !== V.tab) { scrollTo(0, 0); shown = V.tab; }
}
const go = tab => { V.tab = tab; V.res = null; draw(); };

/* ---------- الدرس والحوار ---------- */
function startLesson(n) {
  const l = LESSONS[n], q = [];
  for (let i = 0; i < l.p.length; i += 3) {    // ثلاث جمل جديدة ثم استرجاعها فورًا
    const ids = l.p.slice(i, i + 3).map((_, k) => `${l.id}.${i + k}`);
    q.push(...ids.map(id => ({ k: 'learn', id })), ...ids.map(id => ({ k: 'recall', id })));
  }
  run = { l, q, i: 0 }; go('run'); auto();
}
const auto = () => { const s = run.q[run.i]; if (s?.k === 'learn') say(card(s.id).it); };
function step() { run.i++; run.res = null; run.show = false; draw(); auto(); }
function advance() {
  const L = LESSONS[dlg.n].d.l; let last = null;
  while (L[dlg.i] && !L[dlg.i].me) last = L[dlg.i++];
  if (!L[dlg.i] && !S.done[LESSONS[dlg.n].id]) { S.done[LESSONS[dlg.n].id] = Date.now(); save(); }
  dlg.show = false; dlg.res = null; go('dlg');
  if (last) say(fill(last).it);
  if (dlg.i > 1) app.querySelector('.card').scrollIntoView({ block: 'center' });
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
const setup = () => `<details class="set"><summary>شغّل ماركو هنا مجانًا بمفتاح Groq</summary>
  <p>1. أنشئ حسابًا مجانيًا في <a href="https://console.groq.com/keys" target="_blank" rel="noopener">console.groq.com/keys</a><br>2. اضغط Create API Key وانسخ المفتاح<br>3. الصقه هنا</p>
  <form id="kf" class="row" style="flex-wrap:nowrap"><input id="key" type="password" dir="ltr" autocomplete="off" aria-label="مفتاح Groq" placeholder="gsk_..."><button class="go">احفظ</button></form>
  <p class="sm">يبقى المفتاح على هذا الجهاز فقط. يُرسل كلامك إلى Groq، فلا تكتب معلومات خاصة، ولا تعطِ المفتاح لأحد.</p></details>
  <div class="stack" style="gap:10px"><h3>أو تحدّث بالصوت بدون مفتاح</h3><p>اختر موقفًا، انسخ التعليمات، والصقها في تطبيق ChatGPT أو Gemini المجاني، ثم شغّل المحادثة الصوتية.</p>
  <select id="scene" aria-label="الموقف">${SCENES.map((x, i) => `<option value="${i}"${i == (V.scene || 0) ? ' selected' : ''}>${x[0]}</option>`).join('')}</select>${btn('copy', 'انسخ التعليمات', 'go')}<textarea id="vp" readonly hidden rows="6"></textarea></div>`;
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
  next: step, show: () => { const o = V.tab === 'dlg' ? dlg : run; o.show = true; draw(); say(V.tab === 'dlg' ? fill(LESSONS[dlg.n].d.l[dlg.i]).it : card(run.q[run.i].id).it); },
  ok: () => { const s = run.q[run.i]; if (!s.again) grade(s.id, true); step(); },
  no: () => { const s = run.q[run.i]; grade(s.id, false); run.q.push({ ...s, again: true }); step(); },
  dlg: v => { dlg = { n: +v, i: 0 }; advance(); }, turn: () => { dlg.i++; advance(); },
  mic: (v, el) => listen(el, check, wanted()),
  test: (v, el) => listen(el, a => { draw(); toast('سمعتُ: ' + a[0]); }),
  diag: () => { V.diag = true; draw(); },
  chat: v => { chat = { s: +v, m: [] }; go('chat'); ask(); }, retry: ask,
  cmic: (v, el) => listen(el, a => { const i = $('#ci'); i.value = chat.draft = a[0]; i.focus(); }),
  grp: v => { V.grp = +v; V.a = V.b = 0; V.res = null; draw(); }, ba: v => { V.a = +v; V.res = null; draw(); say(sentence()); }, bb: v => { V.b = +v; V.res = null; draw(); say(sentence()); },
  unkey: () => { key = ''; try { localStorage.removeItem(GK); } catch {} draw(); toast('حُذف المفتاح'); },
  copy: async () => { try { await navigator.clipboard.writeText(VOICE()); toast('نُسخت. الصقها في ChatGPT أو Gemini.'); } catch { const t = $('#vp'); t.hidden = false; t.value = VOICE(); t.select(); toast('انسخ النص الظاهر يدويًا.'); } },
  rnd: () => { const g = BUILD[V.grp]; V.a = Math.random() * g.a.length | 0; V.b = Math.random() * g.b.length | 0; V.res = null; draw(); say(sentence()); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) act[b.dataset.a](b.dataset.v, b); });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'cf') send($('#ci').value);
  if (e.target.id === 'tf') { const v = $('#ti').value.trim(); if (v) { document.activeElement?.blur(); check([v]); } }
  if (e.target.id === 'kf') { const k = $('#key').value.trim(); if (!/^gsk_\w{20,}$/.test(k)) return toast('المفتاح يبدأ بـ gsk_ . انسخه كاملًا.'); key = k; try { localStorage.setItem(GK, k); } catch {} draw(); toast('حُفظ. اختر موقفًا وابدأ.'); } });
document.addEventListener('input', e => { if (e.target.id === 'q') { V.q = e.target.value; $('#res').innerHTML = found(); } if (e.target.id === 'ci') chat.draft = e.target.value; });
document.addEventListener('change', e => {
  const { id, value } = e.target;
  if (id === 'scene') { V.scene = +value; return; }
  if (id === 'name') S.set.name = value.trim(); else if (id === 'country') S.set.country = +value; else if (id === 'rate') S.set.rate = +value; else return;
  S.set.ts = Date.now(); save(); toast('حُفظ');
});

/* ---------- التشغيل ---------- */
const hot = window.claude?.hot;
hot?.snapshot?.(() => JSON.parse(JSON.stringify({ V, dlg, chat: chat && { ...chat, wait: false }, run: run && { ...run, l: run.l?.id } })));
const boot = d => {
  if (d?.V && views[d.V.tab]) { V = d.V; dlg = d.dlg; chat = d.chat; run = d.run && { ...d.run, l: LESSONS.find(l => l.id === d.run.l) || null }; }
  draw();
};
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
const idle = () => { if (['home', 'talk'].includes(V.tab) && !/INPUT|SELECT/.test(document.activeElement?.tagName)) draw(); };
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
