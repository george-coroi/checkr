// Turns pen strokes into a line of maths, on the device, with no outside service.
// A small neural network (model.js, trained by train/train.cjs) names each symbol,
// then position decides powers, fractions and roots. A stroke is [[x, y], ...].

const GRID = 7, DIRS = 8, SIZE = GRID * GRID * DIRS + 2;

const boxOf = strokes => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of strokes) for (const [x, y] of s) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
};

// A shape as numbers: how much ink runs in each of 8 directions, in each cell of a 7 by 7 grid.
// It ignores size and stroke order.
function features(strokes) {
  const b = boxOf(strokes), size = Math.max(b.w, b.h) || 1, f = new Float32Array(SIZE);
  let total = 0;
  for (const s of strokes) for (let i = 1; i < s.length; i++) {
    const dx = (s[i][0] - s[i - 1][0]) / size, dy = (s[i][1] - s[i - 1][1]) / size;
    const len = Math.hypot(dx, dy);
    if (!len) continue;
    const a = ((Math.atan2(dy, dx) / Math.PI / 2 + 2) % 1) * DIRS, d0 = Math.floor(a) % DIRS, da = a - Math.floor(a);
    const n = Math.ceil(len / 0.05);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      const gx = ((s[i - 1][0] - b.cx) / size + dx * t + 0.5) * (GRID - 1), gy = ((s[i - 1][1] - b.cy) / size + dy * t + 0.5) * (GRID - 1);
      const ix = Math.min(GRID - 2, Math.max(0, Math.floor(gx))), iy = Math.min(GRID - 2, Math.max(0, Math.floor(gy)));
      const fx = gx - ix, fy = gy - iy;
      for (const [cx, wx] of [[ix, 1 - fx], [ix + 1, fx]]) for (const [cy, wy] of [[iy, 1 - fy], [iy + 1, fy]]) {
        const at = (cy * GRID + cx) * DIRS, w = wx * wy * len / n;
        f[at + d0] += w * (1 - da);
        f[at + (d0 + 1) % DIRS] += w * da;
      }
    }
    total += len;
  }
  let norm = 0;
  for (let i = 0; i < SIZE - 2; i++) { f[i] = Math.sqrt(f[i] / (total || 1)); norm += f[i] * f[i]; }
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < SIZE - 2; i++) f[i] /= norm;
  f[SIZE - 2] = 0.35 * b.w / size; f[SIZE - 1] = 0.35 * b.h / size;
  return f;
}

// The network: features -> one hidden layer -> a score for each symbol, plus "?" for "not one whole symbol"
function unpack(m) {
  const part = ({ data, scale }) => {
    const raw = atob(data), out = new Float32Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = ((raw.charCodeAt(i) << 24) >> 24) * scale;
    return out;
  };
  return { classes: [...m.classes], H: m.H, W1: part(m.W1), B1: part(m.B1), W2: part(m.W2), B2: part(m.B2) };
}
function run(net, f) {
  const { H, W1, B1, W2, B2, classes } = net, hidden = new Float32Array(H);
  let size = 0;
  for (let j = 0; j < H; j++) {
    let v = B1[j];
    for (let i = 0, o = j * SIZE; i < SIZE; i++) v += W1[o + i] * f[i];
    hidden[j] = Math.max(0, v); size += hidden[j] ** 2;
  }
  const scores = classes.map((_, k) => { let v = B2[k]; for (let j = 0; j < H; j++) v += W2[k * H + j] * hidden[j]; return v; });
  size = Math.sqrt(size) || 1;
  return { scores, hidden: hidden.map(v => v / size) };
}

