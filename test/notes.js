// The library: every note is its own record in the browser's database (IndexedDB), on this device only.
// {id, title, folder, made, edited, deleted, qs: [{lines: ['2x = 4', ...], ink: [[stroke, ...], ...]}, ...], q}   q: the question that is open

const BIN = '\u0000bin', DAY = 864e5;
let notes = [], note = null, folder = null, folders = recall('-folders', []), db = null, saving = null;
const dirty = new Set();

const openDb = () => new Promise((yes, no) => {
  const r = indexedDB.open('checkr-test', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('notes', { keyPath: 'id' });
  r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error);
});
const run_ = (mode, act) => new Promise((yes, no) => {
  const t = db.transaction('notes', mode), q = act(t.objectStore('notes'));
  t.oncomplete = () => yes(q?.result); t.onerror = t.onabort = () => no(t.error);
});
function save(n) {
  dirty.add(n);
  clearTimeout(saving); saving = setTimeout(flush, 400);
}
async function flush() {
  clearTimeout(saving);
  const now = [...dirty]; dirty.clear();
  if (!now.length) return;
  list();
  try { await run_('readwrite', s => { now.forEach(n => s.put(n)); }); }
  catch { now.forEach(n => dirty.add(n)); toast('Could not save. Is the iPad full?'); }
}
addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
addEventListener('pagehide', flush);

const noWork = q => !q.lines.some(Boolean) && !q.ink.some(k => k.length);
const isEmpty = n => !n.title && n.qs.every(noWork);
const nameOf = n => n.title || n.qs.flatMap(q => q.lines).find(Boolean) || 'New Note';
// Notes from when a note was one list of 128-pixel boxes: each box's ink moves to where it was on the page
function modern(n) {
  if (n.qs) return n;
  n.qs = [{ lines: n.lines, ink: n.ink.map((k, i) => k.map(s => s.map(([x, y, ...more]) => [x, y + i * 128, ...more]))) }]; n.q = 0;
  delete n.lines; delete n.ink;
  return n;
}

// The empty lines at the bottom of the page are not part of the note
function trim(lines, ink) {
  const n = Math.max(1, lines.findLastIndex((l, i) => l || ink[i].length) + 1);
  return [lines.slice(0, n), ink.slice(0, n)];
}
// Called whenever the page is redrawn; only a real change counts as an edit
function keep(allLines, allInk) {
  if (!note) return;
  const [lines, ink] = trim(allLines, allInk), q = note.qs[note.q];
  const same = lines.length === q.lines.length && lines.every((l, i) => l === q.lines[i] && ink[i] === q.ink[i]);
  if (same) return;
  q.lines = lines; q.ink = ink; note.edited = Date.now();
  save(note);
}

// ---------- questions ----------

// The numbers down the side. Each question has its own page, so a line is only ever checked against its own question
function numbers() {
  const add = el('button', '+', () => openQuestion(noWork(note.qs.at(-1)) ? note.qs.length - 1 : note.qs.push({ lines: [''], ink: [[]] }) - 1));
  add.setAttribute('aria-label', 'Next question');
  $('questions').replaceChildren(...note.qs.map((_, i) => {
    const b = el('button', i + 1, () => openQuestion(i));
    b.setAttribute('aria-label', `Question ${i + 1}`);
    if (i === note.q) { b.setAttribute('aria-current', 'true'); }
    return b;
  }), add);
  $('questions').querySelector('[aria-current]').scrollIntoView({ block: 'nearest' });
  $('questions').inert = !!note.deleted;
}
function openQuestion(i) {
  if (i === note.q) return;
  if (typed) commit();
  dropStroke();
  if (noWork(note.qs[note.q]) && note.qs.length > 1 && note.q !== i) { note.qs.splice(note.q, 1); if (i > note.q) i--; } // an empty question is not kept
  note.q = i; save(note);
  showPage(note);
}

function openNote(n) {
  if (note && note !== n) leave();
  note = n; store('-open', n.id);
  $('title').value = n.title;
  $('when').textContent = new Date(n.edited).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  $('gone').hidden = !n.deleted; page.inert = $('title').inert = !!n.deleted;
  showPage(n);
  if (!roomy()) side(false);
  list();
}
// An untouched note is not worth keeping
function leave() {
  if (typed) commit();
  rows().forEach(li => { if (li.pending) { clearTimeout(li.wait); readInk(li); } });
  if (isEmpty(note)) erase(note);
}
function erase(n) {
  notes = notes.filter(x => x !== n); dirty.delete(n);
  run_('readwrite', s => { s.delete(n.id); }).catch(() => toast('Could not delete that note'));
}
function newNote() {
  if (note && isEmpty(note) && !note.deleted) return openNote(note);
  const at = Date.now();
  const n = { id: `${at}-${Math.random().toString(36).slice(2, 8)}`, title: '', folder: folder === BIN ? null : folder, made: at, edited: at, deleted: 0, qs: [{ lines: [''], ink: [[]] }], q: 0 };
  notes.push(n);
  if (folder === BIN) folder = null;
  openNote(n);
}
const shown = () => {
  const q = $('find').value.trim().toLowerCase();
  return notes.filter(n => (folder === BIN ? n.deleted : !n.deleted && (!folder || n.folder === folder))
    && (!q || `${n.title} ${n.qs.flatMap(q => q.lines).join(' ')}`.toLowerCase().includes(q))).sort((a, b) => b.edited - a.edited);
};
const openNext = () => { const n = shown()[0]; n ? openNote(n) : newNote(); };

