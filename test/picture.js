// A second opinion. The reader in line.js follows how the pen moved; this one looks at a picture of the finished line.
// It never reads by itself: it says how well each of the reader's best guesses matches the picture.
const PH = 96, PW = 768; // the size of the picture
function drawPicture(list) {
  const N = PH * PW, img = new Float32Array(N), pts = [];
  for (const { p } of list) for (let i = 1; i < p.length; i++) for (let k = 0; k < 6; k++) pts.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k / 5, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k / 5]);
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const [x, y] of pts) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); }
  const s = Math.min((PW - 16) / Math.max(c - a, 1e-3), (PH - 8) / Math.max(d - b, 1e-3), 24);
  for (const [px, py] of pts) {
    const x = Math.min(PW - 1.01, Math.max(0, (px - a) * s + 8)), y = Math.min(PH - 1.01, Math.max(0, (py - (b + d) / 2) * s + PH / 2)), X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, at = Y * PW + X;
    img[at] += (1 - u) * (1 - v); img[at + 1] += u * (1 - v); img[at + PW] += (1 - u) * v; img[at + PW + 1] += u * v;
  }
  for (let i = 0; i < N; i++) if (img[i] > 1) img[i] = 1;
  const pass = (src, f) => { const out = new Float32Array(N); for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { let r = f ? 0 : -Infinity; for (let j = Math.max(0, y - 1); j <= Math.min(PH - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(PW - 1, x + 1); i++) { const q = src[j * PW + i]; if (f) r += q; else if (q > r) r = q; } out[y * PW + x] = f ? r / 9 : r; } return out; };
  return pass(pass(img, false), true); // a thicker, softer pen
}
const silu = x => { for (let i = 0; i < x.length; i++) x[i] /= 1 + Math.exp(-x[i]); return x; };
// A convolution, as one big multiplication: x is H by W by n
function convolve(net, x, H, W, n, name, m, step, size) {
  const h = Math.ceil(H / step), w = Math.ceil(W / step);
  if (size === 1 && step === 1) return linear(net, x, h * w, n, name, m);
  const out = new Float32Array(h * w * m), K = size * size, rows = 1024; // a strip at a time, to stay small in memory
  for (let from = 0; from < h * w; from += rows) {
    const T = Math.min(rows, h * w - from), patch = new Float32Array(T * n * K);
    for (let t = 0; t < T; t++) {
      const cy = Math.floor((from + t) / w) * step, cx = (from + t) % w * step;
      for (let k = 0; k < K; k++) {
        const y = cy + (size === 3 ? Math.floor(k / 3) - 1 : 0), X = cx + (size === 3 ? k % 3 - 1 : 0);
        if (y < 0 || X < 0 || y >= H || X >= W) continue;
        for (let i = 0, s = (y * W + X) * n, d = t * n * K + k; i < n; i++, d += K) patch[d] = x[s + i];
      }
    }
    out.set(linear(net, patch, T, n * K, name, m), from * m);
  }
  return out;
}
const STAGES = [[32, 48, 2], [48, 96, 2], [96, 96, 1], [96, 192, 2], [192, 192, 1]];
// What the picture reader sees: 6 by 48 squares of the picture, each described by 192 numbers
function seePicture(pic, list) {
  let H = PH / 2, W = PW / 2, x = silu(convolve(pic, drawPicture(list), PH, PW, 1, 'c0', 32, 2, 3));
  STAGES.forEach(([n, m, step], i) => {
    const a = silu(convolve(pic, x, H, W, n, `c${i + 1}.a`, m, step, 3)), k = convolve(pic, x, H, W, n, `c${i + 1}.k`, m, step, 1);
    H /= step; W /= step;
    x = convolve(pic, a, H, W, m, `c${i + 1}.b`, m, 1, 3);
    for (let j = 0; j < x.length; j++) x[j] += k[j];
    silu(x);
  });
  const { f, at, d } = pic, M = H * W;
  for (let t = 0; t < M; t++) for (let i = 0; i < d; i++) x[t * d + i] += f[at.row / 4 + Math.floor(t / W) * d + i] + f[at.col / 4 + t % W * d + i];
  return { M, layers: Array.from({ length: pic.L }, (_, l) => [linear(pic, x, M, d, `d${l}.x.k`, d), linear(pic, x, M, d, `d${l}.x.v`, d)]) };
}
const gelu = x => { for (let i = 0; i < x.length; i++) { const z = Math.abs(x[i]) / Math.SQRT2, t = 1 / (1 + 0.3275911 * z), e = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z); x[i] *= 0.5 * (1 + (x[i] < 0 ? -e : e)); } return x; };
// q looks at k and v. seen(t) gives the stretch of k that row t may look at
function lookAt(pic, q, T, k, v, seen, name) {
  const { d, h } = pic, D = d / h, y = new Float32Array(T * d), S = 1 / Math.sqrt(D), w = new Float32Array(k.length / d);
  for (let t = 0; t < T; t++) {
    const [from, to] = seen(t);
    for (let c = 0; c < h; c++) {
      const Q = t * d + c * D;
      let top = -Infinity, sum = 0;
      for (let u = from; u < to; u++) { const K = u * d + c * D; let a = 0; for (let i = 0; i < D; i++) a += q[Q + i] * k[K + i]; w[u] = a * S; if (w[u] > top) top = w[u]; }
      for (let u = from; u < to; u++) sum += w[u] = Math.exp(w[u] - top);
      for (let u = from; u < to; u++) { const a = w[u] / sum; if (a < 1e-5) continue; const V = u * d + c * D; for (let i = 0; i < D; i++) y[Q + i] += a * v[V + i]; }
    }
  }
  return linear(pic, y, T, d, name + '.o', d);
}
// How likely each guess (a list of token numbers) is, given the picture: logs, one for each guess
function matchPicture(pic, seen, guesses) {
  const { f, at, d, L } = pic, END = pic.end, rows = guesses.map(g => [0, ...g.slice(0, 62)]), starts = [], T = rows.reduce((n, r) => (starts.push(n), n + r.length), 0), x = new Float32Array(T * d), home = new Int32Array(T);
  rows.forEach((r, g) => r.forEach((id, j) => { const t = starts[g] + j; home[t] = starts[g]; for (let i = 0; i < d; i++) x[t * d + i] = f[at.emb / 4 + id * d + i] + f[at.pos / 4 + j * d + i]; }));
  const plus = y => { for (let i = 0; i < x.length; i++) x[i] += y[i]; };
  for (let l = 0; l < L; l++) {
    const k = `d${l}.`, s = norm(pic, x, T, k + 'n1');
    plus(lookAt(pic, linear(pic, s, T, d, k + 's.q', d), T, linear(pic, s, T, d, k + 's.k', d), linear(pic, s, T, d, k + 's.v', d), t => [home[t], t + 1], k + 's'));
    plus(linear(pic, lookOver(pic, T, seen.M, [linear(pic, norm(pic, x, T, k + 'n2'), T, d, k + 'x.q', d), ...seen.layers[l]], d, [0, 0, 0]), T, d, k + 'x.o', d));
    plus(linear(pic, gelu(linear(pic, norm(pic, x, T, k + 'n3'), T, d, k + 'f1', 4 * d)), T, 4 * d, k + 'f2', d));
  }
  const C = END + 1, y = linear(pic, norm(pic, x, T, 'n'), T, d, 'o', C);
  return rows.map((r, g) => r.reduce((sum, _, j) => {
    const o = (starts[g] + j) * C, want = j + 1 < r.length ? r[j + 1] : END;
    let top = -Infinity, all = 0;
    for (let c = 0; c < C; c++) top = Math.max(top, y[o + c]);
    for (let c = 0; c < C; c++) all += Math.exp(y[o + c] - top);
    return sum + y[o + want] - top - Math.log(all);
  }, 0));
}
function loadPicture(m, tokens) { const pic = loadReader({ ...m, tokens }); pic.end = tokens.length; return pic; }
if (typeof module !== 'undefined') module.exports = { loadPicture, seePicture, matchPicture, drawPicture };
