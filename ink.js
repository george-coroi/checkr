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
  for (let i = 0; i < SIZE - 2; i++) { f[i] = Math.sqrt(Math.max(0, f[i]) / (total || 1)); norm += f[i] * f[i]; }
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < SIZE - 2; i++) f[i] /= norm;
  f[SIZE - 2] = 0.35 * b.w / size; f[SIZE - 1] = 0.35 * b.h / size;
  return f;
}

// A Pencil sends hundreds of points a second, each a hair out of place, and the network looks at directions.
// So each short stretch of ink becomes one point, the average of the points in it.
const STRETCH = 0.06;
function even(s) {
  const b = boxOf([s]), step = STRETCH * Math.max(b.w, b.h);
  if (s.length < 5 || !step) return s;
  const out = [s[0]];
  let x = 0, y = 0, n = 0, from = s[0];
  for (const p of s) {
    x += p[0]; y += p[1]; n++;
    if (Math.hypot(p[0] - from[0], p[1] - from[1]) >= step) { out.push([x / n, y / n]); x = y = n = 0; from = p; }
  }
  out.push(s.at(-1));
  return out;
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
function classify(strokes, brain, most = 5) {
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
    if (on[net.classes.indexOf(m.c)] !== false) cost.set(m.c, Math.min(cost.get(m.c) ?? 9, 0.02 + Math.max(0, 1 - same - OWN) * STEEP));
  }
  return [...cost].sort((a, b) => a[1] - b[1]).slice(0, most);
}
// Measured on 60 people: your own symbol lands within about 0.2 of the one you taught, anything else starts at about 0.25.
// So being near counts for a lot and being half near counts for nothing; a gentle slope here once made teaching harmful.
const OWN = 0.13;
const STEEP = 25;
const learn = (c, strokes, net) => ({ c, h: [...run(net, features(strokes.map(even))).hidden].map(v => +v.toFixed(3)) });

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

// ---------- words: sin, cos, tan, log, ln ----------

// The network knows single symbols, so a word is read letter by letter with every letter allowed
const WORDS = ['sin', 'cos', 'tan', 'log', 'ln'];
const BEND = 0.02;
const MOST = 6;       // a word that needs more doubt than this is not one
const GAP = 1.3;      // letters further apart than this are not one word
const BONUS = 3.5;    // a whole word is likelier than the odd signs it would otherwise be
const LOOKS = { s: 's5', i: 'i1', n: 'nh', c: 'c(', t: 't+', a: 'a', o: 'o0', l: 'l1(', g: 'g9y' };
const ANY = 'abcdefghijklmnopqrstuvwxyz';
function word(group, H, read, words = WORDS) {
  const n = group.length, names = read;
  H = Math.max(...group.map(g => g.b.h)); // sizes are judged against the word itself
  const tiny = g => Math.max(g.b.w, g.b.h) < 0.22 * H;
  const look = (c, a, b) => {
    const part = group.slice(a, b);
    if (c === 'l' && part.length === 1 && part[0].b.w < 0.35 * part[0].b.h) return 0.4;
    if (c === 'i') { // a short stick, with or without its dot
      const dots = part.filter(tiny), stick = part.filter(g => !dots.includes(g));
      if (stick.length !== 1 || dots.length > 1 || stick[0].b.w > (dots.length ? 1.6 : 0.8) * stick[0].b.h || (dots[0] && dots[0].b.cy > stick[0].b.cy)) return 9;
      return Math.min(dots.length ? 0.2 : 1, names(a, b).get('i') ?? 9);
    }
    if (part.some(tiny)) return 9; // only an i has a dot
    const all = names(a, b);
    return Math.min(...[...LOOKS[c]].map((x, i) => (all.get(x) ?? 9) + (i ? 0.6 : 0)));
  };
  let best = null;
  for (const w of words) {
    // cost[j]: the cheapest way for the letters so far to use up the first j strokes
    let cost = [{ sum: 0, worst: 0, ends: [0] }];
    for (const c of w) {
      const next = [];
      for (let j = 1; j <= n; j++) for (let k = 1; k <= 3 && k <= j; k++) {
        const from = cost[j - k];
        if (!from) continue;
        const x = look(c, j - k, j);
        if (x < 6 && from.sum + x < (next[j]?.sum ?? Infinity)) next[j] = { sum: from.sum + x, worst: Math.max(from.worst, x), ends: [...from.ends, j] };
      }
      cost = next;
    }
    const got = cost[n];
    if (!got || got.sum > MOST || (best && got.sum >= best.sum)) continue;
    const box = w.split('').map((_, i) => boxOf(group.slice(got.ends[i], got.ends[i + 1]).map(g => g.s)));
    // letters sit side by side, and 109 is only "log" when the o is small and the g hangs down
    if (box.some((b, i) => i && (b.x0 - box[i - 1].x1 > GAP * H || b.cx <= box[i - 1].cx))) continue;
    if (w === 'log' && !(box[1].h < 0.75 * box[0].h && box[2].y1 > box[0].y1 + 0.12 * box[0].h)) continue;
    if (w === 'ln' && !(box[1].h < 0.75 * box[0].h && Math.abs(box[1].y1 - box[0].y1) < 0.3 * box[0].h)) continue;
    if (w !== 'log' && w !== 'ln' && box.some(b => b.cy < box[2].y0 - 0.5 * box[2].h || b.cy > box[2].y1 + 0.5 * box[2].h)) continue; // not up in a power
    best = { w, sum: got.sum, worst: got.worst, ends: got.ends };
  }
  return best;
}
// A word you copied out teaches the letters in it: [[letter, strokes], ...], or none if they run together
function lettersOf(w, strokes, brain) {
  const group = strokes.map(even).map(s => ({ s, b: boxOf([s]) })).sort((a, b) => a.b.cx - b.b.cx);
  const got = word(group, boxOf(strokes).h, (a, b) => new Map(classify(group.slice(a, b).map(g => g.s), { ...brain, letters: ANY }, 40)), [w]);
  return got ? [...w].map((c, i) => [c, group.slice(got.ends[i], got.ends[i + 1]).map(g => g.s)]) : [];
}
// ∫ is one tall stroke from top right to bottom left that bends one way, then the other
function isIntegral({ s, b }) {
  if (s.length < 5 || b.h < 1.6 * b.w) return false;
  const p = s[0][1] < s.at(-1)[1] ? s : [...s].reverse(), [x0, y0] = p[0], [x1, y1] = p.at(-1);
  if (x0 < b.cx || x1 > b.cx || y0 > b.y0 + 0.4 * b.h || y1 < b.y1 - 0.4 * b.h) return false;
  const off = part => { // how far the ink strays from the straight line between its ends
    const q = p.filter(([, y]) => part ? y > b.cy : y <= b.cy).map(([x, y]) => x - (x0 + (x1 - x0) * (y - y0) / (y1 - y0 || 1)));
    return q.reduce((a, c) => a + c, 0) / (q.length || 1);
  };
  return off(0) < -BEND * b.h && off(1) > BEND * b.h;
}