function group(at) {
  const start = new Date().setHours(0, 0, 0, 0);
  if (at >= start) return 'Today';
  if (at >= start - DAY) return 'Yesterday';
  if (at >= start - 7 * DAY) return 'Previous 7 days';
  if (at >= start - 30 * DAY) return 'Previous 30 days';
  return new Date(at).toLocaleString('en-GB', { month: 'long', year: 'numeric' });
}
const stamp = at => group(at) === 'Today' ? new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : new Date(at).toLocaleDateString('en-GB');

// The note as a tiny page: its squares, its margin and the first few lines of working
function thumb(n) {
  const c = document.createElement('canvas'), css = getComputedStyle(document.querySelector('.file-colours')), g = c.getContext('2d'), k = 120 / 520;
  c.width = 120; c.height = 152;
  g.scale(k, k); g.lineCap = g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = css.borderTopColor;
  g.beginPath();
  for (let y = 44; y < 660; y += 44) { g.moveTo(0, y); g.lineTo(520, y); }
  for (let x = 22; x < 520; x += 44) { g.moveTo(x, 0); g.lineTo(x, 660); }
  g.stroke();
  g.fillStyle = css.backgroundColor; g.fillRect(63, 0, 7, 660);
  g.strokeStyle = g.fillStyle = css.color; g.lineWidth = 9; g.font = '600 46px system-ui, sans-serif'; g.textBaseline = 'middle';
  let foot = 0;
  n.qs[0].lines.forEach((line, i) => {
    const ink = n.qs[0].ink[i] || [];
    if (foot > 660) return;
    if (!ink.length) { g.fillText(line, 92, foot + 60); foot += 80; return; }
    for (const s of ink) { g.beginPath(); g.moveTo(s[0][0] + 84, s[0][1] + 24); for (const p of s) { g.lineTo(p[0] + 84, p[1] + 24); foot = Math.max(foot, p[1]); } g.stroke(); }
  });
  c.setAttribute('aria-hidden', 'true');
  return c;
}

function list() {
  $('where').textContent = folder === BIN ? 'Recently Deleted' : folder || 'All Notes';
  const box = $('list'), all = shown(), top = box.scrollTop;
  $('total').textContent = `${all.length} ${all.length === 1 ? 'note' : 'notes'}`;
  box.replaceChildren();
  let head = '';
  for (const n of all) {
    if (group(n.edited) !== head) box.append(el('h2', head = group(n.edited)));
    const b = el('button', '', () => openNote(n)), text = document.createElement('span');
    b.className = 'file'; b.setAttribute('aria-current', n === note);
    const name = nameOf(n);
    text.append(el('b', name), el('small', stamp(n.edited)));
    if (!folder && n.folder) text.append(el('small', n.folder));
    b.append(thumb(n), text);
    box.append(b);
  }
  if (!all.length) box.append(el('p', $('find').value ? 'No notes match that.' : 'No notes here yet.'));
  box.scrollTop = top;
}

const roomy = () => !matchMedia('(max-width: 900px)').matches;
function side(open) { document.body.classList.toggle('side', open); if (roomy()) store('-side', open); }

// ---------- folders ----------

