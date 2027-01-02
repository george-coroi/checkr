const KEY = 'follow-through-test'; // the app's first name; changing it would lose saved pages
const $ = id => document.getElementById(id);
const page = $('lines');
// Marks are drawn as a pen draws them: a heavy landing, a light flick away, and no two quite the same
const TICKS = [
  'M3.6 12.9c1.9 1.3 3.5 3.2 4.7 5.5C11.1 12.3 15.3 7.1 21.6 3.1c.5-.3.9.2.5.6C16.7 8.9 12.7 14.5 9.7 21c-.4.9-1.5 1-2 .1-1.2-2.5-2.8-4.7-4.8-6.4-1-.9-.4-2.5.7-1.8z',
  'M4.2 14.1c1.5.9 2.8 2.3 3.8 4C10.6 12.6 14.7 6.9 21 2.2c.5-.4 1 .1.6.6-5.2 5.6-8.9 11.5-11.9 17.9-.4.9-1.6.9-2 0-1-2-2.3-3.7-4.1-4.9-1.1-.8-.5-2.4.6-1.7z',
  'M3.3 11.9c2 1.6 3.7 3.8 4.9 6.3C11.3 12.7 15.7 8 22 4.5c.5-.3.8.3.4.6-5.8 4.7-10 9.9-13.2 15.9-.5.8-1.5.8-1.9-.1C6.1 18.2 4.6 15.7 2.6 13.7c-.9-1-.3-2.5.7-1.8z',
];
const PEN = {
  ok: i => ['Correct', TICKS[i % 3]], good: i => ['Follows', TICKS[i % 3]],
  wrong: () => ['Mistake', 'M5.6 3.5c4.5 4.3 9 8.9 13.9 14.7.9 1.2-.7 2.8-1.9 1.7C12.7 15.2 8.2 10.8 3.7 6.3 2.2 4.9 4.2 2.2 5.6 3.5zM19.1 3.4c1-.7 1.9.4 1.1 1.2C15.2 9.6 11 14.7 7.1 20.3c-1.1 1.5-3.2 0-2.1-1.7C8.5 13.2 13.3 8.1 19.1 3.4z'],
  note: () => ['Take care', 'M11.1 3.6c.1-1.2 2-1.1 2 .1.1 3.9-.2 7.5-.7 11-.1.8-1.2.7-1.2 0-.3-3.7-.4-7.3-.1-11.1zM11.8 18.2c1.7 0 1.7 2.6 0 2.6-1.6 0-1.6-2.6 0-2.6z'],
  query: () => ['', 'M7.1 7.8C7.4 4.6 9.7 2.6 12.6 2.7c3.3.1 5.3 2.3 4.9 5-.3 2.1-1.7 3.2-3 4.3-1.2 1-1.8 1.9-1.8 3.6 0 .9-1.4.9-1.5 0-.2-2.4.7-3.7 2-4.9 1.3-1.2 2.2-1.9 2.4-3.3.2-1.7-1-3-3.1-3.1-2-.1-3.5 1.3-3.8 3.7-.1 1.1-1.7 1-1.6-.2zM11.7 18.6c1.7-.1 1.8 2.5.1 2.6-1.7.1-1.8-2.5-.1-2.6z'],
};
const mark_ = (is, i) => { const [name, d] = PEN[is](i); return `<svg class="mark" viewBox="0 0 24 24" ${name ? `role="img" aria-label="${name}"` : 'aria-hidden="true"'}><path d="${d}"/></svg>`; };
const store = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { toast('This page is too full to save'); } };
const recall = (k, or) => { try { return JSON.parse(localStorage.getItem(KEY + k)) ?? or; } catch { return or; } };
const el = (tag, text, click) => { const e = Object.assign(document.createElement(tag), { textContent: text }); if (click) e.onclick = click; return e; };
let tool = 'pen', colour = 0, last = null, toastTimer;

function toast(text) {
  $('toast').textContent = text; $('toast').classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('on'), 900);
}

const neat = s => s.replace(/\^(\d+)(?=\D)/g, (_, d) => [...d].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join(''))
  .replace(/sqrt/g, '√').replace(/pi/g, 'π').replace(/\*/g, '×').replace(/<=/g, '≤').replace(/>=/g, '≥')
  .replace(/\+[-−]/g, '±').replace(/-/g, '−');
// Even gaps around signs, as in a textbook, but none after a minus that only means "negative"
const space = s => s.replace(/\s*([=<>≤≥+−±×÷])\s*/g, (_, c, i) => {
  const before = s.slice(0, i).trimEnd(), alone = '+−±'.includes(c) && (!before || /([=<>≤≥+−±×÷/(,√^]|\bor|\band)$/.test(before));
  return alone ? (/([(/√^]|^)$/.test(before) ? c : ' ' + c) : ` ${c} `;
}).replace(/ {2,}/g, ' ').trim();
const finish = s => space(neat(s + ' '));
const rows = () => [...page.children];
const blank = li => !li.strokes.length && !li.querySelector('input').value;
const inputs = () => rows().map(li => li.querySelector('input'));

function addRow(text = '', after = null, strokes = []) {
  const li = document.createElement('li');
  li.innerHTML = '<span class="pen"></span><input autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next"><div class="say" role="status"></div>';
  const box = li.querySelector('input');
  box.value = text;
  box.readOnly = tool !== 'keyboard';
  after ? after.after(li) : page.append(li);
  li.strokes = strokes.map(once);
  for (const s of li.strokes) when.set(s, ++turn);
  return box;
}

// With the pen, there is always empty page below the writing. With the keyboard, there is always a line to type on
function fill() {
  if (tool === 'keyboard') { if (!page.lastElementChild) addRow(); } else size();
}

// ---------- undo and redo ----------

// Each step is the whole page. Strokes are never changed once drawn, so steps share them and cost little.
let now = [], past = [], future = [], typed = false;
const snap = () => rows().map(li => ({ y: li.y, text: li.querySelector('input').value, strokes: li.strokes, was: li.was, sure: li.sure, aside: li.aside, pending: li.pending, alts: li.alts, byHand: li.byHand }));
function commit() {
  past = [...past, now].slice(-200); future = []; now = snap(); typed = false;
  buttons();
}
const buttons = () => { $('undo').disabled = !past.length && !typed; $('redo').disabled = !future.length; };

function travel(from, to, word) {
  if (document.querySelector('dialog[open]') || note?.deleted) return;
  dropStroke();
  if (typed) commit();
  if (!from().length) return;
  to(now); now = from().pop();
  while (page.children.length > now.length) page.lastElementChild.remove();
  while (page.children.length < now.length) addRow();
  rows().forEach((li, i) => {
    clearTimeout(li.wait);
    const { text, ...rest } = now[i];
    Object.assign(li, rest);
    li.querySelector('input').value = text;
    if (li.pending) readInk(li); // undone before it had been read
  });
  fill(); redraw();
  edited(); buttons(); toast(word);
}
const undo = () => travel(() => past, s => future.push(s), 'Undo');
const redo = () => travel(() => future, s => past.push(s), 'Redo');
$('undo').onclick = undo; $('redo').onclick = redo;
addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.target.matches('input')) return; // text boxes have their own undo
  const k = e.key.toLowerCase();
  if (k === 'z' || k === 'y') { e.preventDefault(); k === 'y' || e.shiftKey ? redo() : undo(); }
});

