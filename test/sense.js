// The small model. The big reader (line.js) looks at the ink and lists its guesses; this one has never seen ink, but it has read
// millions of worked solutions, a third of them with a slip, and says how likely each way to read the page is. page.js adds the two up.

// A line of maths as the numbers of its signs. ((x+5)/(2)), (x+5)/2 and a typed 3/4 all become fractions, ² a raised 2.
// (train/line/senseids.py is the same rule)
const RAISED = '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿ', LOWERED = '₀₁₂₃₄₅₆₇₈₉₊₋ₙ', LEVEL = '0123456789+-n', BETWEEN = new Set('+-=<>≤≥±×·÷/,|:;');
const plainText = s => s.replace(/(?<=\d) (\d+)\/(\d+)/g, '(($1)/($2))').replace(/\s/g, '').replace(/−/g, '-').replace(/·/g, '×').replace(/°/g, '^(0)').replace(/[¤∴]/g, '')
  .replace(new RegExp(`[${RAISED}]+`, 'g'), m => `^(${[...m].map(c => LEVEL[RAISED.indexOf(c)]).join('')})`).replace(new RegExp(`[${LOWERED}]+`, 'g'), m => `_(${[...m].map(c => LEVEL[LOWERED.indexOf(c)]).join('')})`);
const isSign = q => q.signs.length === 1 && BETWEEN.has(q.signs[0]);
function partsOf(s) { // [{ signs, inside }]: inside is what a pair of brackets holds
  const out = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (!(c === '(' || ('^_√'.includes(c) && s[i + 1] === '('))) { out.push({ signs: [c] }); continue; }
    const from = c === '(' ? i : i + 1;
    let k = from;
    for (let deep = 0; k < s.length; k++) { deep += (s[k] === '(') - (s[k] === ')'); if (!deep) break; }
    const held = s.slice(from + 1, k);
    if (c !== '(') out.push({ signs: [c, ...signsOf(held), '}'] });
    else {
      const q = partsOf(held), cut = q.flatMap((x, n) => x.signs.length === 1 && x.signs[0] === '/' ? [n] : []), at = cut[0];
      const whole = cut.length === 1 && at && at < q.length - 1 && q.every((x, n) => n === at || x.inside || !isSign(x)) && (q.length === 3 || !q.some(x => x.inside));
      out.push(whole ? { signs: signsOf(held) } : { signs: ['(', ...signsOf(held), ')'], inside: signsOf(held) });
    }
    i = k;
  }
  return out;
}
function signsOf(s) {
  const q = partsOf(s);
  for (let n = 1; n < q.length - 1; n++) {
    if (!(q[n].signs.length === 1 && q[n].signs[0] === '/')) continue;
    let a = n - 1, b = n + 1;
    if (!q[a].inside) while (a > 0 && !q[a - 1].inside && !isSign(q[a - 1])) a--;
    if (!q[b].inside) while (b < q.length - 1 && !q[b + 1].inside && !isSign(q[b + 1])) b++;
    if (isSign(q[a]) || isSign(q[b])) continue;
    const side = L => L.length === 1 && L[0].inside ? L[0].inside : L.flatMap(x => x.signs);
    q.splice(a, b - a + 1, { signs: ['Ƒ', ...side(q.slice(a, n)), '¦', ...side(q.slice(n + 1, b + 1)), '}'] });
    n = a;
  }
  return q.flatMap(x => x.signs);
}