// brain: {net, letters: 'xy', mine: [{c, h}]}, where mine holds brain learnt from your corrections.
// Returns [[symbol, cost], ...], cheapest first; cost is -log(chance)
function classify(strokes, brain) {
  const { net, letters, mine } = brain, { scores, hidden } = run(net, features(strokes));
  const on = net.classes.map(c => !/[a-z]/.test(c) || letters.includes(c));
  const top = Math.max(...scores.filter((_, i) => on[i]));
  let sum = 0;
  scores.forEach((v, i) => { if (on[i]) sum += Math.exp(v - top); });
  const cost = new Map();
  net.classes.forEach((c, i) => { if (on[i] && c !== '?') cost.set(c, Math.min(9, top - scores[i] + Math.log(sum))); });
  for (const m of mine) {
    let same = 0;
    for (let j = 0; j < hidden.length; j++) same += hidden[j] * m.h[j];
    cost.set(m.c, Math.min(cost.get(m.c) ?? 9, MINE * (1 - same)));
  }
  return [...cost].sort((a, b) => a[1] - b[1]).slice(0, 5);
}
const MINE = 2;       // how far a shape may be from one of yours before the network is trusted instead
const learn = (c, strokes, net) => ({ c, h: [...run(net, features(strokes)).hidden].map(v => +v.toFixed(3)) });

// ---------- layout ----------

const SPLIT = 0.5;    // cost of each extra symbol, so 4 is not read as "L" and "1"
const CROSS = 6;      // cost of reading strokes that cross as separate symbols
const TOUCH = 1;      // the same, for strokes that only just meet
const RAISE = 0.55;   // how far down the symbol before it a minus may sit and still belong to a power

const gap = (a, b) => {
  let m = Infinity;
  for (const p of a.s) for (const q of b.s) m = Math.min(m, (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2);
  return Math.sqrt(m);
};
function crossing(a, b) {
  if (a.b.x0 > b.b.x1 || b.b.x0 > a.b.x1 || a.b.y0 > b.b.y1 || b.b.y0 > a.b.y1) return false;
  const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  for (let i = 1; i < a.s.length; i++) for (let j = 1; j < b.s.length; j++) {
    const [p, q, r, s] = [a.s[i - 1], a.s[i], b.s[j - 1], b.s[j]];
    if (side(p, q, r) * side(p, q, s) < 0 && side(r, s, p) * side(r, s, q) < 0) return true;
  }
  return false;
}
const isFlat = b => b.w > 3 * b.h;
const spans = (bar, b) => b.cx > bar.x0 - 0.05 * bar.w && b.cx < bar.x1 + 0.05 * bar.w;

// The long line of a fraction has ink above and below it
function findBar(items) {
  let best = null;
  for (const it of items) {
    if (!isFlat(it.b)) continue;
    const near = items.filter(o => o !== it && spans(it.b, o.b));
    const above = near.filter(o => o.b.cy < it.b.cy), below = near.filter(o => o.b.cy > it.b.cy);
    if (!above.length || !below.length) continue;
    const real = g => g.some(o => !isFlat(o.b) || o.b.w < 0.7 * it.b.w);
    if (!real(above) || !real(below)) continue;
    // ink crossing the bar means it belongs to a letter, like the middle of a plus sign
    if (near.some(o => o.b.y0 < it.b.cy - 0.25 * o.b.h && o.b.y1 > it.b.cy + 0.25 * o.b.h)) continue;
    if (!best || it.b.w > best.bar.b.w) best = { bar: it, above, below };
  }
  return best;
}

// √ dips, climbs, then runs right over the top of what it covers
function findRoot(items) {
  let best = null;
  for (const it of items) {
    const s = it.s, b = it.b;
    if (s.length < 5 || b.w < 0.6 * b.h) continue;
    let low = 0;
    s.forEach((p, i) => { if (p[1] > s[low][1]) low = i; });
    if (s[low][0] > b.x0 + 0.5 * b.w || low === s.length - 1) continue;
    const up = s.findIndex((p, i) => i > low && p[1] < b.y0 + 0.3 * b.h);
    if (up < 0) continue;
    const top = s.slice(up);
    if (top.at(-1)[0] < b.x1 - 0.1 * b.w || top.some(p => p[0] < b.x0 + 0.85 * b.w && p[1] > b.y0 + 0.45 * b.h)) continue;
    if (top.at(-1)[0] - top[0][0] < 0.4 * b.w) continue;
    const inside = items.filter(o => o !== it && o.b.cx > (s[low][0] + s[up][0]) / 2 && o.b.cx < b.x1 + 0.05 * b.w
      && o.b.y0 > b.y0 - 0.1 * b.h && o.b.cy < b.y1 + 0.3 * b.h && !crossing(o, it));
    if (!inside.length) continue;
    if (!best || b.w > best.root.b.w) best = { root: it, inside };
  }
  return best;
}

// Splits loose strokes into symbols: tries every way of joining neighbours and keeps the closest match overall
function symbols(items, brain, H) {
  const it = [...items].sort((a, b) => a.b.cx - b.b.cx), n = it.length;
  const best = [{ cost: 0, list: [] }];
  // cut[i]: the cost of the pairs that a split before stroke i would separate
  const cut = Array(n + 1).fill(0);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < Math.min(n, i + 3); j++) {
    const c = crossing(it[i], it[j]) ? CROSS : gap(it[i], it[j]) < 0.07 * H ? TOUCH : 0;
    if (c) for (let k = i + 1; k <= j; k++) cut[k] += c;
  }
  for (let i = 1; i <= n; i++) {
    best[i] = { cost: Infinity };
    for (let k = 1; k <= 3 && k <= i; k++) {
      const group = it.slice(i - k, i);
      if (k > 1 && !touching(group, 0.12 * H)) continue;
      const strokes = group.map(g => g.s), b = boxOf(strokes);
      const dot = Math.max(b.w, b.h) < 0.16 * H;
      const flat = k === 1 && b.w > 2.5 * b.h;
      const names = dot ? [['.', 0.02]] : flat ? [['-', 0.02]] : classify(strokes, brain);
      const cost = best[i - k].cost + names[0][1] + SPLIT + cut[i - k];
      if (cost < best[i].cost) best[i] = { cost, list: [...best[i - k].list, { names, b, strokes }] };
    }
  }
  return pair(best[n].list);
}
const touching = (group, gap) => {
  const seen = [group[0]];
  for (let grew = true; grew;) {
    grew = false;
    for (const g of group) if (!seen.includes(g) && seen.some(o =>
      g.b.x0 - gap < o.b.x1 && o.b.x0 - gap < g.b.x1 && g.b.y0 - gap < o.b.y1 && o.b.y0 - gap < g.b.y1)) { seen.push(g); grew = true; }
  }
  return seen.length === group.length;
};