// Tap with two fingers to undo, three to redo, as in Procreate
let tap = null, penAt = -1e9;
addEventListener('touchstart', e => {
  const fingers = [...e.touches].filter(t => t.touchType !== 'stylus');
  if (e.target.closest?.('aside, #calc, #symbols, .fabs, .dock, .bar')) { tap = null; return; } // quick presses on buttons are not a gesture
  if (fingers.length < e.touches.length || e.timeStamp - penAt < 400) { tap = null; penAt = e.timeStamp; return; } // a palm, not a tap
  if (e.touches.length === 1) tap = { at: e.timeStamp, most: 1, from: {} };
  if (!tap) return;
  tap.most = Math.max(tap.most, fingers.length);
  for (const t of e.changedTouches) tap.from[t.identifier] = [t.clientX, t.clientY];
  if (tap.most > 1) dropStroke();
}, { passive: true });
addEventListener('touchmove', e => {
  if (tap) for (const t of e.changedTouches) {
    const f = tap.from[t.identifier];
    if (f && Math.hypot(t.clientX - f[0], t.clientY - f[1]) > 14) { tap = null; return; }
  }
}, { passive: true });
addEventListener('touchend', e => {
  if (!tap || e.touches.length) return;
  const { at, most } = tap; tap = null;
  if (e.timeStamp - at < 400) { if (most === 2) undo(); else if (most === 3) redo(); }
}, { passive: true });
addEventListener('touchcancel', () => { tap = null; }, { passive: true });

// ---------- pen ----------

// The reader runs in a worker (see reader.worker.js): a read takes long enough to break a stroke
let reader = null, jobN = 0;
const jobs = new Map();
function worker() {
  if (reader) return reader;
  reader = new Worker('reader.worker.js?25cb23af');
  reader.onmessage = ({ data }) => { jobs.get(data.id)?.(data.got); jobs.delete(data.id); };
  reader.onerror = () => { // try afresh next time
    reader.terminate(); reader = null;
    for (const done of jobs.values()) done(null);
    jobs.clear(); toast('Could not read that. Close checkr and try again');
  };
  return reader;
}
const ask = line => new Promise(done => { jobs.set(++jobN, done); worker().postMessage({ id: jobN, ...line }); });
let letters = recall('-letters', 'xy'); // the letters you use; others are taken to be numbers unless it is sure
let penUp = -1e9; // when the Pencil last left the page
let penSeen = recall('-pencil', false), live = null; // live: the stroke or rub-out in progress

// The whole question is one sheet of ink. splitLines (split.js) says which strokes make which line, and each line is an <li>
// laid over its own writing, holding what was read and its mark. Strokes are in page pixels and never change once drawn.
const desk = $('desk'), sheet = $('ink'), when = new WeakMap(); // when: the order the strokes were written in
let turn = 0, fit = 1, foot = 0; // fit: below 1 when the page is narrower than it was. foot: where the writing ends
const inkRows = () => rows().filter(li => li.strokes.length);
const allInk = () => rows().flatMap(li => li.strokes).sort((a, b) => when.get(a) - when.get(b));
const TYPED = 64; // the height of a typed line among the ink