function loadSense(m, tokens) {
  const net = loadReader({ ...m, tokens, spare: 4e6 }), id = new Map(tokens.map((t, i) => [t, i])), known = new Map(); // known: pages begun before, so a new line costs only itself
  let held = 0; // how many signs are in there, at 9 KB each
  const END = tokens.length, ODD = END + 1, { d, h, L, f, at } = net, D = d / h, S = 1 / Math.sqrt(D), LONGEST = m.T, loops = m.loops || 1;
  // Reads some more signs after `before` (everything above them). Gives the chance of each next sign, and what later lines need to look back on
  function read(before, signs) {
    const T = signs.length, x = new Float32Array(T * d), from = before ? before.from + before.T : 0, kept = [];
    for (let t = 0; t < T; t++) for (let i = 0; i < d; i++) x[t * d + i] = f[at.emb / 4 + signs[t] * d + i] + f[at.pos / 4 + (from + t) * d + i];
    const plus = y => { for (let i = 0; i < x.length; i++) x[i] += y[i]; }, first = loops > 1 ? x.slice() : null;
    for (let r = 0; r < loops * L; r++) { // the same few layers may go over the page several times
      if (loops > 1 && r % L === 0) { const mark = at.again / 4 + r / L * d; for (let t = 0; t < T; t++) for (let i = 0; i < d; i++) x[t * d + i] += f[mark + i] + (r ? first[t * d + i] : 0); }
      const n = `d${r % L}.`, s = norm(net, x, T, n + 'n1'), q = linear(net, s, T, d, n + 'q', d), k = linear(net, s, T, d, n + 'k', d), v = linear(net, s, T, d, n + 'v', d), y = new Float32Array(T * d);
      const back = [{ k, v }]; for (let p = before; p; p = p.before) back.push({ ...p.kept[r], T: p.T });
      const w = back.map((b, j) => new Float32Array(j ? b.T : T));
      for (let t = 0; t < T; t++) for (let c = 0; c < h; c++) {
        const Q = t * d + c * D;
        let top = -Infinity, sum = 0;
        back.forEach((b, j) => { for (let u = 0, U = j ? b.T : t + 1; u < U; u++) { const K = u * d + c * D; let a = 0; for (let i = 0; i < D; i++) a += q[Q + i] * b.k[K + i]; w[j][u] = a * S; if (a * S > top) top = a * S; } });
        back.forEach((b, j) => { for (let u = 0, U = j ? b.T : t + 1; u < U; u++) sum += w[j][u] = Math.exp(w[j][u] - top); });
        back.forEach((b, j) => { for (let u = 0, U = j ? b.T : t + 1; u < U; u++) { const a = w[j][u] / sum; if (a < 1e-5) continue; const V = u * d + c * D; for (let i = 0; i < D; i++) y[Q + i] += a * b.v[V + i]; } });
      }
      plus(linear(net, y, T, d, n + 'o', d));
      plus(linear(net, gelu(linear(net, norm(net, x, T, n + 'n2'), T, d, n + 'f1', 4 * d)), T, 4 * d, n + 'f2', d));
      kept.push({ k, v });
    }
    const C = ODD + 1, y = linear(net, norm(net, x, T, 'n'), T, d, 'out', C);
    for (let t = 0; t < T; t++) { // as logs of chances
      let top = -Infinity, all = 0;
      for (let c = t * C; c < (t + 1) * C; c++) top = Math.max(top, y[c]);
      for (let c = t * C; c < (t + 1) * C; c++) all += Math.exp(y[c] - top);
      for (let c = t * C; c < (t + 1) * C; c++) y[c] -= top + Math.log(all);
    }
    return { before, from, T, kept, next: y.slice((T - 1) * C), y, C };
  }
  const start = read(null, [0]), idsOf = text => [...signsOf(plainText(text)).map(c => id.get(c) ?? ODD), END];
  // The page down to its last line here, and how likely that line is after the ones above
  function page(lines) {
    if (!lines.length) return { ...start, log: 0 };
    const key = lines.join('\n');
    let got = known.get(key);
    if (got) return got;
    const ids = idsOf(lines.at(-1));
    let above = page(lines.slice(0, -1));
    if (above.from + above.T + ids.length > LONGEST) { // a long page: only the lines just above are looked back on
      const near = lines.slice(-3, -1);
      above = near.length < lines.length - 1 ? page(near) : start;
      if (above.from + above.T + ids.length > LONGEST) above = start;
    }
    const now = read(above, ids.slice(0, LONGEST - 1));
    let log = above.next[ids[0]];
    for (let t = 0; t + 1 < now.T; t++) log += now.y[t * now.C + ids[t + 1]];
    got = { ...now, log, y: null };
    if ((held += now.T) > 4000) { known.clear(); held = now.T; }
    known.set(key, got);
    return got;
  }
  return { idsOf, likely: lines => lines.reduce((sum, _, i) => sum + page(lines.slice(0, i + 1)).log, 0) };
}
if (typeof module !== 'undefined') module.exports = { loadSense, signsOf, plainText };
