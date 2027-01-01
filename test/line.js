// Reads a whole line of handwriting at once. A small transformer (the design behind large language models) looks at
// every piece of ink together, so each symbol is judged by its neighbours. It runs here, on the device.

// The sums that matter, as 1,525 bytes of WebAssembly (train/line/k2.mjs writes them): about ten times faster than JavaScript
const CORE = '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';
const byteArray = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
function loadReader(m) {
  const bytes = byteArray(m.data), at = {}, SPARE = m.spare || 24e6; // room to work in, for the longest line
  let size = 16;
  // Weights are one byte each, times a scale for each row; rows are padded to a multiple of 4
  for (const [name, n, scale] of m.parts) { const row = n / scale.length; at[name] = size; size += scale.length * Math.ceil(row / 4) * 16; }
  let core = null, f;
  try {
    const memory = new WebAssembly.Memory({ initial: Math.ceil((size + SPARE) / 65536) });
    core = new WebAssembly.Instance(new WebAssembly.Module(byteArray(CORE)), { e: { m: memory } }).exports.linear;
    f = new Float32Array(memory.buffer);
  } catch { f = new Float32Array(Math.ceil((size + SPARE) / 4)); } // an old browser: slower, same answer
  let from = 0;
  for (const [name, n, scale] of m.parts) {
    const row = n / scale.length, wide = Math.ceil(row / 4) * 4;
    scale.forEach((k, r) => { for (let i = 0; i < row; i++) f[at[name] / 4 + r * wide + i] = ((bytes[from++] << 24) >> 24) * k; });
  }
  return { tokens: m.tokens, d: m.d, L: m.L, h: m.h, at, f, core, free: size, habits: m.habits && habitsOf(m.habits) };
}

// How often each symbol follows the few before it, in 90,000 real expressions: [runs of 1 symbol, runs of 2, ...]
const habitsOf = lists => lists.map(([keys, odds], i) => new Map(Array.from(odds, (c, j) => [keys.slice(j * (i + 1), (j + 1) * (i + 1)), -(c.charCodeAt(0) - 40) / 10])));
function usual(habits, line) { // the log of how usual a line of maths is
  const s = `$$$$${line}$`;
  let total = 0;
  for (let i = 4; i < s.length; i++) {
    let odds = -9.9;
    for (let n = 5, less = 0; n > 0; n--, less -= 0.9) { const p = habits[n - 1].get(s.slice(i - n + 1, i + 1)); if (p !== undefined) { odds = p + less; break; } }
    total += odds;
  }
  return total;
}

// ---------- the order things were written in ----------

