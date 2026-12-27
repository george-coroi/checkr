const KEY = 'follow-through'; // the app's first name; changing it would lose saved pages
const $ = id => document.getElementById(id);
const page = $('lines'), pad = $('pad'), lesson = $('lesson');
const ICON = {
  ok: ['Correct', 'M4 13l5 6L20 5'],
  wrong: ['Mistake', 'M6 6l12 12M18 6L6 18'],
  note: ['Take care', 'M12 4v10M12 19v.01'],
};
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
  li.innerHTML = '<span class="pen"></span><div class="ink"><canvas></canvas></div><input autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next"><div class="say" role="status"></div>';
  const box = li.querySelector('input');
  box.value = text;
  after ? after.after(li) : page.append(li);
  li.strokes = strokes;
  inkPad(li); onScreen.observe(li);
  return box;
}

// With the pen, the lines run to the bottom of the screen, so wherever you write there is a line to catch it
function fill() {
  if (tool === 'keyboard') return;
  while (!page.lastElementChild || !blank(page.lastElementChild) || page.getBoundingClientRect().bottom + scrollY + 128 < innerHeight - 40) addRow();
}

// ---------- undo and redo ----------

// Each step is the whole page. Strokes are never changed once drawn, so steps share them and cost little.
let now = [], past = [], future = [], typed = false;
const snap = () => rows().map(li => ({ text: li.querySelector('input').value, strokes: li.strokes, symbols: li.symbols, was: li.was, sure: li.sure, pending: li.pending }));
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
    const { text, ...rest } = now[i], redraw = li.strokes !== rest.strokes;
    Object.assign(li, rest);
    li.querySelector('input').value = text;
    if (redraw) draw(li);
    if (li.pending) readInk(li); // undone before it had been read
  });
  fill();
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

const net = unpack(MODEL);
let taught = recall('-taught', []); // [{c, strokes}] from your corrections
const brain = { net, letters: recall('-letters', 'xy'), mine: [] };
// A word teaches the letters in it
const shapes = ({ c, strokes }) => (c.length > 1 ? lettersOf(c, strokes, { net, mine: [] }) : [[c, strokes]]).map(([l, st]) => learn(l, st, net));
brain.mine = taught.flatMap(shapes);
const isMaths = s => { try { parse(s); return true; } catch { return false; } };
let penSeen = recall('-pencil', false), live = null; // live: the stroke or rub-out in progress