// Two marks stacked make one sign: = ± ≤ ≥
const STACK = { '--': '=', '+-': '±', '<-': '≤', '>-': '≥' };
function pair(list) {
  const out = [];
  for (const s of list) {
    const p = out.at(-1);
    if (p && Math.min(p.b.x1, s.b.x1) - Math.max(p.b.x0, s.b.x0) > 0.45 * Math.min(p.b.w, s.b.w)) {
      const [hi, lo] = p.b.cy < s.b.cy ? [p, s] : [s, p], c = STACK[hi.names[0][0] + lo.names[0][0]];
      if (c) { out[out.length - 1] = { names: [[c, 0]], b: boxOf([...p.strokes, ...s.strokes]), strokes: [...p.strokes, ...s.strokes] }; continue; }
    }
    out.push(s);
  }
  return out;
}

// Reads strokes into a list of tokens {names, strokes} or plain strings
function layout(items, brain, H) {
  if (!items.length) return [];
  const bar = findBar(items), root = findRoot(items);
  let part = null;
  if (bar && !(root && root.inside.includes(bar.bar))) {
    part = { b: bar.bar.b, used: [bar.bar, ...bar.above, ...bar.below],
      out: ['((', ...layout(bar.above, brain, H), ')/(', ...layout(bar.below, brain, H), '))'] };
  } else if (root) {
    part = { b: root.root.b, used: [root.root, ...root.inside], out: ['√(', ...layout(root.inside, brain, H), ')'] };
  }
  // Swap a finished fraction or root for one block, then read the rest around it
  if (part) {
    const b = boxOf(part.used.map(u => u.s));
    const rest = items.filter(i => !part.used.includes(i));
    return layout([...rest, { b, s: [], block: part.out, bar: bar && part.b }], brain, H);
  }
  const loose = items.filter(i => !i.block), blocks = items.filter(i => i.block);
  const row = [];
  // Blocks cut the row, so symbols are never joined across one
  const cuts = blocks.map(b => b.b.cx).sort((a, b) => a - b);
  for (let k = 0; k <= cuts.length; k++) {
    const seg = loose.filter(i => i.b.cx > (cuts[k - 1] ?? -Infinity) && i.b.cx <= (cuts[k] ?? Infinity));
    if (seg.length) row.push(...symbols(seg, brain, H));
  }
  row.push(...blocks);
  row.sort((a, b) => a.b.cx - b.b.cx);
  return powers(row, H);
}