// People go back to add a sign they forgot, or draw a fraction line last. This puts strokes in reading order instead:
// left to right; top, line, bottom for a fraction; the root sign, then what is under it. (train/line/order.py is the same rule)
const spanOf = s => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const p of s) { if (p[0] < a) a = p[0]; if (p[1] < b) b = p[1]; if (p[0] > c) c = p[0]; if (p[1] > d) d = p[1]; } return [a, b, c, d]; };
function readingOrder(strokes) {
  const all = strokes.map((s, i) => { const [a, b, c, d] = spanOf(s); return { i, s, a, b, c, d, w: c - a, h: d - b, x: (a + c) / 2, y: (b + d) / 2 }; });
  const flat = k => k.h < 0.3 * k.w;
  const isRoot = k => {
    if (k.w < 0.5 * k.h || k.s.length < 4) return false;
    let low = 0; k.s.forEach((p, i) => { if (p[1] > k.s[low][1]) low = i; });
    const end = k.s.at(-1);
    return low > 0 && low < k.s.length - 1 && end[1] < k.b + 0.35 * k.h && end[0] > k.c - 0.15 * k.w && k.s[low][0] < k.a + 0.6 * k.w && k.s[0][1] > k.b + 0.25 * k.h;
  };
  const go = L => {
    if (L.length < 2) return L;
    L = [...L].sort((p, q) => p.a - q.a);
    const cols = []; let end = -Infinity;
    for (const k of L) { if (!cols.length || k.a + Math.min(0.12 * k.w, 2) > end) cols.push([k]); else cols.at(-1).push(k); if (k.c > end) end = k.c; }
    if (cols.length > 1) return cols.flatMap(go);
    const W = end - L[0].a, root = L.find(k => isRoot(k) && k.w > 0.45 * W && L.some(q => q !== k && q.x > k.a + 0.2 * k.w && q.x < k.c && q.y > k.b));
    if (root) {
      const under = L.filter(q => q !== root && q.x > root.a + 0.1 * root.w && q.x < root.c && q.y > root.b - 0.05 * root.h), rest = L.filter(q => q !== root && !under.includes(q)), before = rest.filter(q => q.x < root.x);
      return [...go(before), root, ...go(under), ...go(rest.filter(q => !before.includes(q)))];
    }
    const near_ = k => L.filter(q => q !== k && q.x > k.a - 0.1 * k.w && q.x < k.c + 0.1 * k.w), solid = k => q => q.h > 0.15 * k.w || q.h > 3;
    const bar = L.filter(k => k.w > 0.5 * W && k.h < 0.25 * k.w).sort((p, q) => q.w - p.w).find(k => {
      const o = near_(k), up = o.filter(q => q.y < k.y), down = o.filter(q => q.y >= k.y);
      return up.length && down.length && !(up.every(flat) && down.every(flat)) && up.some(solid(k)) && down.some(solid(k));
    });
    if (bar) {
      const o = near_(bar), out = L.filter(q => q !== bar && !o.includes(q)), before = out.filter(q => q.x < bar.x);
      return [...go(before), ...go(o.filter(q => q.y < bar.y)), bar, ...go(o.filter(q => q.y >= bar.y)), ...go(out.filter(q => !before.includes(q)))];
    }
    // Strokes on top of one another are one symbol, and stay in the order they were drawn
    const sets = [];
    for (const k of L) {
      const s = sets.find(S => S.some(q => Math.min(k.c, q.c) - Math.max(k.a, q.a) >= 0.5 * Math.min(k.w, q.w) - 0.01 && ((k.x > q.a && k.x < q.c) || (q.x > k.a && q.x < k.c))));
      if (s) s.push(k); else sets.push([k]);
    }
    return sets.map(S => ({ S, x: Math.min(...S.map(k => k.x)) })).sort((p, q) => p.x - q.x).flatMap(({ S }) => S.sort((p, q) => p.i - q.i));
  };
  return go(all).map(k => k.i);
}

// ---------- ink into pieces ----------