function context(li) {
  const g = li.querySelector('canvas').getContext('2d');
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
// Lines well off the screen give their canvas back, because an iPad only has room for so many
const onScreen = new IntersectionObserver(all => { for (const e of all) if (e.target.far !== !e.isIntersecting) { e.target.far = !e.isIntersecting; draw(e.target); } }, { rootMargin: '800px 0px' });
function draw(li) {
  const c = li.querySelector('canvas'), r = c.getBoundingClientRect(), k = devicePixelRatio || 1;
  if (!r.width) return;
  if (li.far ?? r.top > innerHeight + 800) { c.width = c.height = 0; return; }
  c.width = r.width * k; c.height = r.height * k;
  // Written on a wider page (the iPad has been turned, or the list is open)? Shrink the line to fit
  li.fit = Math.min(1, r.width / Math.max(1, ...li.strokes.flat().map(p => p[0] + 4)));
  const g = context(li);
  g.scale(k * li.fit, k * li.fit);
  for (const s of li.strokes) {
    trace(g, s);
    if (s.length > 1) { g.beginPath(); g.moveTo((s.at(-2)[0] + s.at(-1)[0]) / 2, (s.at(-2)[1] + s.at(-1)[1]) / 2); g.lineTo(s.at(-1)[0], s.at(-1)[1]); g.stroke(); }
  }
}

function reading(li) {
  const above = li.previousElementSibling?.querySelector('input').value;
  const mind = above?.includes('∫') ? { ...brain, letters: brain.letters + 'c' } : brain; // + c comes next
  const got = read(li.strokes, mind, isMaths, above ? t => follows(above, t) : null);
  return { ...got, text: finish(got.text
    .replace(/\(\((\d+|[a-z])\)\//g, '($1/').replace(/\/\((\d+|[a-z])\)\)/g, '/$1)') // ((3)/(7)) reads better as 3/7
    .replace(/(^|=)\(([\da-z]+\/[\da-z]+)\)(?=$|=)/g, '$1$2')
    .replace(/\^\((\d+)\)/g, (_, d) => [...d].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join(''))) };
}
function readInk(li) {
  const got = reading(li);
  li.symbols = got.symbols; li.sure = got.sure; li.pending = false;
  li.querySelector('input').value = li.was = got.text;
  fill();
  now = snap(); // reading belongs to the stroke, so it is not a step of its own
  edited(li);
}

// Drops a finger's half-made mark when it turns out to be a tap or a scroll
function dropStroke() {
  if (!live) return;
  const { li, before } = live; live = null;
  li.strokes = before; draw(li);
  if (li.pending) li.wait = setTimeout(readInk, 600, li);
}

const RUB = 11;
function rub(li, [x, y]) {
  const hit = s => s.some((p, i) => {
    const q = s[i - 1] || p, dx = p[0] - q[0], dy = p[1] - q[1];
    const t = Math.min(1, Math.max(0, ((x - q[0]) * dx + (y - q[1]) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(q[0] + t * dx - x, q[1] + t * dy - y) < RUB;
  });
  const left = li.strokes.filter(s => !hit(s));
  if (left.length < li.strokes.length) { li.strokes = left; draw(li); }
}

function inkPad(li) {
  const c = li.querySelector('canvas');
  const at = e => {
    const r = c.getBoundingClientRect(), f = 10 / (li.fit || 1), p = [Math.round((e.clientX - r.left) * f) / 10, Math.round((e.clientY - r.top) * f) / 10];
    if (e.pointerType === 'pen') p.push(Math.round((e.pressure || 0.3) * 100) / 100);
    return p;
  };
  // Stops the Pencil scrolling the page or starting Scribble. Fingers scroll once a Pencil has been used.
  const hold = e => { if ([...e.touches].some(t => t.touchType === 'stylus') || (!penSeen && e.touches.length === 1)) e.preventDefault(); };
  c.addEventListener('touchstart', hold, { passive: false });
  c.addEventListener('touchmove', hold, { passive: false });
  c.addEventListener('pointerdown', e => {
    if (e.pointerType === 'pen' && !penSeen) { penSeen = true; store('-pencil', true); }
    if (e.pointerType === 'pen' && live?.type === 'touch') dropStroke(); // a palm got there first
    if (live || e.button > 0 || (penSeen && e.pointerType === 'touch')) return;
    if (document.activeElement.matches('input')) document.activeElement.blur();
    if (typed) commit();
    clearTimeout(li.wait);
    page.classList.remove('empty');
    live = { li, id: e.pointerId, type: e.pointerType, before: li.strokes, stroke: null };
    try { c.setPointerCapture(e.pointerId); } catch {}
    if (tool === 'eraser' && !li.done) return rub(li, at(e));
    const first = at(e);
    if (colour && !li.done) { first[2] ??= null; first[3] = colour; }
    live.stroke = [first];
    li.strokes = [...li.strokes, live.stroke];
    trace(context(li), live.stroke);
  });
  c.addEventListener('pointermove', e => {
    if (live?.li !== li || e.pointerId !== live.id) return;
    if (e.pointerType === 'pen') penAt = e.timeStamp;
    const s = live.stroke, from = s?.length;
    for (const p of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
      const q = at(p);
      if (!s) rub(li, q);
      else if (Math.hypot(q[0] - s.at(-1)[0], q[1] - s.at(-1)[1]) > 1) s.push(q);
    }
    if (s && s.length > from) trace(context(li), s, from);
  });
  const up = e => {
    if (live?.li !== li || e.pointerId !== live.id) return;
    if (e.type === 'pointercancel' && live.type === 'touch') return dropStroke();
    const { before } = live; live = null;
    draw(li);
    if (li.strokes !== before && !li.done) { li.pending = true; commit(); edited(li); }
    if (li.pending || li.done) li.wait = setTimeout(li.done || readInk, li.done ? 1100 : 600, li);
  };
  c.addEventListener('pointerup', up);
  c.addEventListener('pointercancel', up);
  draw(li);
}

// Corrected text teaches the shapes that were misread, when it lines up one to one with the ink
const plainMarks = s => [...s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).replace(/−/g, '-').replace(/×/g, 'x').replace(/,/g, '.').replace(/[\s^()√/]/g, '')];
function teach(li) {
  const box = li.querySelector('input'), after = plainMarks(box.value);
  if (!li.symbols || li.was === undefined || li.was === box.value) return;
  const before = plainMarks(li.was), marks = li.symbols.filter(s => !'()'.includes(s.c));
  li.was = box.value;
  const fresh = [...new Set(after)].filter(c => /[a-z]/.test(c) && !brain.letters.includes(c));
  if (fresh.length) { brain.letters += fresh.join(''); store('-letters', brain.letters); }
  if (after.length !== before.length || marks.length !== after.length) return;
  after.forEach((c, i) => { if (c !== before[i] && /[\da-z+<>π]/.test(c)) remember(c, marks[i].strokes); });
  li.symbols = li.symbols.map(s => { const i = marks.indexOf(s); return i < 0 ? s : { ...s, c: after[i] }; });
}
function remember(c, strokes) {
  taught = [...taught, { c, strokes }].slice(-400);
  brain.mine = [...brain.mine, ...shapes({ c, strokes })].slice(-600);
  store('-taught', taught);
}

// A minute of copying symbols, so it starts out knowing your hand
const COPY = [...'0123456789xy+()<>π', 'sin', 'cos', 'tan', 'log', '∫', ...'0123456789xy+()', 'sin', 'cos', 'tan'];
let step = 0;
pad.strokes = [];
pad.done = () => {
  if (!pad.strokes.length) return;
  remember(COPY[step], pad.strokes);
  pad.strokes = []; draw(pad); ask(step + 1);
};
inkPad(pad);
function ask(n) {
  step = n;
  if (n >= COPY.length) { lesson.close(); return toast('Learnt your writing'); }
  $('copy').textContent = `Write ${COPY[n]}`;
  $('count').textContent = `${n + 1} of ${COPY.length}. Pause when you have finished it.`;
  $('progress').max = COPY.length; $('progress').value = n;
}
const wipe = () => { clearTimeout(pad.wait); live = null; pad.strokes = []; draw(pad); };
const startLesson = () => { lesson.showModal(); wipe(); ask(0); };
$('teach').onclick = () => { $('menu').hidePopover(); startLesson(); };
$('welcome').onclose = () => { store('-welcome', true); if ($('welcome').returnValue === 'teach') startLesson(); };
$('again').onclick = wipe;
$('stop').onclick = () => lesson.close();
lesson.onclose = wipe;
$('help').onclick = () => { $('menu').hidePopover(); $('guide').showModal(); };

function setTool(t) {
  tool = t;
  document.body.classList.toggle('pen-mode', t !== 'keyboard');
  for (const b of document.querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', b.dataset.tool === t);
  store('-pen', t !== 'keyboard');
  fill(); redraw(); refresh();
}
document.querySelectorAll('[data-ink]').forEach(b => b.onclick = () => {
  colour = +b.dataset.ink;
  document.querySelectorAll('[data-ink]').forEach(o => o.setAttribute('aria-pressed', o === b));
  if (tool !== 'pen') setTool('pen');
});
for (const b of document.querySelectorAll('[data-tool]')) b.onclick = () => setTool(b.dataset.tool);
const redraw = () => [...rows(), pad].forEach(draw);
addEventListener('resize', () => { fill(); redraw(); });
// The page also changes width as the notes list slides; the ink has to follow it all the way
let pageWidth = 0;
new ResizeObserver(([e]) => { if (e.contentRect.width !== pageWidth) { pageWidth = e.contentRect.width; redraw(); } }).observe(page);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { redraw(); list(); });

// ---------- checking ----------

// A nudge, then where to look, then the rule on a different question. Never the answer.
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
  separate: [null, 'Is this a new equation? Leave a space before it.', null],
  lost: ['missing answers', 'Could there be another answer?', 'Squares usually have two answers: a² = 49 gives 7 and −7. Dividing by a letter can also lose the answer 0.'],
  extra: ['extra answers', 'Put each answer back into your first line.', 'Squaring both sides can bring in answers that do not fit the start.'],
};
let checked = false, slips = recall('-slips', []); // [{kind, key}]

function nudge(li, m, key) {
  const [, where, why] = HELP[m.kind], say = li.lastElementChild;
  say.append(el('p', m.is === 'note' ? 'Check your answer again.' : 'Check this line again.'));
  const more = el('button', 'Hint', () => {
    more.before(el('p', where));
    if (!why) return more.remove();
    more.textContent = 'Why?';
    more.onclick = () => { more.before(el('p', why)); more.remove(); };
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

// While you work, a line that does not follow gets a quiet "?" and nothing else. It waits until you have
// moved on or paused, and stays silent about handwriting it is not sure it read properly.
const PAUSE = 3000;
let busy = null, settle;
function edited(li = null) {
  checked = false; busy = li; clearTimeout(settle);
  const rest = () => { if (live) settle = setTimeout(rest, PAUSE); else { busy = null; refresh(); } };
  if (li) settle = setTimeout(rest, PAUSE);
  refresh();
}
function clear(li) {
  if (!li.strokes.length) return true;
  if (li.sure === undefined) { const got = reading(li); li.sure = got.sure || got.text !== li.querySelector('input').value; } // corrected by hand
  return li.sure;
}
function queries(li, m) {
  if (m.is !== 'wrong' && m.is !== 'note') return false;
  let above = li.previousElementSibling;
  while (above && !above.querySelector('input').value) above = above.previousElementSibling;
  return [li, above].every(r => !r || (r !== busy && !r.pending && clear(r)));
}
// Where the writing on a line stops, so the "?" can sit just after it
const ruler = document.createElement('canvas').getContext('2d');
function endOf(li, box) {
  if (li.strokes.length) return Math.max(...li.strokes.flat().map(p => p[0])) * (li.fit || 1);
  ruler.font = getComputedStyle(box).font;
  return ruler.measureText(box.value).width;
}

function refresh() {
  const boxes = inputs(), lines = boxes.map(b => b.value), marks = review(lines), byPen = tool !== 'keyboard';
  keep(lines, rows().map(li => li.strokes));
  page.classList.toggle('empty', rows().every(blank));
  boxes.forEach((box, i) => {
    let m = marks[i];
    const li = box.parentElement, ask = !checked && queries(li, m), open = ask && li.asked === lines[i];
    if (!checked && !open && (byPen || m.is !== 'unread' || box === document.activeElement)) m = { is: ask ? 'query' : m.is === 'blank' ? 'blank' : 'start' };
    const pen = li.firstElementChild, say = li.lastElementChild;
    // Marks stay put until their own line changes, so the page never jumps under the pen
    if (checked) li.marked = lines[i];
    else if (li.marked === lines[i] && li.marked !== undefined && (!ask || /wrong|note/.test(li.className))) return;
    else li.marked = undefined;
    box.setAttribute('aria-label', `Line ${i + 1}`);
    box.setAttribute('aria-invalid', m.is === 'wrong');
    box.placeholder = boxes.length > 1 ? '' : byPen ? '' : 'Type a question, like 3(x + 2) = 18';
    const typedOnly = !li.strokes.length && !!lines[i];
    const sig = JSON.stringify([m, i, typedOnly, m.is === 'query' && endOf(li, box)]);
    if (li.dataset.sig === sig) return;
    li.dataset.sig = sig;
    pen.innerHTML = ICON[m.is]
      ? `<svg viewBox="0 0 24 24" role="img" aria-label="${ICON[m.is][0]}"><path pathLength="1" d="${ICON[m.is][1]}"/></svg>` : '';
    li.className = m.is + (typedOnly ? ' typed' : '');
    say.replaceChildren();
    if (m.is === 'query') {
      const b = el('button', '?', () => { li.asked = box.value; refresh(); });
      b.setAttribute('aria-label', `Look at line ${i + 1} again`);
      pen.append(b);
      li.style.setProperty('--end', `${endOf(li, box)}px`);
    }
    if (m.is === 'unread') say.append(el('p', li.strokes.length ? 'I cannot read this line. Tap the text to correct it.' : 'I cannot read this line.'));
    if (m.is === 'unsure') say.append(el('p', 'I cannot check this kind of step yet.'));
    if (m.is !== 'wrong' && m.is !== 'note') return;
    const key = `${lines[i - 1] || ''}|${lines[i]}`;
    if (HELP[m.kind][0] && !slips.some(s => s.key === key)) { slips = [...slips, { kind: m.kind, key }].slice(-30); store('-slips', slips); tally(); }
    nudge(li, m, key);
  });
}
$('check').onclick = () => {
  document.activeElement.blur();
  rows().forEach(li => { if (li.pending) { clearTimeout(li.wait); readInk(li); } });
  document.body.classList.add('reading');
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
  typed = true; box.parentElement.sure = true; buttons();
  edited(box.parentElement);
});
page.addEventListener('focusin', e => { if (e.target.matches('input')) last = e.target; });
page.addEventListener('focusout', e => {
  if (!e.target.matches('input')) return;
  const done = finish(e.target.value);
  if (done !== e.target.value) e.target.value = done;
  teach(e.target.parentElement);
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
document.querySelector('main').addEventListener('click', e => { if (tool === 'keyboard' && e.target.matches('main, ol') && !note?.deleted) inputs()[nextLine()].focus(); });
// Symbols go where you are typing. If you were writing by hand, they start a typed line instead
function symbol(text) {
  let box = document.activeElement;
  if (!box.matches('li input')) {
    box = last?.isConnected && (tool === 'keyboard' || !last.parentElement.strokes.length) ? last : inputs()[nextLine()];
    if (tool !== 'keyboard') setTool('keyboard');
    box.focus();
  }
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
  page.replaceChildren();
  const lines = n.lines.length ? n.lines : [''];
  lines.forEach((l, i) => addRow(l, null, n.ink[i] || []));
  // Always leave a fresh line to write on
  if (page.lastElementChild.strokes.length) addRow();
  fill();
  [n.lines, n.ink] = trim(inputs().map(b => b.value), rows().map(li => li.strokes));
  past = []; future = []; typed = false; now = snap();
  refresh(); buttons(); scrollTo(0, 0);
}

const squared = on => { document.body.classList.toggle('squared', on); $('grid-name').textContent = on ? 'Plain paper' : 'Squared paper'; store('-squared', on); };
$('grid').onclick = () => { $('menu').hidePopover(); squared(!document.body.classList.contains('squared')); };
$('maker-no').onclick = () => $('maker').close('');

// Keep the tools above the on-screen keyboard
const view = window.visualViewport;
const lift = () => document.body.style.setProperty('--kb', `${Math.max(0, innerHeight - view.height - view.offsetTop)}px`);
view?.addEventListener('resize', lift); view?.addEventListener('scroll', lift);

async function setUp() {
  side(roomy() && recall('-side', true));
  setTimeout(() => document.body.classList.add('ready'), 100); // nothing slides about while the app opens
  squared(recall('-squared', false));
  setTool(recall('-pen', matchMedia('(any-pointer: coarse)').matches) ? 'pen' : 'keyboard');
  buttons(); tally();
  calculator(recall('-calc-open', false));
  try { await start(); } catch (e) { console.error(e); if (!note) newNote(); toast('Could not open your notes. Close checkr and try again'); }
  if (!recall('-welcome', false) && notes.every(isEmpty)) $('welcome').showModal();
  if (location.protocol === 'https:') navigator.serviceWorker?.register('sw.js');
}