const OPS = '+-±/.';
const COMPARE = '=<>≤≥';
function powers(row, H) {
  const out = [];
  let base = null, open = false;
  const name = s => s.block ? '' : s.names[0][0];
  const isOp = s => !s.block && OPS.includes(name(s));
  // y hangs below the line, so only its top part counts
  const tall = s => (name(s) === 'y' ? 0.6 : 1) * s.b.h;
  const high = s => s.b.y1 < base.b.y0 + 0.62 * tall(base) && s.b.cy < base.b.y0 + 0.3 * tall(base);
  row.forEach((s, i) => {
    let raised = false;
    if (base && (s.block || !COMPARE.includes(name(s)))) {
      if (isOp(s)) { // a sign goes up only if what follows it is up too
        const next = row.slice(i + 1).find(n => !isOp(n));
        raised = s.b.cy < base.b.y0 + RAISE * tall(base) && !!next && (next.block || !COMPARE.includes(name(next))) && high(next);
      } else raised = high(s);
    }
    if (raised && !open) { out.push('^('); open = true; }
    if (!raised && open) { out.push(')'); open = false; }
    if (s.block) out.push(...s.block); else out.push(s);
    if (!raised) base = isOp(s) || COMPARE.includes(name(s) || ' ') ? null : s;
  });
  if (open) out.push(')');
  return out;
}

// ---------- choosing the words ----------

function toText(tokens, pick = []) {
  let k = 0;
  const cs = tokens.map(t => typeof t === 'string' ? t : t.names[pick[k++] || 0][0]);
  let s = cs.join('');
  return s.replace(/([\d)])x(?=\d)/g, '$1×')      // 3 x 4 is a times sign
    .replace(/([\d)])\.(?=[a-z])/g, '$1, ');      // a dot before a letter is a comma: x = 2, x = 3
}

// Tries the likeliest readings in order until one is proper maths
// fits (optional) says whether a reading agrees with the line above. A close second choice that
// agrees wins, because a misread symbol is likelier than a slip that looks almost the same.
const TRUST = 2;
const SURE = 1;       // every symbol must cost less than this before the live check speaks up about a line
function read(strokes, brain, valid, fits) {
  strokes = strokes.filter(s => s.length);
  if (!strokes.length) return { text: '', symbols: [] };
  const items = strokes.map(s => ({ s, b: boxOf([s]) }));
  const tall = items.map(i => Math.max(i.b.h, 0.5 * i.b.w * !isFlat(i.b))).sort((a, b) => a - b);
  const H = tall[Math.floor(tall.length * 0.7)] || 1;
  const tokens = layout(items, brain, H), syms = tokens.filter(t => typeof t !== 'string');
  const queue = [{ cost: 0, pick: [], from: 0 }];
  let first = null;
  for (let tries = 0; tries < 60 && queue.length; tries++) {
    queue.sort((a, b) => a.cost - b.cost);
    const q = queue.shift(), text = toText(tokens, q.pick);
    if (first && q.cost - first.cost > TRUST) break;
    if (valid(text)) {
      const sure = !q.cost && syms.every(s => s.names[0][1] < SURE);
      const got = { cost: q.cost, text, sure, symbols: syms.map((s, i) => ({ c: s.names[q.pick[i] || 0][0], strokes: s.strokes })) };
      if (!fits) return got;
      if (fits(text)) return { ...got, sure: true };
      first ??= got;
    }
    for (let i = q.from; i < syms.length; i++) {
      const n = (q.pick[i] || 0) + 1, names = syms[i].names;
      if (!names[n] || names[n][1] - names[0][1] > 6) continue;
      const pick = q.pick.slice(); pick[i] = n;
      queue.push({ cost: q.cost + names[n][1] - names[n - 1][1], pick, from: i });
    }
  }
  return first || { text: toText(tokens), symbols: syms.map(s => ({ c: s.names[0][0], strokes: s.strokes })) };
}

if (typeof module !== 'undefined') module.exports = { features, unpack, learn, classify, read, boxOf };