const PIECE = 0.32, POINTS = 8; // a piece is up to a third of a line height long, drawn with 8 points
function pieces(strokes) {
  const size = (s, k) => { let lo = Infinity, hi = -Infinity; for (const p of s) { if (p[k] < lo) lo = p[k]; if (p[k] > hi) hi = p[k]; } return [lo, hi]; };
  const box = strokes.map(s => [size(s, 0), size(s, 1)]), wide = b => b[0][1] - b[0][0], high = b => b[1][1] - b[1][0];
  const tall = box.map(b => Math.max(high(b), wide(b) > 3 * high(b) ? 0 : 0.5 * wide(b))).sort((a, b) => a - b);
  const H = tall[Math.floor(tall.length * 0.7)] || Math.max(...box.map(b => Math.max(wide(b), high(b)))) || 1;
  const x0 = Math.min(...box.map(b => b[0][0])), y0 = (Math.min(...box.map(b => b[1][0])) + Math.max(...box.map(b => b[1][1]))) / 2;
  const out = [], from = [];
  strokes.forEach((raw, owner) => {
    const s = raw.map(p => [(p[0] - x0) / H, (p[1] - y0) / H]), run = [0];
    for (let i = 1; i < s.length; i++) run.push(run[i - 1] + Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]));
    const L = run.at(-1), k = Math.min(40, Math.max(2, Math.ceil(L / PIECE))), n = k * (POINTS - 1), pts = [];
    for (let q = 0, i = 1; q <= n; q++) {
      const d = L * q / n;
      while (i < s.length - 1 && run[i] < d) i++;
      if (L < 1e-6 || s.length < 2) { pts.push(s[0]); continue; }
      const t = Math.min(1, Math.max(0, (d - run[i - 1]) / (run[i] - run[i - 1] || 1)));
      pts.push([s[i - 1][0] + (s[i][0] - s[i - 1][0]) * t, s[i - 1][1] + (s[i][1] - s[i - 1][1]) * t]);
    }
    for (let j = 0; j < k; j++) { out.push({ p: pts.slice(j * (POINTS - 1), j * (POINTS - 1) + POINTS), first: j === 0, last: j === k - 1 }); from.push(owner); }
  });
  return { out, from };
}
const FX = [0.25, 0.5, 1, 2, 4, 8], FI = [1 / 64, 1 / 32, 1 / 16, 1 / 8, 1 / 4, 1 / 2, 1];
function describe(list) {
  const N = 59, f = new Float32Array(list.length * N), cut = v => Math.max(-4, Math.min(4, v));
  let end = list[0].p[0];
  list.forEach(({ p, first, last }, t) => {
    const xs = p.map(q => q[0]), ys = p.map(q => q[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    let o = t * N;
    for (const [x, y] of p) { f[o++] = (x - cx) * 4; f[o++] = (y - cy) * 4; }
    f[o++] = cut(p[0][0] - end[0]); f[o++] = cut(p[0][1] - end[1]); f[o++] = cy; f[o++] = +first; f[o++] = +last;
    for (const c of [cx, cy]) for (const w of FX) f[o++] = Math.sin(c * w);
    for (const c of [cx, cy]) for (const w of FX) f[o++] = Math.cos(c * w);
    for (const w of FI) f[o++] = Math.sin(t * w);
    for (const w of FI) f[o++] = Math.cos(t * w);
    end = p[POINTS - 1];
  });
  return f;
}

// ---------- the network ----------

// out[t] = W x[t] + b
function linear(net, x, T, n, name, m) {
  const { f, core, at } = net, wide = Math.ceil(n / 4) * 4, X = net.free / 4, Y = X + T * wide, W = at[name + '.weight'] / 4, B = at[name + '.bias'] / 4;
  if (wide === n) f.set(x.subarray(0, T * n), X); else for (let t = 0; t < T; t++) { f.fill(0, X + t * wide, X + (t + 1) * wide); f.set(x.subarray(t * n, (t + 1) * n), X + t * wide); }
  if (core) core(X * 4, T, wide, W * 4, B * 4, m, Y * 4);
  else for (let t = 0; t < T; t++) for (let j = 0; j < m; j++) { let a = f[B + j]; for (let i = 0; i < n; i++) a += f[X + t * wide + i] * f[W + j * wide + i]; f[Y + t * m + j] = a; }
  return f.slice(Y, Y + T * m);
}
function norm(net, x, T, name) {
  const { f, d, at } = net, y = new Float32Array(T * d), G = at[name + '.weight'] / 4, B = at[name + '.bias'] / 4;
  for (let t = 0; t < T; t++) {
    let mean = 0, sq = 0;
    for (let i = 0; i < d; i++) mean += x[t * d + i];
    mean /= d;
    for (let i = 0; i < d; i++) sq += (x[t * d + i] - mean) ** 2;
    const k = 1 / Math.sqrt(sq / d + 1e-5);
    for (let i = 0; i < d; i++) y[t * d + i] = (x[t * d + i] - mean) * k * f[G + i] + f[B + i];
  }
  return y;
}
// Each of T rows looks at M others and takes more from those that matter to it. q, k and v lie in one array, `step` apart, from `at` on
function lookOver(net, T, M, [q, k, v], step, at) {
  const { f, core, d, h } = net, D = d / h, P = Math.ceil(M / 4) * 4, S = 1 / Math.sqrt(D), y = new Float32Array(T * d);
  if (!core) { // an old browser
    const w = new Float32Array(M);
    for (let c = 0; c < h; c++) for (let t = 0; t < T; t++) {
      const Q = t * step + at[0] + c * D;
      let top = -Infinity, sum = 0;
      for (let u = 0; u < M; u++) { const K = u * step + at[1] + c * D; let a = 0; for (let i = 0; i < D; i++) a += q[Q + i] * k[K + i]; w[u] = a * S; if (w[u] > top) top = w[u]; }
      for (let u = 0; u < M; u++) sum += w[u] = Math.exp(w[u] - top);
      for (let u = 0; u < M; u++) { const a = w[u] / sum; if (a < 1e-5) continue; const V = u * step + at[2] + c * D; for (let i = 0; i < D; i++) y[t * d + c * D + i] += a * v[V + i]; }
    }
    return y;
  }
  // The same as two big multiplications: how well each q fits each k, and then the shares times v. Rows are padded to a multiple of 4
  const Q = net.free / 4, K = Q + T * D, V = K + P * D, A = V + D * P, zero = A + T * P, Y = zero + Math.max(P, D);
  f.fill(0, K, A); f.fill(0, zero, Y);
  for (let c = 0; c < h; c++) {
    for (let t = 0; t < T; t++) for (let i = 0, a = t * step + at[0] + c * D, b = Q + t * D; i < D; i++) f[b + i] = q[a + i];
    for (let u = 0; u < M; u++) for (let i = 0, a = u * step + at[1] + c * D, e = u * step + at[2] + c * D, b = K + u * D; i < D; i++) { f[b + i] = k[a + i] * S; f[V + i * P + u] = v[e + i]; }
    core(Q * 4, T, D, K * 4, zero * 4, P, A * 4);
    for (let t = 0, a = A; t < T; t++, a += P) {
      let top = -Infinity, sum = 0;
      for (let u = a; u < a + M; u++) if (f[u] > top) top = f[u];
      for (let u = a; u < a + M; u++) sum += f[u] = Math.exp(f[u] - top);
      for (let u = a; u < a + M; u++) f[u] /= sum;
      for (let u = a + M; u < a + P; u++) f[u] = 0;
    }
    core(A * 4, T, P, V * 4, zero * 4, D, Y * 4);
    for (let t = 0; t < T; t++) for (let i = 0, a = Y + t * D, b = t * d + c * D; i < D; i++) y[b + i] = f[a + i];
  }
  return y;
}
function attend(net, x, T, k) {
  const { d } = net, q = linear(net, x, T, d, k + 'qkv', 3 * d);
  return linear(net, lookOver(net, T, T, [q, q, q], 3 * d, [0, d, 2 * d]), T, d, k + 'o', d);
}
// The chance (as a log) of each token at each piece of ink
function look(net, list) {
  const { d, L } = net, T = list.length, C = net.tokens.length;
  const x = linear(net, describe(list), T, 59, 'i', d), plus = y => { for (let i = 0; i < x.length; i++) x[i] += y[i]; };
  for (let l = 0; l < L; l++) {
    const k = `b.${l}.`;
    plus(attend(net, norm(net, x, T, k + 'n1'), T, k));
    const a = linear(net, norm(net, x, T, k + 'n2'), T, d, k + 'a', 4 * d);
    for (let i = 0; i < a.length; i++) if (a[i] < 0) a[i] = 0;
    plus(linear(net, a, T, 4 * d, k + 'b', d));
  }
  const y = linear(net, norm(net, x, T, 'n'), T, d, 'o', C);
  for (let t = 0; t < T; t++) {
    let top = -Infinity, sum = 0;
    for (let c = 0; c < C; c++) top = Math.max(top, y[t * C + c]);
    for (let c = 0; c < C; c++) sum += Math.exp(y[t * C + c] - top);
    for (let c = 0; c < C; c++) y[t * C + c] -= top + Math.log(sum);
  }
  return y;
}

// ---------- the likeliest readings ----------

const both = (a, b) => a === -Infinity ? b : b === -Infinity ? a : Math.max(a, b) + Math.log1p(Math.exp(-Math.abs(a - b)));
// Keeps the best few readings while moving along the ink. Returns [{ids, score}], likeliest first
function readings(net, y, T, allow, keep = 16) {
  const C = net.tokens.length;
  let beam = [{ ids: [], key: '', b: 0, n: -Infinity }];
  for (let t = 0; t < T; t++) {
    const next = new Map(), row = t * C, live = [];
    for (let c = 1; c < C; c++) if (allow[c] && y[row + c] > -9) live.push(c);
    const put = (ids, key, b, n) => { const e = next.get(key); if (e) { e.b = both(e.b, b); e.n = both(e.n, n); } else next.set(key, { ids, key, b, n }); };
    for (const e of beam) {
      const all = both(e.b, e.n), last = e.ids.at(-1);
      put(e.ids, e.key, all + y[row], last === undefined ? -Infinity : e.n + y[row + last]);
      for (const c of live) put([...e.ids, c], e.key + ',' + c, -Infinity, (c === last ? e.b : all) + y[row + c]);
    }
    beam = [...next.values()].sort((a, b) => both(b.b, b.n) - both(a.b, a.n)).slice(0, keep);
  }
  return beam.map(e => ({ ids: e.ids, score: both(e.b, e.n) }));
}
// Tokens into the way the checker writes maths: x^(2), ((1)/(2)), √(5)
function written_(net, ids) {
  let s = '';
  const shut = [];
  for (const i of ids) {
    const c = net.tokens[i];
    if (c === 'Ƒ') { s += '(('; shut.push('))'); } else if (c === '¦') s += ')/(';
    else if (c === '^' || c === '_' || c === '√') { s += c + '('; shut.push(')'); }
    else if (c === '}') s += shut.pop() ?? '';
    else s += c === '·' ? '×' : c;
  }
  return s + shut.reverse().join('');
}
// ---------- one line, read ----------

const NEVER = /[!ΣΔ∞]/; // things the checker has no use for by hand
const SPECK = 9;     // pixels
// What a reading's score is made of. A sign not used on this page yet costs something: an s is usually a 5, an X an x.
// pen: with the pen reader alone, set by hand. both: with the picture reader too, fitted together on 1,490 practice lines (fit.py), then leant towards ordinary school letters
const WEIGH = {
  pen: { ink: 1, usual: 0.25, length: 0.35, picture: 0, capital: -5, greek: -5, k: -6.5, letter: -3.5, digit: -3.5, small: -5, square: -3 },
  both: { ink: 0.66, usual: 0.04, length: 0.5, picture: 0.38, capital: -0.9, greek: -1.5, k: -1.9, letter: -0.8, digit: -2, small: -2.35, square: -2.2 },
};
// 5 and s, 1 and l, 0 and o, 2 and z, 9 and q look the same by hand, and numbers are far commoner
const signKind = c => c === '_' ? 'small' : c > 'z' ? 'greek' : c === 'k' ? 'k' : 'slozqSOZI'.includes(c) ? 'digit' : c < 'a' ? 'capital' : 'letter';
// trust: a reading this close behind wins if it agrees with the line above
// doubt: if a reading this close behind would follow from the line above, blame the reading, not the maths
const CLOSE = { pen: { trust: 2.5, doubt: 8 }, both: { trust: 1.3, doubt: 4 } };
const SURE = 2.2;     // pen reader alone: the lead a reading needs before the live check speaks up about it
const CLEAR = 3;      // both readers: with a lead like this (as a log) the picture reader never changed the choice
const CHANCE = 0.8;   // both readers: the chance a reading needs of being right
const UNITS_ = /(?<=\d)(?:[mck]m|kg|m[lp]h?)(?=$|[\^/])|(?<=\d%)of(?=\d)/g; // 12cm² and 20%of60 are not algebra
const lettersIn = s => new Set(s.replace(/\b(?:or|and|of)\b/g, ' ').replace(/_\([^()]*\)|_\w|[₀-₉₊₋ₐ-ₜᵢ-ᵥⱼ]+/g, '_').replace(/sin|cos|tan|log|ln|d[xy]\)?\/\(?dx|∫|dx/g, '').replace(/^\(?(?:[a-h]|i{1,3})\)|^Q(?=\d)/, '').replace(UNITS_, '').match(/[a-zαβλμ_]/gi) || []);
// It only knows maths, so it says when something else is on the line: words, or a doodle it can make nothing of
const DOODLE = -1.1;  // how unsure it is of each symbol; real maths, even messy, is far above this
const INKY = 45;      // more ink than this for each symbol it finds is a scribble, not a line with something crossed out
// The words that belong in maths, which by hand run into what is beside them: x=2orx=3, 15%of80. (Not the "and" in tan d)
// By hand, its o is a nought: in x=30rx=4 the same letter and another = come after it, so that is x=3 or x=4
const ORS = /(?<=([a-zθ])[^=<>≤≥]*[=<>≤≥][^=<>≤≥]*[\d)}])[0O]r(?=[-−]?\d*\1?[a-zθ]?[^=<>≤≥]*[=<>≤≥])/g;
const apart = s => s.replace(ORS, (m, letter, at) => new RegExp(`^[-−]?[\\d(]*${letter}`).test(s.slice(at + 2)) ? 'or' : m).replace(/(?<!f)or(?=[-−+±√(\d.a-zA-Zθ])/g, ' or ').replace(/(?<!t)and(?=[-−+±√(\d.a-zA-Zθ])/g, ' and ').replace(/(?<=[%)\d])of(?=[\d(.£])/g, ' of ').trim();
const wordy = s => /[a-z]{4,}/i.test(s.replace(/sin|cos|tan|log|ln|sqrt/g, ' '));
function isMathsInk(net, y, T) {
  const [top] = readings(net, y, T, net.all ??= net.tokens.map(() => true), 4);
  return !!top.ids.length && T / top.ids.length < INKY && !wordy(apart(written_(net, top.ids)).replace(/\b(?:or|and|of)\b/g, ' ')) && top.score / top.ids.length > DOODLE;
}
// net: the reader. known: letters used before, like 'xy'. valid(text): is it maths? fits(text): does it follow the line above?
// In digit heights: a gap this wide before the last thing on a line sets it apart. Brackets make a note plain; a bare −6 could be the end of 3x − 6
const NOTE_GAP = 1.8, BARE_GAP = 3;
const NOTE = /^\((?:[-+×÷:]?\d{1,3}|[-+×÷:]\d*[a-z]|[-+]\d*[a-z]\^\(2\)|√)\)$|^[-+×÷:](?:\d{1,3}|\d*[a-z])$/; // (÷2), (1), −6
// A note at the side is not part of the maths: 2x = 8     (÷2), or a label: 3x + 2y = 16     (1). Returns the line's other strokes and what the note says
function withoutNote(net, strokes) {
  const box = strokes.map(spanOf), tall = box.map(([a, b, c, d]) => Math.max(d - b, c - a > 3 * (d - b) ? 0 : (c - a) / 2)).sort((p, q) => p - q), H = tall[Math.floor(tall.length * 0.7)] || 1;
  const order = strokes.map((_, i) => i).sort((p, q) => box[p][0] - box[q][0]);
  let right = -Infinity, cut = -1, gap = 0;
  order.forEach((i, n) => { const g = (box[i][0] - right) / H; if (n && g > NOTE_GAP) { cut = n; gap = g; } right = Math.max(right, box[i][2]); });
  if (cut < 2 || order.length - cut > 8 || right - box[order[cut]][0] > 6 * H) return;
  const last = new Set(order.slice(cut)), note = strokes.filter((_, i) => last.has(i)), { out } = pieces(note), y = look(net, out);
  const said = readings(net, y, out.length, net.allow ??= net.tokens.map(c => !NEVER.test(c)), 8).map(r => written_(net, r.ids));
  if (said.some(t => NOTE.test(t) && (t[0] === '(' || gap > BARE_GAP))) return [strokes.filter((_, i) => !last.has(i)), said[0]];
}
function readLine(net, strokes, known, valid, fits) {
  strokes = strokes.filter(s => s.length);
  const [rest, note] = strokes.length > 3 && withoutNote(net, strokes) || [];
  if (rest) { // the line must still be whole without it: x =     b has no note, and neither has x² + y²     = 1
    const got = readLine(net, rest, known, valid, fits);
    if (valid(got.text) && !/[-+×÷=<>≤≥]$/.test(got.first) && (!/^[=:]/.test(note) || /[=<>≤≥]/.test(got.text))) return got;
  }
  // A speck is a slip of the hand or the edge of a palm, not a line of maths
  const [a, b, c, d] = spanOf(strokes.flat());
  if (!strokes.length || Math.max(c - a, d - b) < SPECK) return { text: '', sure: true };
  // Read as it was written, and again in reading order when that is different
  const order = readingOrder(strokes), ways = [strokes, ...(order.some((v, i) => v !== i) ? [order.map(i => strokes[i])] : [])];
  const views = ways.map(s => { const { out } = pieces(s); return { y: look(net, out), T: out.length, out }; });
  if (!views.some(v => isMathsInk(net, v.y, v.T))) return { text: '', sure: true, aside: true };
  return choose(net, views, known, valid, fits);
}
// Signs that go round the maths: ∴ at the front, and the ring in 30°, which looks like a power of 0
const signs_ = s => s.replace(/\^\(¤\)/g, '°').replace(/(?<![\d.])(?!100?\^)(\d{2,}(?:\.\d+)?)\^\(0\)/g, '$1°').replace(/^¤/, '∴');
function choose(net, views, known, valid, fits) {
  const allow = net.allow ??= net.tokens.map(c => !NEVER.test(c));
  const seen = new Map(), by = net.pic ? 'both' : 'pen', w = WEIGH[by], { trust, doubt } = CLOSE[by];
  for (const { y, T } of views) for (const { ids, score } of readings(net, y, T, allow, 24)) {
    const text = apart(signs_(written_(net, ids))).replace(/([\d)])x(?=\d)/g, '$1×').replace(/·/g, '×').replace(/([\d)])\.(?=[a-z])/g, '$1, ');
    let s = w.ink * score + (/[[\]]/.test(text) ? w.square : 0);
    for (const c of lettersIn(text)) if (!known.includes(c)) s += w[signKind(c)];
    if (net.habits) s += w.usual * usual(net.habits, ids.map(i => net.tokens[i] === '·' ? '×' : net.tokens[i]).join('')) + w.length * ids.length;
    if (s > (seen.get(text)?.[0] ?? -Infinity)) seen.set(text, [s, ids]);
  }
  let all = [...seen].map(([t, [s, ids]]) => [t, s, ids]).sort((a, b) => b[1] - a[1]), good = all.filter(([t]) => valid(t));
  // A clear line that follows from the one above needs no second opinion. One that does not might be accused, so it always gets one
  const settled = good.length && good[0] === all[0] && (all.length < 2 || all[0][1] - all[1][1] > CLEAR) && !!fits?.(good[0][0]);
  if (net.pic && all.length && !settled) { // let the picture reader judge the best guesses
    all = [...new Set([...all.slice(0, 14), ...good.slice(0, 8)])];
    const like = matchPicture(net.pic, seePicture(net.pic, views[0].out), all.map(g => g[2]));
    all.forEach((g, i) => { g[1] += w.picture * like[i]; });
    all.sort((a, b) => b[1] - a[1]); good = all.filter(([t]) => valid(t));
  }
  if (!good.length) return { text: all[0]?.[0] ?? '', sure: undefined };
  // The best few readings and how likely each is (as a log), for page.js to choose between
  const sum = all.reduce((n, [, s]) => n + Math.exp(s - good[0][1]), 0), alts = good.slice(0, 14).map(([t, s]) => [t, s - good[0][1] - Math.log(sum)]).filter(([, p]) => p > -9);
  const top = good[0][1], agree = fits && good.find(([t, s]) => top - s < trust && fits(t));
  const first = all[0][0]; // the likeliest reading, proper maths or not
  if (agree) return { text: agree[0], sure: true, alts, first };
  const clear = net.pic ? 1 / sum > CHANCE : good.length < 2 || top - good[1][1] > SURE;
  return { text: good[0][0], sure: good[0] === all[0] && clear && !(fits && good.some(([t, s]) => top - s < doubt && fits(t))), alts, first };
}

if (typeof module !== 'undefined') module.exports = { loadReader, pieces, describe, look, readings, written_, readingOrder, readLine, choose, wordy };