// Splits loose strokes into symbols: tries every way of joining neighbours and keeps the closest match overall
// How odd it would be for one symbol to follow another on the line: x9, )4, sin= and 5. are all likelier to be misread
const ODD = 1;
function odd(p, s) {
  const a = p?.names[0][0] ?? '', b = s?.names[0][0] ?? '';
  const num = c => /^\d$/.test(c), word = c => WORDS.includes(c), let_ = c => /^[a-z]$/.test(c);
  let cost = b === '<' || b === '>' ? 0.4 * ODD : b === 'π' ? 0.25 * ODD : 0;
  if (!s) return /^[+\-=(.]$/.test(a) || word(a) ? 0.5 * ODD : 0;
  if (!p) return b === ')' || b === '=' ? 0.5 * ODD : b === '.' ? 0.5 * ODD : 0;
  const over = Math.min(p.b.x1, s.b.x1) - Math.max(p.b.x0, s.b.x0) > 0.45 * Math.min(p.b.w, s.b.w); // stacked, as in ±
  const up = s.b.y1 < p.b.y0 + 0.62 * p.b.h || p.b.y1 < s.b.y0 + 0.5 * s.b.h; // a power, or back down from one
  if (over || up) return cost;
  if ((a === ')' || let_(a)) && num(b)) cost += ODD;
  if (b === 'ln' && (num(a) || let_(a))) cost += ODD;
  if (word(a) && !(num(b) || let_(b) || b === '(' || b === '√' || b === 'π')) cost += ODD;
  if (b === '.' && !num(a)) cost += 0.7 * ODD;
  if (a === '.' && !num(b)) cost += 1.2 * ODD;
  if (/^[+\-=<>(]$/.test(a) && /^[+=<>)]$/.test(b)) cost += ODD;
  return cost;
}
const b_h = g => g.b.h;
function symbols(items, brain, H) {
  const it = [...items].sort((a, b) => a.b.cx - b.b.cx), n = it.length, any = { ...brain, letters: ANY };
  const memo = {}, letters = (a, b) => memo[a * 99 + b] ??= new Map(classify(it.slice(a, b).map(g => g.s), any, 12));
  const tallest = g => n < 3 || b_h(g) > 1.2 * Math.max(...it.filter(o => o !== g && !isIntegral(o)).map(b_h).sort((a, b) => a - b).slice(0, Math.ceil(n * 0.7)), 0);
  const best = [new Map([['', { cost: 0, list: [] }]])];
  // Adds a symbol to every way of reading what came before it, and keeps the best for each ending
  const extend = (i, k, cost, sym) => {
    for (const from of best[i - k].values()) {
      const c = from.cost + cost + SPLIT + cut[i - k] + odd(from.list.at(-1), sym), key = sym.names[0][0];
      if (c < (best[i].get(key)?.cost ?? Infinity)) best[i].set(key, { cost: c, list: [...from.list, sym] });
    }
  };
  // cut[i]: the cost of the pairs that a split before stroke i would separate
  const cut = Array(n + 1).fill(0);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < Math.min(n, i + 3); j++) {
    const c = crossing(it[i], it[j]) ? CROSS : gap(it[i], it[j]) < 0.07 * H ? TOUCH : 0;
    if (c) for (let k = i + 1; k <= j; k++) cut[k] += c;
  }
  // Two level bars, one above the other, are = and nothing else may take one of them. The same goes for a point
  const bar = g => g.b.w > 2.2 * g.b.h && g.b.w > 0.15 * H, speck = g => Math.max(g.b.w, g.b.h) < 0.1 * H;
  const twin = it.map((g, i) => it.findIndex((o, j) => Math.abs(i - j) === 1 && bar(g) && bar(o)
    && Math.min(g.b.x1, o.b.x1) - Math.max(g.b.x0, o.b.x0) > 0.5 * Math.max(g.b.w, o.b.w) && Math.abs(g.b.cy - o.b.cy) < 0.7 * H));
  const splits = (from, to) => it.slice(from, to).some((g, n) => { const t = twin[from + n]; return t >= 0 && (t < from || t >= to || to - from > 2); });
  for (let i = 1; i <= n; i++) {
    best[i] = new Map();
    for (let k = 1; k <= 3 && k <= i; k++) {
      const group = it.slice(i - k, i);
      const equals = k === 2 && twin[i - 1] === i - 2;
      if (!equals && k > 1 && (!touching(group, 0.12 * H) || splits(i - k, i) || (group.some(speck) && !group.every(speck)))) continue;
      const strokes = group.map(g => g.s), b = boxOf(strokes);
      const dot = Math.max(b.w, b.h) < 0.16 * H;
      const flat = k === 1 && b.w > 2.5 * b.h;
      if (k === 1 && twin[i - 1] >= 0) continue;
      const names = equals ? [['=', 0]] : dot ? [['.', 0.02]] : flat ? [['-', 0.02]] : classify(strokes, brain);
      if (!brain.simple && k === 1 && tallest(group[0]) && isIntegral(group[0])) names.unshift(['∫', Math.min(0.1, names[0][1])]); // and if there is no dx, the next choice stands
      // )( is two brackets unless the strokes meet, when it is an x
      if (k === 2 && names[0][0] === 'x' && !crossing(group[0], group[1]) && gap(group[0], group[1]) > 0.04 * H && Math.min(group[0].b.h, group[1].b.h) > 1.08 * H) names.forEach(m => { if (m[0] === 'x') m[1] += 3; }), names.sort((a, b) => a[1] - b[1]);
      extend(i, k, names[0][1], { names, b, strokes });
      if (names[1] && names[1][1] - names[0][1] < 3) extend(i, k, names[1][1], { names: [names[1], names[0], ...names.slice(2)], b, strokes });
    }
    for (let k = 2; k <= 6 && k <= i && !brain.simple; k++) {
      const group = it.slice(i - k, i), got = !splits(i - k, i) && word(group, H, (a, b) => letters(i - k + a, i - k + b));
      if (!got) continue;
      const strokes = group.map(g => g.s);
      extend(i, k, got.sum - BONUS, { names: [[got.w, got.worst]], b: boxOf(strokes), strokes });
    }
  }
  const last = [...best[n].values()].map(e => [e.cost + odd(e.list.at(-1), null), e.list]).sort((a, b) => a[0] - b[0])[0];
  return pair(last[1]);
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

// dy/dx and d/dx, written as fractions
function derivative(bar, brain, H) {
  if (bar.above.length > 5 || bar.below.length > 6 || bar.below.length < 2) return null;
  const only = { ...brain, letters: 'dxy' }, read = side => symbols(side, only, H).map(s => s.names[0][1] < 1.5 ? s.names[0][0] : '?').join('');
  const top = read(bar.above);
  return (top === 'd' || top === 'dy') && read(bar.below) === 'dx' ? top + '/dx' : null;
}

// Reads strokes into a list of tokens {names, strokes} or plain strings
function layout(items, brain, H) {
  if (!items.length) return [];
  const bar = findBar(items), root = findRoot(items);
  let part = null;
  if (bar && !(root && root.inside.includes(bar.bar))) {
    const rate = derivative(bar, brain, H);
    part = { b: bar.bar.b, used: [bar.bar, ...bar.above, ...bar.below],
      out: rate ? [rate] : ['((', ...layout(bar.above, brain, H), ')/(', ...layout(bar.below, brain, H), '))'] };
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
    if (!raised) base = name(s) === '∫' || isOp(s) || COMPARE.includes(name(s) || ' ') ? null : s;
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
  strokes = strokes.filter(s => s.length).map(even);
  const tall = strokes.some(s => isIntegral({ s, b: boxOf([s]) }));
  const got = readOnce(strokes, tall ? { ...brain, letters: brain.letters + 'dc' } : brain, valid, fits); // ∫ will end in dx
  // Words and ∫ have to earn their place: if the line makes no sense with them, read it without
  if (/[a-z]{2}|∫/.test(got.text) ? got.sure === undefined : tall) return readOnce(strokes, { ...brain, simple: true }, valid, fits);
  return got;
}
function readOnce(strokes, brain, valid, fits) {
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

if (typeof module !== 'undefined') module.exports = { features, unpack, learn, classify, read, boxOf, lettersOf };
