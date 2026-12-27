// Reads a whole line of handwriting at once. A small transformer (the design behind large language models) looks at
// every piece of ink together, so each symbol is judged by its neighbours. It runs here, on the device.

// The sums that matter, as 409 bytes of WebAssembly (train/line/k.wat): about six times faster than JavaScript
const CORE = 'AGFzbQEAAAABCwFgB39/f39/f38AAggBAWUBbQIAAQMCAQAHCgEGbGluZWFyAAAK5wIB5AIDBn8EewF/IAJBAnQhCwJAA0AgAUUNASADIQpBACEHIAAgC2ohEQJAA0AgByAFTw0B/QwAAAAAAAAAAAAAAAAAAAAAIQ0gDSEOIA0hDyANIRAgACEJA0AgDSAJ/QAEACAK/QAEAP3mAf3kASENIAlBEGohCSAKQRBqIQogCSARSQRAIA4gCf0ABAAgCv0ABAD95gH95AEhDiAJQRBqIQkgCkEQaiEKIAkgEUkEQCAPIAn9AAQAIAr9AAQA/eYB/eQBIQ8gCUEQaiEJIApBEGohCiAJIBFJBEAgECAJ/QAEACAK/QAEAP3mAf3kASEQIAlBEGohCSAKQRBqIQoLCwsgCSARSQ0ACyANIA795AEgDyAQ/eQB/eQBIQ0gBiAEIAdBAnRqKgIAIA39HwAgDf0fAZIgDf0fAiAN/R8DkpKSOAIAIAZBBGohBiAHQQFqIQcMAAsLIBEhACABQQFrIQEMAAsLCw==';
const byteArray = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
function loadReader(m) {
  const bytes = byteArray(m.data), at = {}, SPARE = 24e6; // room to work in, for the longest line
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
function attend(net, x, T, k) {
  const { d, h } = net, q = linear(net, x, T, d, k + 'qkv', 3 * d), D = d / h, y = new Float32Array(T * d), w = new Float32Array(T), S = 1 / Math.sqrt(D);
  for (let c = 0; c < h; c++) for (let t = 0; t < T; t++) {
    const Q = t * 3 * d + c * D;
    let top = -Infinity, sum = 0;
    for (let u = 0; u < T; u++) { const K = u * 3 * d + d + c * D; let a = 0; for (let i = 0; i < D; i++) a += q[Q + i] * q[K + i]; w[u] = a * S; if (w[u] > top) top = w[u]; }
    for (let u = 0; u < T; u++) sum += w[u] = Math.exp(w[u] - top);
    const Y = t * d + c * D;
    for (let u = 0; u < T; u++) { const a = w[u] / sum; if (a < 1e-5) continue; const V = u * 3 * d + 2 * d + c * D; for (let i = 0; i < D; i++) y[Y + i] += a * q[V + i]; }
  }
  return linear(net, y, T, d, k + 'o', d);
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

const NEVER = /[A-Z_[\]!%:'ΣΔ∞αβλμ¤]/; // things the checker has no use for by hand
const SPECK = 9;     // pixels
const RARE = 3.5;     // how unlikely a letter is that has not been used on this device: an s is usually a 5
const DOUBT_K = 6.5;  // a scruffy x is easily taken for a k, and x is far commoner
const USUAL = 0.25;   // how much it counts that a reading looks like maths people really write
const LENGTH = 0.35;  // makes up for longer lines always being less likely
const TRUST = 2.5;    // a reading this close behind wins if it agrees with the line above
const SURE = 2.2;     // the lead a reading needs before the live check speaks up about it
const lettersIn = s => new Set(s.replace(/sin|cos|tan|log|ln|d[xy]\)?\/\(?dx|∫|dx/g, '').match(/[a-z]/g) || []);
// It only knows maths, so it says when something else is on the line: words, or a doodle it can make nothing of
const DOODLE = -1.1;  // how unsure it is of each symbol; real maths, even messy, is far above this
const wordy = s => /[a-z]{4,}/i.test(s.replace(/sin|cos|tan|log|ln|sqrt/g, ' '));
function isMathsInk(net, y, T) {
  const [top] = readings(net, y, T, net.all ??= net.tokens.map(() => true), 4);
  return !wordy(written_(net, top.ids)) && top.score / Math.max(1, top.ids.length) > DOODLE;
}
// net: the reader. known: letters used before, like 'xy'. valid(text): is it maths? fits(text): does it follow the line above?
function readLine(net, strokes, known, valid, fits) {
  strokes = strokes.filter(s => s.length);
  // A speck is a slip of the hand or the edge of a palm, not a line of maths
  const xs = strokes.flat().map(p => p[0]), ys = strokes.flat().map(p => p[1]);
  if (!strokes.length || Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) < SPECK) return { text: '', sure: true };
  const { out } = pieces(strokes), y = look(net, out);
  if (!isMathsInk(net, y, out.length)) return { text: '', sure: true, aside: true };
  return choose(net, y, out.length, known, valid, fits);
}
function choose(net, y, T, known, valid, fits) {
  const allow = net.allow ??= net.tokens.map(c => !NEVER.test(c));
  const seen = new Map();
  for (const { ids, score } of readings(net, y, T, allow, 24)) {
    const text = written_(net, ids).replace(/([\d)])x(?=\d)/g, '$1×').replace(/·/g, '×').replace(/([\d)])\.(?=[a-z])/g, '$1, ');
    const odd = [...lettersIn(text)].filter(c => !known.includes(c)).reduce((sum, c) => sum + (c === 'k' ? DOUBT_K : RARE), 0);
    if (seen.has(text)) continue;
    const habit = net.habits ? USUAL * usual(net.habits, ids.map(i => net.tokens[i] === '·' ? '×' : net.tokens[i]).join('')) + LENGTH * ids.length : 0;
    seen.set(text, score + habit - odd);
  }
  const all = [...seen].sort((a, b) => b[1] - a[1]), good = all.filter(([t]) => valid(t));
  if (!good.length) return { text: all[0]?.[0] ?? '', sure: undefined };
  const agree = fits && good.find(([t, s]) => good[0][1] - s < TRUST && fits(t));
  if (agree) return { text: agree[0], sure: true };
  return { text: good[0][0], sure: good[0][0] === all[0][0] && (good.length < 2 || good[0][1] - good[1][1] > SURE) };
}

if (typeof module !== 'undefined') module.exports = { loadReader, pieces, describe, look, readings, written_, readLine, choose, wordy };