function context() {
  const g = sheet.getContext('2d');
  g.lineCap = g.lineJoin = 'round';
  return g;
}
// A Pencil point carries its pressure as a third number; a mouse or finger draws an even line
const wide = p => p[2] == null ? 2.6 : 1.1 + 3.4 * p[2];
// The first point also says which colour the stroke is; 0 or nothing is plain ink
// Read from the colour buttons, because a canvas cannot work out light-dark() colours for itself
const inkOf = n => getComputedStyle(document.querySelector(`[data-ink="${n}"]`)).color;
function trace(g, s, from = 1) {
  if (from === 1) g.strokeStyle = g.fillStyle = inkOf(s[0][3] || 0); // the rest of a live stroke keeps it
  if (s.length === 1) { g.beginPath(); g.arc(s[0][0], s[0][1], wide(s[0]) / 2, 0, 7); g.fill(); return; }
  const mid = i => i < 1 ? s[0] : [(s[i - 1][0] + s[i][0]) / 2, (s[i - 1][1] + s[i][1]) / 2];
  for (let i = from; i < s.length; i++) {
    g.lineWidth = (wide(s[i - 1]) + wide(s[i])) / 2;
    g.beginPath(); g.moveTo(...mid(i - 1).slice(0, 2)); g.quadraticCurveTo(s[i - 1][0], s[i - 1][1], ...mid(i));
    g.stroke();
  }
}
function draw() {
  const r = sheet.getBoundingClientRect();
  if (!r.width) return;
  const k = Math.min((devicePixelRatio || 1) * Math.max(1, window.visualViewport?.scale || 1), Math.sqrt(16e6 / (r.width * r.height))); // sharp when pinched larger, but an iPad canvas can only be so big
  sheet.width = r.width * k; sheet.height = r.height * k;
  const g = context();
  g.scale(k * fit, k * fit);
  for (const s of allInk()) {
    trace(g, s);
    if (s.length > 1) { g.beginPath(); g.moveTo((s.at(-2)[0] + s.at(-1)[0]) / 2, (s.at(-2)[1] + s.at(-1)[1]) / 2); g.lineTo(s.at(-1)[0], s.at(-1)[1]); g.stroke(); }
  }
}
// Puts each line's mark and words beside its writing
function layOut() {
  if (tool === 'keyboard') return;
  const wide = sheet.clientWidth;
  if (!wide) return;
  fit = Math.min(1, wide / Math.max(1, ...rows().flatMap(li => li.strokes).map(s => boxOf(s)[2] + 4)));
  foot = 0;
  rows().forEach(li => {
    const ink = li.strokes.length, b = ink ? boxOf(li.strokes.flat()) : [0, li.y ??= foot + 16, 0, li.y + TYPED], end = b[2] * fit, room = ink && wide - end > 240;
    const css = { '--top': b[1] * fit, '--tall': Math.max(32, (b[3] - b[1]) * fit), '--x': 55 + (room ? end + 72 : 13) };
    for (const v in css) li.style.setProperty(v, `${css[v]}px`);
    li.style.setProperty('--gap', room ? '14px' : '42px');
    li.style.setProperty('--y', room ? 'calc(50% - 16px)' : ink ? 'calc(100% + 4px)' : '0px');
    foot = Math.max(foot, b[3]);
  });
  size();
}
function size() {
  const h = Math.ceil(Math.max(innerHeight - desk.getBoundingClientRect().top - scrollY, foot * fit + 380) / 32) * 32;
  if (h === desk.tall) return;
  desk.tall = h; desk.style.setProperty('--desk', `${h}px`); draw();
}
// An empty line only means something between two typed ones
function dropBlanks() {
  const all = rows(), kept = i => all[i] && !blank(all[i]) && !all[i].strokes.length;
  all.filter((li, i) => blank(li) && !(kept(i - 1) && kept(i + 1))).forEach(li => li.remove());
}
// Typed lines are given room among the ink: anything written below moves down to make it
function makeRoom() {
  dropBlanks();
  let end = 0, down = 0;
  for (const li of rows()) {
    if (li.strokes.length) {
      const top = Math.min(...li.strokes.map(s => boxOf(s)[1]));
      if (top + down < end && li.previousElementSibling && !li.previousElementSibling.strokes.length) down = Math.ceil((end - top) / 32) * 32;
      if (down) li.strokes = li.strokes.map(s => { const t = s.map(([x, y, ...more]) => [x, y + down, ...more]); when.set(t, when.get(s)); return t; });
      end = Math.max(end, ...li.strokes.map(s => boxOf(s)[3]));
    } else { li.y = end + 16; end = li.y + TYPED; }
  }
}
// Sorts the ink into lines again after each stroke. A line keeps what was read unless its own strokes change
function regroup(ink) {
  const groups = splitLines(ink).map(g => g.map(i => ink[i]).sort((a, b) => when.get(a) - when.get(b))), old = new Set(inkRows()), home = [];
  const pairs = groups.flatMap((g, i) => [...old].map(li => [g.filter(s => li.strokes.includes(s)).length, i, li])).filter(([n]) => n).sort((a, b) => b[0] - a[0]);
  for (const [, i, li] of pairs) if (!home[i] && old.delete(li)) home[i] = li;
  groups.forEach((g, i) => {
    const li = home[i] ??= addRow().parentElement;
    if (g.length === li.strokes.length && g.every((s, k) => s === li.strokes[k])) return;
    li.strokes = g; li.pending = true;
  });
  for (const li of old) { clearTimeout(li.wait); li.remove(); }
  dropBlanks();
  const top = new Map(rows().map(li => [li, li.strokes.length ? Math.min(...li.strokes.map(s => boxOf(s)[1])) : li.y ?? 1e9]));
  const sorted = rows().sort((a, b) => top.get(a) - top.get(b));
  if (sorted.some((li, i) => li !== page.children[i])) page.append(...sorted);
  layOut();
}
const readSoon = () => rows().forEach(li => { if (li.pending) { clearTimeout(li.wait); li.wait = setTimeout(readInk, 600, li); } });