const FOLDER = {
  all: '<rect x="4.5" y="3.5" width="15" height="17" rx="3"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4"/>',
  one: '<path d="M3.5 8V7A2.5 2.5 0 0 1 6 4.5h3L11.2 7H18a2.5 2.5 0 0 1 2.5 2.5V17a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17z"/>',
  bin: '<path d="M4.5 6.5h15M9.5 6.5v-2h5v2M6.5 6.5l.8 11.3a2 2 0 0 0 2 1.9h5.4a2 2 0 0 0 2-1.9l.8-11.3"/>',
  add: '<path d="M12 5v14M5 12h14"/>', none: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
};
// Opens beside whatever was tapped. Each choice is [name, value, chosen, how many, icon]
function pickFolder(title, choices, pick, from) {
  const box = $('picker'), at = from.getBoundingClientRect();
  $('pick-title').textContent = title;
  $('choices').replaceChildren(...choices.map(([name, value, on, count, icon = 'one']) => {
    const b = el('button', '', () => { box.hidePopover(); pick(value); });
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${FOLDER[icon]}</svg>`;
    b.append(el('span', name));
    if (count !== undefined) b.append(el('small', count));
    b.className = 'item'; b.setAttribute('aria-current', !!on);
    return b;
  }));
  box.showPopover();
  box.style.left = `${Math.max(12, Math.min(at.left, innerWidth - box.offsetWidth - 14))}px`;
  box.style.top = `${at.bottom + 8}px`;
}
function addFolder(then) {
  $('folder-name').value = ''; $('maker').returnValue = ''; $('maker').showModal();
  $('maker').onclose = () => {
    const name = $('folder-name').value.trim().slice(0, 60);
    if ($('maker').returnValue !== 'ok' || !name) return;
    if (!folders.includes(name)) { folders = [...folders, name].sort((a, b) => a.localeCompare(b)); store('-folders', folders); }
    then(name);
  };
}
const go = f => { folder = f; $('find').value = ''; list(); };
$('where-button').onclick = () => {
  const count = f => notes.filter(n => !n.deleted && n.folder === f).length;
  pickFolder('Folders', [
    ['All Notes', null, !folder, notes.filter(n => !n.deleted).length, 'all'], ...folders.map(f => [f, f, folder === f, count(f)]), ['Recently Deleted', BIN, folder === BIN, notes.filter(n => n.deleted).length, 'bin'], ['New Folder…', '\u0000new', false, undefined, 'add'],
    ...(folder && folder !== BIN ? [[`Remove “${folder}” (its notes stay)`, '\u0000drop', false, undefined, 'none']] : []),
  ], v => {
    if (v === '\u0000new') return addFolder(go);
    if (v === '\u0000drop') {
      for (const n of notes) if (n.folder === folder) { n.folder = null; save(n); }
      folders = folders.filter(f => f !== folder); store('-folders', folders);
      return go(null);
    }
    go(v);
  }, $('where-button'));
};
$('move').onclick = () => {
  $('menu').hidePopover();
  const to = f => { note.folder = f; save(note); list(); toast(f ? `Moved to ${f}` : 'Moved to All Notes'); };
  pickFolder('Move to', [['No folder', null, !note.folder, undefined, 'none'], ...folders.map(f => [f, f, note.folder === f]), ['New Folder…', '\u0000new', false, undefined, 'add']], v => v === '\u0000new' ? addFolder(to) : to(v), document.querySelector('[popovertarget="menu"]'));
};
$('bin').onclick = () => {
  $('menu').hidePopover();
  if (note.deleted) return;
  if (!isEmpty(note)) { note.deleted = Date.now(); save(note); toast('Moved to Recently Deleted'); }
  openNext();
};
$('recover').onclick = () => { note.deleted = 0; save(note); folder = null; openNote(note); };
$('forever').onclick = () => $('sure').showModal();
$('sure').onclose = () => {
  if ($('sure').returnValue !== 'ok') return;
  $('sure').returnValue = '';
  const n = note; note = null; erase(n); openNext();
};

$('find').oninput = list;
$('title').oninput = () => { note.title = $('title').value; note.edited = Date.now(); save(note); };
$('title').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('title').blur(); if (tool === 'keyboard') inputs()[0].focus(); } };
for (const b of document.querySelectorAll('.new')) b.onclick = newNote;
for (const b of document.querySelectorAll('.toggle')) b.onclick = () => side(!document.body.classList.contains('side'));
$('shade').onclick = () => side(false);

async function start() {
  db = await openDb();
  notes = (await run_('readonly', s => s.getAll())).map(modern);
  for (const n of notes) if (n.deleted && n.deleted < Date.now() - 30 * DAY) erase(n);
  const old = recall('', null); // the single page from before there were notes
  if (!recall('-moved', false)) {
    const n = { id: 'first', title: '', folder: null, made: Date.now(), edited: Date.now(), deleted: 0, lines: [], ink: [] };
    if (Array.isArray(old)) { const ink = recall('-ink', []); n.lines = old.map(String); n.ink = old.map((_, i) => ink[i] || []); }
    modern(n);
    if (n.qs[0].lines.length && !isEmpty(n)) { notes.push(n); await run_('readwrite', s => { s.put(n); }); }
    store('-moved', true);
  }
  navigator.storage?.persist?.();
  const last = notes.find(n => n.id === recall('-open', '') && !n.deleted);
  last ? openNote(last) : openNext();
}