const atHome = ink => { const [x, y] = boxOf(ink.flat()); return ink.map(s => s.map(([a, b, ...more]) => [a - x + 20, b - y + 20, ...more])); };
async function reading(li) {
  // The lines above say which letters are in play, and what this one is likely to say
  const before = [];
  for (let up = li.previousElementSibling, gap = 0; up && gap < 2; up = up.previousElementSibling) { const t = up.querySelector('input').value; if (t) { before.push(t); gap = 0; } else gap++; }
  const above = before[0], used = before.flatMap(t => [...lettersIn(t), ...(t.includes('∫') ? 'c' : '')]).join('');
  const got = await ask({ strokes: atHome(li.strokes), known: letters + used, above });
  return got && { ...got, text: asShown(got.text), alts: (got.alts || []).map(([t, p]) => [asShown(t), p]).filter(([t], i, all) => all.findIndex(a => a[0] === t) === i) };
}
// What the reader says, set out the way people write it
const asShown = s => finish(under(s)
    .replace(/(?<![\d.])(\d+)\(\((\d+)\)\/\((\d+)\)\)/g, (m, w, a, b) => +a < +b ? `${w} ${a}/${b}` : m) // 2⅓ is a mixed number, not 2 times ⅓
    .replace(/^\(([a-h]|i{1,3})\)(?=[\da-zA-Z])/, '($1) ') // (a) is the part of the question
    .replace(/\)√/g, ') √') // x³ √2 is not x times a cube root
    .replace(/\(\((\d+|[a-z])\)\//g, '($1/').replace(/\/\((\d+|[a-z])\)\)/g, '/$1)') // ((3)/(7)) reads better as 3/7
    .replace(/(^|=)\(([\da-z]+\/[\da-z]+)\)(?=$|=)/g, '$1$2')
    .replace(/\^\((\d+)\)/g, (_, d) => [...d].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')));
// Nothing on the page may move or change while the Pencil is writing, so results wait for a pause
const HOLD = 250;
const atRest = () => new Promise(done => (function look() { live || performance.now() - penUp < HOLD ? setTimeout(look, HOLD) : done(); })());
function readInk(li) {
  const sent = li.strokes, box = li.querySelector('input'), was = box.value;
  if (li.job && li.sent === sent) return li.job;
  li.sent = sent;
  return li.job = reading(li).then(async got => {
    await atRest();
    if (li.sent === sent) li.job = null;
    if (!got || li.strokes !== sent || !li.isConnected) return; // written on, rubbed out or gone since
    li.pending = false;
    if (box.value !== was) return; // corrected by hand in the meantime
    li.aside = !!got.aside; li.byHand = false; li.alts = got.alts.length ? got.alts : [[got.text, 0]];
    li.sure = !!got.alts.length || !got.text; // no reading of it is maths: too hard to read
    box.value = li.was = got.text;
    together(); fill();
    now = snap(); // reading belongs to the stroke, so it is not a step of its own
    edited(li);
  });
}

// Drops a finger's half-made mark when it turns out to be a tap or a scroll
function dropStroke() {
  if (!live) return;
  const { before } = live; live = null;
  for (const [li, strokes] of before) li.strokes = strokes;
  draw(); readSoon();
}

const RUB = 11;
function rub([x, y]) {
  const hit = s => s.some((p, i) => {
    const q = s[i - 1] || p, dx = p[0] - q[0], dy = p[1] - q[1];
    const t = Math.min(1, Math.max(0, ((x - q[0]) * dx + (y - q[1]) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(q[0] + t * dx - x, q[1] + t * dy - y) < RUB;
  });
  let gone = false;
  for (const li of inkRows()) { const left = li.strokes.filter(s => !hit(s)); if (left.length < li.strokes.length) { li.strokes = left; li.pending = gone = true; } }
  if (gone) draw();
}

{
  const at = e => {
    const r = sheet.getBoundingClientRect(), f = 10 / fit, p = [Math.round((e.clientX - r.left) * f) / 10, Math.round((e.clientY - r.top) * f) / 10];
    if (e.pointerType === 'pen') p.push(Math.round((e.pressure || 0.3) * 100) / 100);
    return p;
  };
  // Stops the Pencil scrolling the page or starting Scribble. Fingers scroll once a Pencil has been used.
  const hold = e => { if ([...e.touches].some(t => t.touchType === 'stylus') || (!penSeen && e.touches.length === 1)) e.preventDefault(); };
  sheet.addEventListener('touchstart', hold, { passive: false });
  sheet.addEventListener('touchmove', hold, { passive: false });
  sheet.addEventListener('pointerdown', e => {
    if (e.pointerType === 'pen' && !penSeen) { penSeen = true; store('-pencil', true); }
    if (e.pointerType === 'pen' && live?.type === 'touch') dropStroke(); // a palm got there first
    if (live || e.button > 0 || (penSeen && e.pointerType === 'touch')) return;
    if (document.activeElement.matches('input')) document.activeElement.blur();
    if (typed) commit();
    if (e.pointerType === 'pen') penAt = e.timeStamp;
    rows().forEach(li => clearTimeout(li.wait));
    page.classList.remove('empty'); page.classList.add('hush'); // hints lie over the page, so writing puts them away
    live = { id: e.pointerId, type: e.pointerType, before: new Map(rows().map(li => [li, li.strokes])), stroke: null };
    try { sheet.setPointerCapture(e.pointerId); } catch {}
    if (tool === 'eraser') return rub(at(e));
    const first = at(e);
    if (colour) { first[2] ??= null; first[3] = colour; }
    live.stroke = [first]; live.raw = [first.slice(0, 2)];
    trace(context(), live.stroke);
  });
  sheet.addEventListener('pointermove', e => {
    if (!live || e.pointerId !== live.id) return;
    if (e.pointerType === 'pen') penAt = e.timeStamp;
    const s = live.stroke, from = s?.length;
    let got = (e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]).map(at);
    if (s) { got = got.slice(overlap(live.raw, got)); live.raw.push(...got.map(q => q.slice(0, 2))); }
    for (const q of got) {
      if (!s) rub(q);
      else if (Math.hypot(q[0] - s.at(-1)[0], q[1] - s.at(-1)[1]) > 1) {
        if (q[2] != null && s.at(-1)[2] != null) q[2] = Math.round((s.at(-1)[2] * 0.6 + q[2] * 0.4) * 100) / 100; // pressure jumps about; ink should not
        s.push(q);
      }
    }
    if (s && s.length > from) trace(context(), s, from);
  });
  const up = e => {
    if (!live || e.pointerId !== live.id) return;
    if (e.type === 'pointercancel' && live.type === 'touch') return dropStroke();
    const { before, stroke } = live; live = null;
    if (e.pointerType === 'pen') penAt = penUp = e.timeStamp;
    if (stroke) when.set(stroke, ++turn);
    if (stroke || [...before].some(([li, was]) => li.strokes !== was)) {
      regroup([...allInk(), ...(stroke ? [stroke] : [])]);
      draw(); commit();
      edited(stroke ? rows().find(li => li.strokes.includes(stroke)) : rows().find(li => li.pending) || null);
    }
    readSoon();
  };
  sheet.addEventListener('pointerup', up);
  sheet.addEventListener('pointercancel', up);
}

// What you correct is kept with its ink: it says which letters you use, and is there to train the reader on later
function teach(li) {
  const right = li.querySelector('input').value;
  if (li.was === undefined || li.was === right || !li.strokes.length) return;
  li.was = right;
  if (!right || !isMaths(right)) return;
  const fresh = [...lettersIn(right)].filter(c => !letters.includes(c));
  if (fresh.length) { letters += fresh.join(''); store('-letters', letters); }
  store('-fixes', [...recall('-fixes', []), { want: right, strokes: atHome(li.strokes) }].slice(-60));
}
// Everyone does the writing sheet once (write.html). "Later" puts it off until checkr is next opened
const sheetDue = () => false; // the test copy never asks for the writing sheet
const toSheet = () => { location.href = '../write.html'; };
$('welcome').onclose = () => { store('-welcome', true); if (sheetDue()) toSheet(); };
$('sheet')?.addEventListener('click', toSheet); // an older saved page may not have the button yet
document.querySelectorAll('[data-mark]').forEach((e, i) => { e.innerHTML = mark_(e.dataset.mark, i); }); // the help shows the real marks
$('help').onclick = () => { $('menu').hidePopover(); $('guide').showModal(); };

function setTool(t) {
  tool = t;
  document.body.classList.toggle('pen-mode', t !== 'keyboard');
  for (const b of document.querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', b.dataset.tool === t);
  store('-pen', t !== 'keyboard');
  inputs().forEach(lock); lock($('title'));
  if (t === 'keyboard') { if (!page.lastElementChild || !blank(page.lastElementChild)) addRow(); } else { makeRoom(); now = snap(); }
  fill(); redraw(); refresh();
}
document.querySelectorAll('[data-ink]').forEach(b => b.onclick = () => {
  colour = +b.dataset.ink;
  document.querySelectorAll('[data-ink]').forEach(o => o.setAttribute('aria-pressed', o === b));
  if (tool !== 'pen') setTool('pen');
});
for (const b of document.querySelectorAll('[data-tool]')) b.onclick = () => setTool(b.dataset.tool);
const redraw = () => { layOut(); draw(); };
addEventListener('resize', () => { fill(); redraw(); });
// The page also changes width as the notes list slides; the ink has to follow it all the way
let pageWidth = 0;
new ResizeObserver(([e]) => { if (e.contentRect.width !== pageWidth) { pageWidth = e.contentRect.width; redraw(); } }).observe(page);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { redraw(); list(); });

// A resting hand must not scroll the page. It has to be decided as the touch lands: Safari cannot stop a scroll later.
const PALM_AFTER = 800; // ms after the Pencil in which a touch is taken for the writing hand
const PALM_SIZE = 40; // a touch this wide is a palm, not a fingertip. A guess until tried on an iPad
function rest(e) {
  if (tool === 'keyboard' || !penSeen || e.target.closest('button, input, a')) return;
  const writing = live?.type === 'pen' || e.timeStamp - penUp < PALM_AFTER;
  if (writing || [...e.changedTouches].some(t => t.touchType === 'stylus' || t.radiusX > PALM_SIZE)) e.preventDefault();
}
for (const type of ['touchstart', 'touchmove']) document.querySelector('main').addEventListener(type, rest, { passive: false });

// Apple's Scribble writes into any box it can type in, so in pen mode the boxes open only to a finger, mouse or key
let by = '';
const lock = box => { box.readOnly = tool !== 'keyboard'; };
const writable = e => e.target.matches?.('li input, #title');
addEventListener('pointerdown', e => { by = e.pointerType; }, true);
addEventListener('click', e => {
  const box = e.target;
  if (!writable(e) || !box.readOnly || by === 'pen') return;
  box.readOnly = false; box.blur(); box.focus(); // focusing again, inside the tap, brings up the keyboard
}, true);
addEventListener('keydown', e => { if (writable(e) && (e.key.length === 1 || e.key === 'Backspace')) e.target.readOnly = false; }, true);
addEventListener('focusout', e => { if (writable(e)) setTimeout(() => { if (document.activeElement !== e.target) lock(e.target); }); });

// ---------- checking ----------

// A nudge, then where to look, then what went wrong (see explain in engine.js), then the rule on a different question. Never the answer.
const HELP = {
  sign: ['plus and minus signs', 'Look at the plus and minus signs.', 'Do the same thing to both sides. In x + 7 = 12, take 7 off both sides, so 12 goes down to 5.'],
  bracket: ['opening brackets', 'Look at how you opened the bracket.', 'What is outside multiplies everything inside, sign included. So −4(a − 5) is −4a + 20.'],
  square: ['squaring brackets', 'Look at the squared bracket.', 'Squared means the bracket times itself, so there are four parts. (a + 5)² is a² + 5a + 5a + 25.'],
  factor: ['factorising', 'Multiply your brackets back out.', 'The two numbers multiply to the end number and add to the middle one. For a² + 2a − 15, that is 5 and −3.'],
  fraction: ['fractions', 'Look at how you dealt with the fractions.', 'Fractions need the same bottom before you add. a/2 + a/5 is 5a/10 + 2a/10.'],
  inequality: ['inequality signs', 'Look at the inequality sign.', 'Multiplying or dividing by a negative turns it round. 2 < 5, but −2 > −5.'],
  power: ['powers', 'Look at the powers.', 'To multiply powers of the same letter, add them. a² × a⁴ is a·a times a·a·a·a, which is a⁶.'],
  sides: ['doing the same to both sides', 'Did you do the same thing to all of both sides?', 'If you halve or double, do it to every term. a/3 + 2 = 5 times 3 is a + 6 = 15.'],
  sum: ['arithmetic', 'Look at the arithmetic.', 'Try working it out a second way, or backwards.'],
  system: ['simultaneous equations', 'Put your numbers back into both equations.', 'An answer has to fit both. For a + b = 9 and a − b = 1, a = 5 needs b = 4, because 5 + 4 = 9 and 5 − 4 = 1.'],
  differentiate: ['differentiating', 'Take it one term at a time.', 'Times by the power, then take one off the power. a³ + 4a becomes 3a² + 4, and a number by itself goes.'],
  integrate: ['integrating', 'Differentiate your answer. Do you get back to the start?', 'Add one to the power, then divide by the new power. 6a² becomes 6a³/3, which is 2a³.'],
  constant: ['forgetting + c', 'Something is missing at the end.', 'Any number disappears when you differentiate, so going backwards you add + c.'],
  other: ['other steps', 'Try one number in this line and the line above. They should agree.', 'Every line should say the same thing as the one before it, just written differently.'],
  order: ['the order of operations', 'Look at what you worked out first.', 'Brackets, then powers, then × and ÷, then + and −. In 2 + 3 × 4, the 3 × 4 comes first, so it is 14.'],
  negative: ['negative numbers', 'Look at the minus signs.', 'Two negatives multiply to make a positive: −3 × −2 is 6. Taking away a negative adds: 5 − (−2) is 7.'],
  decimal: ['decimal points', 'Look at where the decimal point goes.', 'Work out roughly how big it should be. 0.3 × 5 is less than half of 5, so it is 1.5, not 15 or 0.15.'],
  percent: ['percentages', 'Look at the percentage.', 'Per cent means out of 100, so 35% is 35/100, which is 0.35.'],
  terms: ['like terms', 'Look at which terms you put together.', '4a + 3a is 7a, because both are in a. 4a + 3 and 4a + 3b cannot be put together.'],
  undo: ['undoing steps', 'What has been done to the letter, and what undoes it?', 'Undo + with −, and × with ÷, on both sides. In 4a + 1 = 21, take off 1 to get 4a = 20, then divide by 4.'],
  root: ['roots', 'Look at the root.', '√(a × b) is √a × √b, so √45 is √9 × √5, which is 3√5. It does not work with + or −.'],
  cancel: ['cancelling', 'Look at what you cancelled.', 'You can only cancel what multiplies the whole top and the whole bottom. In (a + 6)/6, the 6 does not cancel.'],
  separate: [null, 'Is this a new equation? Leave a space before it.', null],
  lost: ['missing answers', 'Could there be another answer?', 'Squares usually have two answers: a² = 49 gives 7 and −7. If it is a length, the positive one is enough. Dividing by a letter can also lose the answer 0.'],
  extra: ['extra answers', 'Put each answer back into your first line.', 'Squaring both sides can bring in answers that do not fit the start.'],
};
let checked = false, slips = recall('-slips', []); // [{kind, key}]

// Hints open downwards, so make sure they are not behind the tools
const inView = li => (tool === 'keyboard' ? li : li.lastElementChild).scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

function nudge(li, m, key) {
  const [, where, rule] = HELP[m.kind], why = explain(inputs().map(b => b.value), rows().indexOf(li)), say = li.lastElementChild;
  say.append(el('p', m.is === 'note' ? 'Check your answer again.' : 'Check this line again.'));
  const more = el('button', 'Hint', () => {
    more.before(el('p', where));
    // First what happened in this line, then the rule behind it
    const next = [why && ['Explain my mistake', why], rule && [why ? 'Show me the rule' : 'Why?', rule]].filter(Boolean);
    const step = () => {
      const now = next.shift();
      if (!now) return more.remove();
      more.textContent = now[0];
      more.onclick = () => { more.before(el('p', now[1])); step(); inView(li); };
    };
    step();
    inView(li);
  });
  say.append(more);
  if (li.strokes.length) say.append(el('button', 'You misread it', () => {
    slips = slips.filter(s => s.key !== key); store('-slips', slips); tally();
    li.querySelector('input').focus();
  }));
}

function tally() {
  const n = {};
  for (const s of slips) n[s.kind] = (n[s.kind] || 0) + 1;
  const [top] = Object.entries(n).sort((a, b) => b[1] - a[1]);
  $('watch').textContent = top && top[1] > 1 ? `Watch for ${HELP[top[0]][0]}: ${top[1]} of your last ${slips.length} slips.` : '';
}

// ---------- the live check ----------

// While you work, a line that follows gets a faint tick, and one that does not gets a quiet "?". It waits until you have
// moved on or paused, and stays silent about handwriting it is not sure it read properly.
const PAUSE = 1400;
let busy = null, settle;
function edited(li = null) {
  checked = false; busy = li; clearTimeout(settle);
  if (li) li.slip = undefined; // nothing is known about what it says now
  const rest = () => { if (live) settle = setTimeout(rest, PAUSE); else { busy = null; refresh(); } };
  if (li) settle = setTimeout(rest, PAUSE);
  refresh();
}
// The whole question is read together, because the maths helps to choose between the likely readings of a line (page.js).
// Each line then knows the chance that it is a slip, and the chance that it follows, whichever way the page is read
const ASK = 0.7;      // the chance of a slip before a "?" is shown
const TICK = 0.8;     // the chance that a line follows before it gets a tick
const INK = 0.2;      // and the chance of that reading going by the ink alone: the maths may never earn a tick by itself
const MAYBE = 0.15;   // between this and ASK, a slip is suspected but not sure enough to ask about. It gets a quiet …
const LEGIBLE = 0.6;  // below this chance of having read a line right, it is called too messy
let readAs = '', thinking = null; // thinking: a promise, while the worker is still choosing between the ways to read the page
const chosen = new Map(); // what it chose for each page, or the promise of it
function choice(key, page) { // null while it is being worked out
  if (page.every(l => l.alts.length < 2)) return readPage(page, judgePage); // nothing to choose
  if (chosen.has(key)) return chosen.get(key);
  // One page at a time. Once the answer is in, refresh() comes back here with the page as it is by then
  thinking ??= ask({ page }).then(async got => {
    await atRest();
    if (chosen.size > 100) chosen.clear();
    chosen.set(key, got || readPage(page.map(l => ({ alts: l.alts.slice(0, 1) })), judgePage));
    thinking = null; refresh();
  });
  return null;
}
function together() {
  const all = rows(), typedIn = li => li.querySelector('input').value;
  // Open to question: lines that have been read, and not corrected by hand since
  const open = li => li.strokes.length && !li.pending && li.alts && li.was === typedIn(li), ways = all.map(li => open(li) ? li.alts : [[typedIn(li), 0]]), key = JSON.stringify(ways);
  if ((key === readAs && all.every(li => li.slip !== undefined)) || all.some(li => li.pending && li.job)) return; // a line still being read would only change it again
  const got = choice(key, ways.map(alts => ({ alts })));
  if (!got) return;
  all.forEach((li, i) => {
    li.slip = got[i].slip; li.fine = got[i].ink >= INK ? got[i].ok : 0;
    if (!open(li)) return;
    if (li.alts.length > 1 || li.alts[0][1] < 0) li.sure = got[i].right >= LEGIBLE;
    if (got[i].text !== typedIn(li)) li.querySelector('input').value = li.was = got[i].text;
  });
  readAs = JSON.stringify(all.map(li => open(li) ? li.alts : [[typedIn(li), 0]]));
}
// A line saved earlier is read again, to know how sure the reading is. What was corrected by hand stays as it is
function again(li) {
  if (li.alts || li.checking || li.pending || !li.strokes.length) return;
  if (li.byHand) { li.alts = [[li.querySelector('input').value, 0]]; return; } // typed over the ink just now: it stays as typed
  li.checking = true;
  reading(li).then(async got => {
    await atRest();
    li.checking = false;
    if (!got || !li.isConnected || li.pending || li.alts) return;
    const text = li.querySelector('input').value;
    li.was = text; li.alts = got.alts[0]?.[0] === text ? got.alts : [[text, 0]]; // anything but the likeliest reading was chosen for a reason, by hand or by the maths
    refresh();
  });
}
// Have this line and the one it follows both been finished and read?
function settled(li) {
  let above = li.previousElementSibling;
  while (above && !above.querySelector('input').value) above = above.previousElementSibling;
  return [li, above].every(r => { if (r) again(r); return !r || (r !== busy && !r.pending && r.slip !== undefined && (r.alts || !r.strokes.length)); });
}
// Finished, but too hard to read to say anything about
const hazy = li => li !== busy && !li.pending && !!li.strokes.length && (li.sure === false || (li.slip >= MAYBE && li.slip < ASK && settled(li)));
// Where the writing on a line stops, so the "?" can sit just after it
const ruler = document.createElement('canvas').getContext('2d');
function endOf(li, box) {
  if (li.strokes.length) return Math.max(...li.strokes.flat().map(p => p[0])) * fit;
  ruler.font = getComputedStyle(box).font;
  return ruler.measureText(box.value).width;
}

function refresh() {
  together();
  const boxes = inputs(), lines = boxes.map(b => b.value), marks = across(review, lines), steps = across(mark, lines), byPen = tool !== 'keyboard';
  keep(lines, rows().map(li => li.strokes));
  page.classList.toggle('empty', rows().every(blank));
  boxes.forEach((box, i) => {
    let m = marks[i];
    const li = box.parentElement, slip = (m.is === 'wrong' || m.is === 'note') && (checked || !m.maybe), good = !slip && (steps[i].is === 'ok' || steps[i].fact) && (checked || (settled(li) && li.fine >= TICK));
    const ask = !checked && slip && settled(li) && li.slip >= ASK, open = ask && li.asked === lines[i];
    if (!checked && !open && (byPen || m.is !== 'unread' || m.maybe || box === document.activeElement)) m = { is: ask ? 'query' : good ? 'good' : m.is === 'blank' ? 'blank' : hazy(li) ? 'hazy' : 'start' };
    else if (checked && good && m.is === 'start') m = { is: 'good' };
    if (li.aside && li.strokes.length && !lines[i]) m = { is: checked ? 'aside' : 'blank' };
    if (open) m = { ...m, soft: true }; // a nudge, not a verdict: the cross waits for Check
    const pen = li.firstElementChild, say = li.lastElementChild;
    // Marks stay put until their own line changes, so the page never jumps under the pen
    if (checked) li.marked = lines[i];
    else if (li.marked === lines[i] && li.marked !== undefined && (!ask || /wrong|note/.test(li.className))) return;
    else li.marked = undefined;
    box.setAttribute('aria-label', `Line ${i + 1}`);
    box.setAttribute('aria-invalid', m.is === 'wrong');
    box.placeholder = boxes.length > 1 ? '' : byPen ? '' : 'Type a question, like 3(x + 2) = 18';
    const typedOnly = !li.strokes.length && !!lines[i];
    const sig = JSON.stringify([m, i, typedOnly, li.shown === lines[i], m.is === 'query' && endOf(li, box)]);
    if (li.dataset.sig === sig) return;
    li.dataset.sig = sig;
    const seeIt = (m.is === 'good' || m.is === 'ok') && li.strokes.length; // tap a tick to see what was read
    pen.innerHTML = m.soft ? mark_('query', i) : PEN[m.is] && m.is !== 'query' ? mark_(m.is, i) : '';
    li.className = m.is + (typedOnly ? ' typed' : '') + (m.soft ? ' soft' : '') + (li.shown === lines[i] && lines[i] ? ' shown' : '');
    say.replaceChildren();
    if (seeIt) {
      const b = el('button', '', () => { li.shown = li.shown === box.value ? undefined : box.value; refresh(); });
      b.setAttribute('aria-label', `${m.is === 'ok' ? 'Correct' : 'Follows'}. See what line ${i + 1} was read as`);
      b.append(pen.firstElementChild); pen.append(b);
    }
    if (m.is === 'hazy') {
      const b = el('button', '…', () => { li.shown = box.value; refresh(); inView(li); });
      b.setAttribute('aria-label', `See what line ${i + 1} was read as`);
      pen.append(b);
    }
    if (m.is === 'query') {
      const b = el('button', '', () => { li.asked = box.value; page.classList.remove('hush'); refresh(); inView(li); });
      b.innerHTML = mark_('query', i);
      b.setAttribute('aria-label', `Look at line ${i + 1} again`);
      pen.append(b);
      li.style.setProperty('--end', `${endOf(li, box)}px`);
    }
    if (m.is === 'aside' || (m.is === 'unread' && wordy(lines[i]))) say.append(el('p', 'This does not look like maths, so checkr has left it alone.'));
    else if (m.is === 'unread') say.append(el('p', li.strokes.length ? 'I cannot read this line. Tap the text to correct it.' : 'I cannot read this line.'));
    if (m.is === 'unsure') say.append(el('p', 'I cannot check this kind of step yet.'));
    if (m.is !== 'wrong' && m.is !== 'note') return;
    const key = `${lines[i - 1] || ''}|${lines[i]}`;
    if (HELP[m.kind][0] && !slips.some(s => s.key === key)) { slips = [...slips, { kind: m.kind, key }].slice(-30); store('-slips', slips); tally(); }
    nudge(li, m, key);
  });
}
$('check').onclick = async () => {
  document.activeElement.blur();
  const here = rows()[0], unread = rows().filter(li => li.pending);
  if (unread.length) toast('Reading…');
  await Promise.all(unread.map(li => { clearTimeout(li.wait); return readInk(li); }));
  together();
  while (thinking) await thinking;
  if (rows()[0] !== here) return; // another question was opened in the meantime
  document.body.classList.add('reading'); page.classList.remove('hush');
  checked = true; refresh();
  const first = page.querySelector('.wrong, .note');
  if (first) first.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  else if (page.querySelector('.ok')) toast('All good');
  else if (!page.querySelector('.unread, .unsure')) toast(rows().every(blank) ? 'Write something first' : 'Write the next line, then Check');
};

// ---------- typing ----------

page.addEventListener('input', e => {
  const box = e.target, at = box.selectionStart;
  const left = neat(box.value.slice(0, at)), all = left + neat(box.value.slice(at));
  if (all !== box.value) { box.value = all; box.setSelectionRange(left.length, left.length); }
  typed = true; box.parentElement.sure = box.parentElement.byHand = true; box.parentElement.alts = undefined; buttons();
  edited(box.parentElement);
});
page.addEventListener('click', e => { if (e.target.closest('.pen')) page.classList.remove('hush'); });
page.addEventListener('focusin', e => { if (e.target.matches('input')) last = e.target; });
page.addEventListener('focusout', e => {
  if (!e.target.matches('input')) return;
  const done = finish(e.target.value);
  if (done !== e.target.value) e.target.value = done;
  teach(e.target.parentElement);
  if (!e.target.parentElement.alts || e.target.parentElement.byHand) e.target.parentElement.alts = [[e.target.value, 0]]; // put right by hand: no longer open to question
  if (typed) commit();
  if (busy === e.target.parentElement) busy = null;
  setTimeout(refresh);
});
page.addEventListener('keydown', e => {
  const box = e.target;
  if (!box.matches('input') || e.isComposing) return;
  const all = inputs(), i = all.indexOf(box);
  if (e.key === 'Enter') { e.preventDefault(); addRow('', box.parentElement).focus(); commit(); edited(); }
  else if (e.key === 'ArrowUp' && i) { e.preventDefault(); all[i - 1].focus(); }
  else if (e.key === 'ArrowDown' && all[i + 1]) { e.preventDefault(); all[i + 1].focus(); }
  else if (e.key === 'Backspace' && !box.value && !box.parentElement.strokes.length && all.length > 1) {
    e.preventDefault(); all[i ? i - 1 : 1].focus(); box.parentElement.remove(); commit(); edited();
  }
});
page.addEventListener('paste', e => {
  const lines = e.clipboardData.getData('text').split(/\r?\n/);
  if (lines.length < 2 || !e.target.matches('input')) return;
  e.preventDefault();
  let box = e.target;
  lines.forEach((r, i) => { i || box.value ? box = addRow(finish(r), box.parentElement) : box.value = finish(r); });
  box.focus(); commit(); edited();
});
const KEYS = [
  [['x²', '²', 'Squared'], ['x³', '³', 'Cubed'], ['xⁿ', '^', 'Power'], ['√', '√', 'Square root']],
  [['a⁄b', '/', 'Fraction'], ['(', '(', 'Open bracket'], [')', ')', 'Close bracket'], ['π', 'π', 'Pi']],
  [['×', '×', 'Times'], ['÷', '÷', 'Divide'], ['±', '±', 'Plus or minus'], ['or', ' or ', 'Or']],
  [['<', '<', 'Less than'], ['>', '>', 'More than'], ['≤', '≤', 'Less than or equal to'], ['≥', '≥', 'More than or equal to']],
];
for (const set of KEYS) {
  const group = document.createElement('span');
  for (const [label, text, name] of set) {
    const b = el('button', label, () => symbol(text));
    b.setAttribute('aria-label', name);
    b.onpointerdown = e => e.preventDefault(); // keep the cursor (and the on-screen keyboard) where it is
    group.append(b);
  }
  $('symbols').append(group);
}
// The line after the last one with anything on it
const nextLine = () => Math.min(page.children.length - 1, rows().findLastIndex(li => !blank(li)) + 1);
// Tapping the empty page below puts the cursor on the next line, as in Notes
document.querySelector('main').addEventListener('click', e => { if (tool === 'keyboard' && e.target.matches('main, ol, #desk') && !note?.deleted) inputs()[nextLine()].focus(); });
// Symbols go where you are typing. If you were writing by hand, they start a typed line instead
function symbol(text) {
  let box = document.activeElement;
  if (!box.matches('li input')) {
    const again = last?.isConnected && (tool === 'keyboard' || !last.parentElement.strokes.length);
    if (tool !== 'keyboard') setTool('keyboard');
    box = again ? last : inputs()[nextLine()];
    box.focus();
  }
  box.readOnly = false;
  document.execCommand('insertText', false, text);
}
function showSymbols(open) {
  document.body.classList.toggle('symbols', open);
  $('symbols-toggle').setAttribute('aria-expanded', open);
}
$('symbols-toggle').onpointerdown = e => e.preventDefault(); // keeps the cursor in the line
$('symbols-toggle').onclick = () => showSymbols(!document.body.classList.contains('symbols'));
addEventListener('pointerdown', e => { if (e.target.matches?.('canvas')) showSymbols(false); }, true); // writing puts them away

// ---------- start ----------

function showPage(n) {
  rows().forEach(li => clearTimeout(li.wait));
  live = null; checked = false; busy = null; clearTimeout(settle); document.body.classList.remove('reading');
  page.replaceChildren(); page.classList.remove('hush');
  const q = n.qs[n.q];
  (q.lines.length ? q.lines : ['']).forEach((l, i) => addRow(l, null, q.ink[i] || []));
  if (tool === 'keyboard') { if (!blank(page.lastElementChild)) addRow(); } else makeRoom();
  [q.lines, q.ink] = trim(inputs().map(b => b.value), rows().map(li => li.strokes));
  past = []; future = []; typed = false;
  for (const li of inkRows()) if (!li.querySelector('input').value) li.pending = true; // left before it had been read
  now = snap();
  fill(); redraw(); refresh(); buttons(); numbers(); readSoon(); scrollTo(0, 0);
}

const squared = on => { document.body.classList.toggle('squared', on); $('grid-name').textContent = on ? 'Plain paper' : 'Squared paper'; store('-paper', on); };
$('grid').onclick = () => { $('menu').hidePopover(); squared(!document.body.classList.contains('squared')); };
$('maker-no').onclick = () => $('maker').close('');

// Keep the tools above the on-screen keyboard
const view = window.visualViewport;
const lift = () => document.body.style.setProperty('--kb', `${view.scale > 1.01 ? 0 : Math.max(0, innerHeight - view.height - view.offsetTop)}px`);
view?.addEventListener('resize', lift); view?.addEventListener('scroll', lift);
// Two fingers make the page larger. The ink is drawn again at the new size once they stop
let zoomed = 1, pinched = 0;
const sharpen = () => { if (live) pinched = setTimeout(sharpen, 300); else if (Math.abs(view.scale - zoomed) > 0.05) { zoomed = view.scale; draw(); } };
view?.addEventListener('resize', () => { clearTimeout(pinched); pinched = setTimeout(sharpen, 200); });

async function setUp() {
  side(roomy() && recall('-side', true));
  setTimeout(() => document.body.classList.add('ready'), 100); // nothing slides about while the app opens
  squared(recall('-paper', true)); // a new key: everyone starts on squares, like a maths book
  setTool(recall('-pen', matchMedia('(any-pointer: coarse)').matches) ? 'pen' : 'keyboard');
  buttons(); tally();
  calculator(recall('-calc-open', false));
  try { await start(); } catch (e) { console.error(e); if (!note) newNote(); toast('Could not open your notes. Close checkr and try again'); }
  setTimeout(worker, 300);
  if (!recall('-welcome', false) && notes.every(isEmpty)) $('welcome').showModal();
  else if (sheetDue()) toSheet();
  if (location.protocol === 'https:') navigator.serviceWorker?.register('sw.js');
}
