// Checks maths working one line at a time. No AI: every verdict comes from comparing values.
// A plain script, not a module, so index.html works by double-clicking it.
// Solution sets are compared by testing both lines at (and between) every point where either could change.

// What the rest of the question says about how to read a line: is e the number, are angles in radians, what is f?
const plain = () => ({ euler: false, turn: Math.PI / 180, defs: {} });
let about = plain();
const FUNCS = {
  sqrt: Math.sqrt, ln: Math.log, log: Math.log10, abs: Math.abs,
  sin: a => Math.sin(a * about.turn), cos: a => Math.cos(a * about.turn), tan: a => Math.tan(a * about.turn), // degrees, unless there is π
  asin: x => Math.asin(x) / about.turn, acos: x => Math.acos(x) / about.turn, atan: x => Math.atan(x) / about.turn,
};
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹⁻';
const DY = 'ⅅ', DDY = 'ⅆ'; // stand for dy/dx and d²y/dx², once read
const FLIP = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' };
const REL = /[=<>≤≥]/;

// ---------- reading a line ----------

const tidy = s => s
  .replace(/[−–—]/g, '-').replace(/[×·∙]/g, '*').replace(/÷/g, '/')
  .replace(/<=/g, '≤').replace(/>=/g, '≥').replace(/\+-/g, '±')
  .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, m => '^(' + [...m].map(c => '0123456789-'[SUP.indexOf(c)]).join('') + ')')
  .replace(/[°£]/g, '').replace(/≈/g, '=').replace(/[′’]/g, "'")
  .replace(/(\d+\.?\d*)\s*%/g, '($1/100)').replace(/\s+of\s+/g, '*')
  .replace(/(sin|cos|tan)\s*\^\s*\(?\s*-\s*1\s*\)?/g, 'a$1')
  // dy/dx and d/dx, however many brackets the handwriting reader put round them
  .replace(/\(\(d\^\(?2\)?y\)\/\(dx\^\(?2\)?\)\)|d\^\(?2\)?y\s*\/\s*dx\^\(?2\)?/g, DDY)
  .replace(/\(\(dy\)\/\(dx\)\)|\(dy\)\/\(dx\)|dy\s*\/\s*dx/g, DY)
  .replace(/\(\(?d\)?\/\(?d([a-z])\)?\)(?=\s*[([])|\(d\)\/\(d([a-z])\)/g, (_, a, b) => 'd/d' + (a || b))
  .replace(/\b[fgh]''\(([a-z])\)/g, DDY).replace(/\b[fgh]'\(([a-z])\)/g, DY).replace(/\b([fgh])\(([a-z])\)(?=\s*=)/g, '$1')
  .replace(/^([^=:]+):([^=:]+)(?:=([^=:]+):([^=:]+))?$/, (_, a, b, c, d) => `(${a})/(${b})` + (c ? `=(${c})/(${d})` : '')); // a ratio

function tokenise(s) {
  if (/[a-z]{4,}/i.test(s.replace(/sqrt|a?sin|a?cos|a?tan|log|ln|pi/g, ' '))) throw Error('unreadable'); // words, not algebra
  const out = [], re = /\s*(?:(\d+\.?\d*|\.\d+)|(sqrt|a?sin|a?cos|a?tan|log|ln|pi)|d\/d([a-z])(?=\s*[([])|([a-zA-Zθⅅⅆ])|([-+*/^()√π#|[\]_∫']))/y;
  s = s.trimEnd();
  while (re.lastIndex < s.length) {
    const m = re.exec(s);
    if (!m) throw Error('unreadable');
    if (m[1]) out.push({ t: 'num', v: +m[1], dp: m[1].split('.')[1]?.length });
    else if (m[2] === 'pi' || m[5] === 'π') out.push({ t: 'num', v: Math.PI });
    else if (m[2] || m[5] === '√') out.push({ t: 'fn', v: m[2] || 'sqrt' });
    else if (m[3]) out.push({ t: 'd/d', v: m[3] });
    else if (m[4] === 'e' && about.euler) out.push({ t: 'num', v: Math.E });
    else if (m[4] || m[5] === '#') out.push({ t: 'var', v: m[4] || '#' });
    else out.push({ t: m[5] });
  }
  return out;
}

// Trees are plain arrays: ['num', 3], ['var', 'x'], ['+', a, b], ['fn', name, a]
const parseExpr = s => parseTokens(tokenise(s));
function parseTokens(k) {
  let i = 0, bars = 0;
  const is = (...t) => k[i] && t.includes(k[i].t);
  const need = t => { if (!is(t)) throw Error('unfinished'); i++; };
  const sum = () => {
    let a = product();
    while (is('+', '-')) { const op = k[i++].t; a = [op, a, product()]; }
    return a;
  };
  const product = () => {
    let a = signed();
    for (;;) {
      if (is('*', '/')) { const op = k[i++].t; a = [op, a, signed()]; }
      else if (is('num', 'var', 'fn', '(', 'd/d', '∫', '[') || (is('|') && !bars)) a = ['*', a, power()];
      else return a;
    }
  };
  const signed = () => {
    if (is('-')) { i++; return ['*', ['num', -1], signed()]; }
    if (is('+')) { i++; return signed(); }
    return power();
  };
  const power = () => {
    const a = atom();
    if (!is('^')) return a;
    i++;
    return ['^', a, is('-') ? signed() : power()];
  };
  const atom = () => {
    const c = k[i++];
    if (!c) throw Error('unfinished');
    if (c.t === 'num') return ['num', c.v, c.dp];
    if (c.t === 'var') return about.defs[c.v] && is("'", '(') ? call(about.defs[c.v]) : ['var', c.v];
    if (c.t === '(') { const was = bars; bars = 0; const a = sum(); need(')'); bars = was; return a; }
    if (c.t === '|') { bars++; const a = sum(); need('|'); bars--; return ['fn', 'abs', a]; }
    if (c.t === 'd/d') return diff(power(), c.v);
    if (c.t === '[') { // [F(x)] with limits after it is F(b) - F(a)
      const a = sum(); need(']');
      if (!is('_')) return a;
      const [lo, hi] = limits(), v = [...varsOf(a)][0];
      return v ? ['-', subst(a, v, hi), subst(a, v, lo)] : ['num', 0];
    }
    if (c.t === '∫') return integral();
    if (c.t === 'fn') return func(c.v);
    throw Error('unfinished');
  };
  const func = name => {
    if (name === 'sqrt') return ['fn', name, power()];
    let up = null, base = null;
    if (is('_')) { i++; base = atom(); }              // log_2(8)
    if (is('^')) { i++; up = atom(); }                // sin²(x)
    let a = power();
    if (k[i - 1].t !== ')') while (is('num', 'var')) a = ['*', a, power()]; // sin 2x
    const f = base ? ['/', ['fn', 'ln', a], ['fn', 'ln', base]] : ['fn', name, a];
    return up ? ['^', f, up] : f;
  };
  const call = def => { // f(3), f'(2)
    let body = def.tree;
    while (is("'")) { i++; body = diff(body, def.v); }
    need('('); const a = sum(); need(')');
    return subst(body, def.v, a);
  };
  const limit = () => { if (is('-')) { i++; return ['*', ['num', -1], atom()]; } return atom(); };
  const limits = () => { need('_'); const lo = limit(); need('^'); return [lo, limit()]; };
  const integral = () => {
    const ends = is('_') ? limits() : null;
    const j = k.findIndex((c, n) => n >= i && c.t === 'var' && c.v === 'd' && k[n + 1]?.t === 'var');
    if (j < 0) throw Error('unfinished');
    const f = j === i ? ['num', 1] : parseTokens(k.slice(i, j)), v = k[j + 1].v;
    i = j + 2;
    if (!ends) return ['int', f, v];
    const [a, b] = ends.map(e => value(e, {})), n = 400, h = (b - a) / n;
    let t = 0;
    for (let q = 0; q <= n; q++) t += value(f, { [v]: a + q * h }) * (q === 0 || q === n ? 1 : q % 2 ? 4 : 2);
    if (!isFinite(t)) throw Error('unreadable');
    return ['num', t * h / 3];
  };
  const tree = sum();
  if (i < k.length) throw Error('unreadable');
  return tree;
}

function varsOf(n, out = new Set()) {
  if (n[0] === 'var') out.add(n[1]);
  else for (const c of n) if (Array.isArray(c)) varsOf(c, out);
  return out;
}

const N = x => ['num', x];
const subst = (n, v, t) => n[0] === 'var' ? (n[1] === v ? t : n) : n.map(c => Array.isArray(c) ? subst(c, v, t) : c);
// The derivative of a tree, by the usual rules
function diff(n, v) {
  if (n[0] === 'int') { if (n[2] === v) return n[1]; throw Error('unreadable'); }
  if (!varsOf(n).has(v)) return N(0);
  if (n[0] === 'var') return N(1);
  const [op, a, b] = n;
  if (op === 'fn') {
    const d = diff(b, v), t = N(about.turn);
    const out = {
      sqrt: () => ['/', d, ['*', N(2), n]], ln: () => ['/', d, b], log: () => ['/', d, ['*', b, N(Math.LN10)]], abs: () => ['*', d, ['/', b, n]],
      sin: () => ['*', ['*', d, t], ['fn', 'cos', b]], cos: () => ['*', ['*', d, ['*', N(-1), t]], ['fn', 'sin', b]], tan: () => ['/', ['*', d, t], ['^', ['fn', 'cos', b], N(2)]],
    }[a];
    if (!out) throw Error('unreadable');
    return out();
  }
  const da = diff(a, v), db = diff(b, v);
  if (op === '+' || op === '-') return [op, da, db];
  if (op === '*') return ['+', ['*', da, b], ['*', a, db]];
  if (op === '/') return ['/', ['-', ['*', da, b], ['*', a, db]], ['*', b, b]];
  if (!varsOf(b).has(v)) return ['*', ['*', b, ['^', a, ['-', b, N(1)]]], da];
  return ['*', n, ['+', ['*', db, ['fn', 'ln', a]], ['/', ['*', b, da], a]]];
}
const hasInt = n => Array.isArray(n) && (n[0] === 'int' || n.some(hasInt));

// A line is {alts: [[{l, op, r}, ...], ...]} meaning "or" of "and", or {expr}.
function parse(raw) {
  let s = tidy(raw).trim().replace(/^(∴|so|=>|⇒)\s*/, '');
  if (s.includes('±')) s = s.replace(/±/g, '+') + ' or ' + s.replace(/±/g, '-');
  // "or" splits answers; a comma or "and" does too, unless the parts belong together: x = 3, y = 1 or x > 1 and x < 3
  let head = '';
  const letters = p => (p.replace(/sqrt|a?sin|a?cos|a?tan|log|ln|pi/g, '').match(/[a-zA-Zθ]/g) || []);
  const groups = s.split(/\s*\bor\b\s*/).flatMap(g => {
    const ps = g.split(/\s*(?:,|\band\b)\s*/).map(p => {
      if (REL.test(p)) { head = p.match(/^[^=<>≤≥]*[=<>≤≥]/)[0]; return p; }
      return head ? head + p : p; // "x = 2 or 3"
    });
    const together = ps.length > 1 && (ps.every(p => /[<>≤≥]/.test(p)) && !g.includes(',') || (ps.every(p => REL.test(p)) && new Set(ps.flatMap(letters)).size > 1));
    return together ? [ps] : ps.map(p => [p]);
  });
  const texts = groups.map(g => g.join(', '));
  if (texts.length === 1 && !REL.test(s)) {
    const expr = parseExpr(s);
    return { expr, vars: varsOf(expr), text: s };
  }
  if (!groups.flat().every(p => REL.test(p))) throw Error('unfinished');
  const alts = groups.map(ps => ps.flatMap(p => {
    const sides = p.split(REL), ops = p.match(/[=<>≤≥]/g);
    const trees = sides.map(parseExpr);
    return ops.map((op, i) => ({ l: trees[i], op, r: trees[i + 1] }));
  }));
  const vars = new Set();
  for (const r of alts.flat()) { varsOf(r.l, vars); varsOf(r.r, vars); }
  return { alts, vars, text: texts.join(' or ') };
}

// ---------- values ----------

function value(n, env) {
  switch (n[0]) {
    case 'num': return n[1];
    case 'var': return env[n[1]];
    case 'int': return NaN;
    case 'fn': return FUNCS[n[1]](value(n[2], env));
  }
  const a = value(n[1], env), b = value(n[2], env);
  switch (n[0]) {
    case '+': return a + b;
    case '-': return a - b;
    case '*': return a * b;
    case '/': return b === 0 ? NaN : a / b;
    case '^': return a < 0 && Math.abs(1 / b % 2) === 1 ? -((-a) ** b) : a ** b;
  }
}

const near = (a, b) => Math.abs(a - b) <= 1e-7 * (1 + Math.abs(a) + Math.abs(b));

const relTrue = ({ l, op, r }, env) => {
  const a = value(l, env), b = value(r, env);
  if (!isFinite(a) || !isFinite(b)) return false;
  const eq = near(a, b);
  return op === '=' ? eq : op === '≤' ? eq || a < b : op === '≥' ? eq || a > b : op === '<' ? !eq && a < b : !eq && a > b;
};
const holds = (line, env) => line.alts.some(alt => alt.every(r => relTrue(r, env)));

// ---------- finding roots ----------

const pAdd = (a, b, s = 1) => Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] || 0) + s * (b[i] || 0));
const pMul = (a, b) => {
  const out = Array(a.length + b.length - 1).fill(0);
  a.forEach((x, i) => b.forEach((y, j) => { out[i + j] += x * y; }));
  return out;
};
// Drops leading terms that are only rounding noise
const pTrim = p => {
  const big = Math.max(...p.map(Math.abs)), q = p.slice();
  while (q.length > 1 && Math.abs(q.at(-1)) <= 1e-11 * big) q.pop();
  return q;
};

// The tree as [top, bottom] polynomials in v, or null when it is not one
function fraction(n, v, env) {
  if (!varsOf(n).has(v)) { const c = value(n, env); return isFinite(c) ? [[c], [1]] : null; }
  if (n[0] === 'var') return [[0, 1], [1]];
  if (n[0] === 'fn' || n[0] === 'int') return null;
  const a = fraction(n[1], v, env), b = fraction(n[2], v, env);
  if (!a || !b) return null;
  if (n[0] === '*') return [pMul(a[0], b[0]), pMul(a[1], b[1])];
  if (n[0] === '/') return [pMul(a[0], b[1]), pMul(a[1], b[0])];
  if (n[0] === '^') {
    if (varsOf(n[2]).size) return null;
    const e = value(n[2], env), k = Math.abs(e);
    if (!Number.isInteger(e) || k > 8) return null;
    let t = [1], d = [1];
    for (let i = 0; i < k; i++) { t = pMul(t, a[0]); d = pMul(d, a[1]); }
    return e < 0 ? [d, t] : [t, d];
  }
  return [pAdd(pMul(a[0], b[1]), pMul(b[0], a[1]), n[0] === '-' ? -1 : 1), pMul(a[1], b[1])];
}

function bisect(f, a, b) {
  let fa = f(a);
  for (let i = 0; i < 200 && a !== b; i++) {
    const m = (a + b) / 2, fm = f(m);
    if (fm === 0 || m === a || m === b) return m;
    if (fa < 0 === fm < 0) { a = m; fa = fm; } else b = m;
  }
  return (a + b) / 2;
}

function polyRoots(p) {
  p = pTrim(p);
  if (p.length < 2) return [];
  if (p.length === 2) return [-p[0] / p[1]];
  const f = x => p.reduceRight((s, c) => s * x + c, 0);
  const size = x => p.reduceRight((s, c) => s * Math.abs(x) + Math.abs(c), 0);
  if (p.length === 3) { // exact enough to land repeated roots on the nose
    const [c, b, a] = p, d = b * b - 4 * a * c, m = -b / (2 * a);
    if (Math.abs(d) <= 1e-10 * (b * b + Math.abs(4 * a * c))) return [m];
    if (d < 0) return [];
    const q = -(b + (b < 0 ? -1 : 1) * Math.sqrt(d)) / 2;
    return [q / a, c / q];
  }
  const edge = 1 + Math.max(...p.slice(0, -1).map(c => Math.abs(c / p.at(-1))));
  const turns = polyRoots(p.slice(1).map((c, i) => c * (i + 1))).sort((a, b) => a - b);
  const stops = [-edge, ...turns, edge], out = turns.filter(x => Math.abs(f(x)) <= 1e-11 * size(x));
  for (let i = 1; i < stops.length; i++)
    if (f(stops[i - 1]) * f(stops[i]) < 0) out.push(bisect(f, stops[i - 1], stops[i]));
  return out;
}

// Places where a relation can switch between true and false, as v changes
function switches({ l, r }, v, env) {
  inTime();
  const diff = ['-', l, r];
  if (!varsOf(diff).has(v)) return [];
  const q = fraction(diff, v, env);
  if (q) return [...polyRoots(q[0]), ...polyRoots(q[1])];
  // shortcut: roots inside √ are found by scanning, so a hidden repeated root could be missed; use algebra if that bites
  const f = x => value(diff, { ...env, [v]: x }), out = [];
  const xs = [0];
  for (let e = -3; e <= 4; e += 0.01) xs.push(10 ** e, -(10 ** e));
  xs.sort((a, b) => a - b);
  for (let i = 0; i < xs.length; i++) {
    const a = xs[i], fa = f(a);
    for (const c of [a, Math.round(a)]) if (near(f(c), 0)) out.push(c);
    if (i && isFinite(fa)) {
      const b = xs[i - 1], fb = f(b);
      if (isFinite(fb) && fa * fb < 0) out.push(bisect(f, b, a));
      else if (!isFinite(fb)) out.push(edgeOf(f, b, a));
    } else if (i && isFinite(f(xs[i - 1]))) out.push(edgeOf(f, a, xs[i - 1]));
  }
  return out;
}
function edgeOf(f, bad, good) {
  for (let i = 0; i < 100; i++) { const m = (bad + good) / 2; if (isFinite(f(m))) good = m; else bad = m; }
  return good;
}

// ---------- comparing two lines ----------

const SAMPLES = [1.37, 2.71, 0.83, 3.19, 5.43, 4.61, 7.07, 1.93];
const sampleEnv = (vars, t) => Object.fromEntries([...vars].map((v, i) => [v, SAMPLES[(t + 3 * i) % 8] + 0.1 * i]));
const union = (a, b) => new Set([...a, ...b]);
const uniq = xs => xs.filter(isFinite).sort((a, b) => a - b).filter((x, i, s) => !i || !near(x, s[i - 1]));

function sameExpr(a, b) {
  const vars = union(varsOf(a), varsOf(b));
  let seen = 0;
  for (let t = 0; t < 16; t++) {
    const env = sampleEnv(vars, t % 8);
    if (t > 7) for (const v in env) env[v] = -env[v] - 0.31;
    const p = value(a, env), q = value(b, env);
    if (!isFinite(p) || !isFinite(q)) continue;
    if (!near(p, q)) return false;
    seen++;
  }
  return seen ? true : null;
}

const isEq = line => line.alts.flat().every(r => r.op === '=');
const hasTrigVar = n => Array.isArray(n) && ((n[0] === 'fn' && /sin|cos|tan/.test(n[1]) && varsOf(n).size > 0) || n.some(hasTrigVar));
const trees = line => line.expr ? [line.expr] : line.alts.flat().flatMap(r => [r.l, r.r]);

// Which letter to treat as the unknown: the subject of the new line if it has one
function unknown(a, b) {
  const r = b.alts[0][0];
  if (r.l[0] === 'var' && a.vars.has(r.l[1])) return r.l[1];
  return [...b.vars].find(v => a.vars.has(v)) ?? [...a.vars, ...b.vars][0];
}

// A number written out, like -3.52, and how far off it may be if it was rounded
function written(n) {
  if (n[0] === '*' && n[1][0] === 'num' && n[1][1] === -1) { const w = written(n[2]); return w && { v: -w.v, give: w.give }; }
  return n[0] === 'num' ? { v: n[1], give: n[2] ? 0.5000001 * 10 ** -n[2] : 1e-6 * (1 + Math.abs(n[1])) } : null;
}
const isAnswer = r => r.op === '=' && r.l[0] === 'var' && !varsOf(r.r).size;
// A formula with an angle in it: false when it is only about one letter, or true when neither side can be sampled
function turning(a, b) {
  const all = union(a.vars, b.vars);
  if (all.size < 2) return false;
  const inside = n => !Array.isArray(n) ? [] : n[0] === 'fn' && /sin|cos|tan/.test(n[1]) ? [...varsOf(n)] : n.flatMap(inside);
  const angles = new Set([...trees(a), ...trees(b)].flatMap(inside)), v = unknown(a, b);
  return angles.has(v) ? true : v;
}
// Trig equations repeat for ever, so both lines are solved over two turns and the answers compared
function trigRoots(line, v) {
  const out = [], edge = 2 * Math.PI / about.turn, step = edge / 1440;
  for (const alt of line.alts) for (const { l, r } of alt) {
    const f = x => value(l, { [v]: x }) - value(r, { [v]: x });
    let a = -edge - step / 3, fa = f(a), before = fa;
    for (let x = a + step; x <= edge + step; x += step) {
      const fx = f(x);
      if (fa * fx <= 0) { const m = bisect(f, a, x); if (Math.abs(f(m)) < 1e-6) out.push(m); }
      else if (Math.abs(fa) < 0.01 && Math.abs(fa) <= Math.abs(before) && Math.abs(fa) <= Math.abs(fx)) { // touches zero without crossing
        let p = a - step, q = x;
        for (let i = 0; i < 80; i++) { const m = p + (q - p) / 3, n = q - (q - p) / 3; if (Math.abs(f(m)) < Math.abs(f(n))) q = n; else p = m; }
        if (Math.abs(f(p)) < 1e-9) out.push(p);
      }
      before = fa; fa = fx; a = x;
    }
  }
  return uniq(out).filter((x, i, all) => !i || x - all[i - 1] > 1e-4);
}
function compareTrig(a, b) {
  if (!isEq(a) || !isEq(b) || !a.vars.size || !b.vars.size) return { is: 'unsure' };
  const v = [...a.vars][0], edge = 2 * Math.PI / about.turn, A = trigRoots(a, v);
  if (!A.length) return { is: 'unsure' };
  const among = (x, all, give) => all.some(y => Math.abs(x - y) <= give);
  if (b.alts.every(alt => alt.every(isAnswer))) {
    const good = b.alts.flat().every(({ r }) => { const w = written(r) || { v: value(r, {}), give: 1e-6 }; return among(w.v % edge, A, w.give + 1e-6); });
    return { is: good ? 'answers' : 'different', v };
  }
  const B = trigRoots(b, v), inA = B.every(x => among(x, A, 1e-3)), inB = A.every(x => among(x, B, 1e-3));
  if (!B.length) return { is: 'unsure' };
  if (inA && inB) return { is: 'same', v };
  if (inA) return trees(b).some(hasTrigVar) ? { is: 'fewer', v, lost: A.filter(x => !among(x, B, 1e-3)), gained: [] } : { is: 'answers', v };
  return { is: inB ? 'more' : 'different', v };
}
// Two integrals agree when they differentiate to the same thing
function compareIntegrals(a, b) {
  const only = l => l.expr ? l.expr : l.alts.length === 1 && l.alts[0].length === 1 && l.alts[0][0].l[0] === 'var' ? l.alts[0][0].r : null;
  const p = only(a), q = only(b), all = [p, q].find(hasInt);
  if (!p || !q || (!a.expr && a.alts[0][0].l[1] !== b.alts[0][0].l[1])) return { is: 'unsure' };
  const find = n => n[0] === 'int' ? n[2] : n.filter(Array.isArray).map(find).find(Boolean);
  return antiderivative(diff(p, find(all)), q, find(all));
}
function antiderivative(f, F, v) {
  const s = sameExpr(f, diff(F, v));
  if (!s) return { is: s === null ? 'unsure' : 'different', kind: 'integrate' };
  return { is: hasInt(F) || [...varsOf(F)].some(x => x !== v && !varsOf(f).has(x)) ? 'same' : 'constant' };
}

// 'same' | 'fewer' (answers lost) | 'more' (answers gained) | 'different' | 'unsure'
function compare(a, b) {
  if (!!a.expr !== !!b.expr) return { is: 'unrelated' };
  if ([...trees(a), ...trees(b)].some(hasInt)) return compareIntegrals(a, b);
  if (!a.expr && [...trees(a), ...trees(b)].some(hasTrigVar)) {
    const v = turning(a, b);
    if (!v) return compareTrig(a, b);
    if (v === true) return { is: 'unsure' };
  }
  if (a.expr) {
    const s = sameExpr(a.expr, b.expr);
    return { is: s === null ? 'unsure' : s ? 'same' : 'different' };
  }
  const v = unknown(a, b), all = union(a.vars, b.vars);
  if (!v) return { is: holds(a, {}) === holds(b, {}) ? 'same' : 'different' };
  const many = all.size > 1;
  const lost = [], gained = [];
  let kept = 0;
  for (let t = 0; t < (many ? 8 : 1); t++) {
    const env = sampleEnv(all, t);
    const cuts = uniq([a, b].flatMap(n => n.alts.flat()).flatMap(r => switches(r, v, env)));
    const pts = [...cuts, ...cuts.slice(1).map((c, i) => (c + cuts[i]) / 2)];
    pts.push(...(cuts.length ? [cuts[0] - 1.234, cuts.at(-1) + 1.234] : [0.777]));
    for (const x of pts) {
      const e = { ...env, [v]: x }, p = holds(a, e), q = holds(b, e);
      if (p && q) kept++;
      else if (p) lost.push(x);
      else if (q) gained.push(x);
    }
  }
  // In a formula, r = √(A/π) is fine: lengths are not negative
  if (many && kept && !gained.length && lost.every(x => x < 0)) return { is: 'same', v };
  if (!kept && !lost.length && !gained.length) return { is: many ? 'unsure' : 'same', v };
  const is = !lost.length && !gained.length ? 'same'
    : many || !isEq(a) || !isEq(b) || !kept ? 'different'
    : !gained.length ? 'fewer' : !lost.length ? 'more' : 'different';
  return { is, lost, gained, v };
}

// x = 3.33 after 3x = 10: right, just rounded
function roundedFrom(a, b, lengths) {
  if (a.expr && b.expr) { const w = !a.vars.size && b.expr[2] && written(b.expr) || (!a.vars.size && b.expr[0] === '*' && written(b.expr)); return !!w && Math.abs(value(a.expr, {}) - w.v) <= w.give; }
  const p = one(a), n = one(b), w = n && written(n.r); // sin(x) = 8sin(75)/12, then sin(x) = 0.644
  if (p && w && !varsOf(p.r).size && varsOf(n.l).size && sameExpr(p.l, n.l)) return Math.abs(value(p.r, {}) - w.v) <= w.give;
  if (!b.alts || !a.alts || a.vars.size !== 1 || !isEq(a) || !isEq(b)) return false;
  const v = [...a.vars][0];
  const roots = uniq(a.alts.flat().flatMap(r => switches(r, v, {}))).filter(x => holds(a, { [v]: x }) && (!lengths || x > 0));
  return b.alts.length === roots.length && b.text.split(' or ').every(p => {
    const m = p.match(/^\s*(\w)\s*=\s*(-?\s*\d*\.(\d+))\s*$/);
    return m && m[1] === v && roots.some(x => Math.abs(x - +m[2].replace(/\s/g, '')) <= 0.5000001 * 10 ** -m[3].length);
  });
}

// ---------- working out the fix ----------

// The fix only decides which hint to give, so it gets a moment and no more: without a limit, an odd line
// could hold up the page for seconds. Each answer is kept, because the page is checked again after every stroke.
const MOMENT = 50, fixes = new Map();
let until = Infinity;
function inTime() { if (performance.now() > until) throw inTime; }
function briefly(key, search) {
  if (fixes.has(key)) return fixes.get(key);
  let fix = null;
  until = performance.now() + MOMENT;
  try { fix = search(); } catch (e) { if (e !== inTime) throw e; } finally { until = Infinity; }
  if (fixes.size > 500) fixes.clear();
  fixes.set(key, fix);
  return fix;
}

const pretty = k => Number.isInteger(k) ? String(k) : null;
function asFraction(k) {
  for (let d = 2; d <= 20; d++) if (near(k * d, Math.round(k * d))) return `${Math.round(k * d)}/${d}`;
  return null;
}
const tryParse = s => { try { return parse(s); } catch { return null; } };

// Smallest single change to `text` that makes `ok` true. `targets` gives [relation or expr, env, goal] to solve for a number.
function repair(text, ok, solveFor) {
  const good = s => { inTime(); const p = tryParse(s); return p && ok(p) ? s : null; };
  const swap = (i, n, c) => text.slice(0, i) + c + text.slice(i + n);
  const spots = [...text.matchAll(/[<>≤≥]/g)];
  if (spots.length) {
    const s = good(text.replace(/[<>≤≥]/g, c => FLIP[c]));
    if (s) return { text: s, kind: 'flip' };
    const e = good(text.replace(/[<>≤≥]/g, c => ({ '<': '≤', '≤': '<', '>': '≥', '≥': '>' })[c]));
    if (e) return { text: e, kind: 'edge' };
  }
  const ops = [...text.matchAll(/[-+−×*÷/]/g)].reverse();
  for (const [from, to, kind] of [['-−', '+', 'sign'], ['+', '-', 'sign'], ['*×', '/', 'op'], ['/÷', '×', 'op']])
    for (const m of ops) if (from.includes(m[0])) {
      const s = good(swap(m.index, 1, to));
      if (s) return { text: s.replace(/(^|[=<>≤≥(]\s*)\+\s*/g, '$1'), kind, at: text.slice(m.index).match(/^.\s*[\w.√]*/)[0] };
    }
  // A missing minus at the front of a side or bracket
  for (const m of [...text.matchAll(/(^|[=<>≤≥(])(\s*)(?=[\w√(])/g)].reverse()) {
    if (!m.index && REL.test(text)) continue; // "-x = ..." only hides the slip
    const s = good(text.slice(0, m.index + m[0].length) + '-' + text.slice(m.index + m[0].length));
    if (s) return { text: s, kind: 'sign', at: text.slice(m.index + m[0].length).match(/^[\w.√(]*/)[0] };
  }
  const nums = [...text.matchAll(/\d+\.?\d*|[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g)].reverse();
  for (const wantFraction of [false, true])
    for (const m of nums) {
      const isSup = SUP.includes(m[0][0]);
      const before = text.slice(0, m.index), after = text.slice(m.index + m[0].length);
      const alone = /(^|[=<>≤≥]|or)\s*-?\s*$/.test(before) && /^\s*($|[=<>≤≥]|or)/.test(after);
      if (wantFraction && (!alone || isSup)) continue;
      if (isSup || /\^\s*$/.test(before)) {
        for (const n of [2, 3, 1, 4, 5, 6]) {
          const s = good(before + (isSup ? SUP[n] : n) + after);
          if (s) return { text: s, kind: 'power', at: m[0] };
        }
        continue;
      }
      const hole = tryParse(before + '(#)' + after);
      if (!hole) continue;
      for (const k of uniq(solveFor(hole))) {
        const near0 = Math.abs(k - Math.round(k)) < 1e-6 ? Math.round(k) : k;
        if (!near0 && !alone) continue; // "0x" is never what anyone meant
        const shown = wantFraction ? asFraction(near0) : pretty(near0);
        if (!shown) continue;
        const sign = before.match(/([-+−])(\s*)$/);
        let s;
        if (near0 < 0 && sign) s = before.slice(0, sign.index) + (sign[1] === '+' ? '-' : '+') + sign[2] + shown.slice(1) + after;
        else if (near0 < 0 && !/(^|[=<>≤≥(]|or)\s*$/.test(before)) continue;
        else s = before + shown + after;
        s = s.replace(/(^|[=<>≤≥(]\s*)\+\s*/g, '$1');
        if (good(s)) return { text: s, kind: 'number', at: m[0] };
      }
    }
  return null;
}

const exprHoles = goal => hole => {
  if (!hole.expr) return [];
  const env = sampleEnv(union(varsOf(goal), hole.vars), 1);
  return switches({ l: hole.expr, r: ['num', value(goal, env)] }, '#', env);
};
const lineHoles = prev => hole => {
  if (!hole.alts) return [];
  const all = union(prev.vars, hole.vars);
  all.delete('#');
  const v = [...all][0], env = sampleEnv(all, 1);
  const roots = v ? uniq(prev.alts.flat().flatMap(r => switches(r, v, env))) : [0];
  return hole.alts.flat().filter(r => varsOf(r.l).has('#') || varsOf(r.r).has('#'))
    .flatMap(r => roots.flatMap(x => switches(r, '#', v ? { ...env, [v]: x } : env)));
};

// Multiplied out, for when no single change will do
function expanded(expr) {
  const vars = [...varsOf(expr)];
  const q = vars.length === 1 && fraction(expr, vars[0], {});
  if (!q || pTrim(q[1]).length > 1) return null;
  const c = pTrim(q[0].map(x => x / q[1][0]));
  if (!c.every(x => near(x, Math.round(x)))) return null;
  const s = c.map((x, i) => {
    const n = Math.round(x), a = Math.abs(n);
    if (!n) return '';
    return (n < 0 ? '-' : '+') + (i && a === 1 ? '' : a) + (i ? vars[0] : '') + (i > 1 ? '^' + i : '');
  }).reverse().join('').replace(/^\+/, '');
  return s ? { text: s.replace(/(?<=.)[-+]/g, ' $& '), kind: 'whole' } : null;
}

// "x = 2 or x = 3", when the student was already writing answers
function answers(prev, line) {
  if (prev.vars.size !== 1 || !isEq(prev) || !line.alts.every(a => a.length === 1 && a[0].l[0] === 'var' && !varsOf(a[0].r).size)) return null;
  const v = [...prev.vars][0];
  const roots = uniq(prev.alts.flat().flatMap(r => switches(r, v, {}))).filter(x => holds(prev, { [v]: x }));
  const text = roots.map(x => `${v} = ${Number.isInteger(+x.toFixed(9)) ? +x.toFixed(9) : asFraction(x)}`).join(' or ');
  return roots.length && !text.includes('null') ? { text, kind: 'whole' } : null;
}

function findFix(prev, line, raw) {
  if (line.expr) return repair(raw, p => p.expr && sameExpr(prev.expr, p.expr), exprHoles(prev.expr)) || expanded(prev.expr);
  // If one side was copied down unchanged, the slip is on the other side
  if (prev.alts.length === 1 && line.alts.length === 1 && prev.alts[0].length === 1 && line.alts[0].length === 1) {
    const [p, n] = [prev.alts[0][0], line.alts[0][0]];
    const at = raw.replace(/<=|>=/g, m => m === '<=' ? '≤' : '≥'), i = at.search(REL);
    if (p.op === n.op) {
      const okL = sameExpr(p.l, n.l), okR = sameExpr(p.r, n.r);
      if (okL !== okR) {
        const goal = okR ? p.l : p.r, side = okR ? at.slice(0, i) : at.slice(i + 1);
        const f = repair(side, q => q.expr && sameExpr(goal, q.expr), exprHoles(goal));
        if (f) return { ...f, text: okR ? f.text + at.slice(i) : at.slice(0, i + 1) + f.text };
      }
    }
  }
  return repair(raw, p => p.alts && compare(prev, p).is === 'same', lineHoles(prev)) || answers(prev, line);
}

// What sort of slip it was, so the page can nudge without giving the answer away
function kindOf(prev, fix, line) {
  const flat = l => l.text.replace(/\^\(\d+\)/g, ''), count = (l, c) => flat(l).split(c).length - 1;
  const opened = count(prev, '(') > count(line, '('), nums = l => (flat(l).match(/\d+\.?\d*/g) || []).map(Number);
  if (fix?.kind === 'flip' || fix?.kind === 'edge') return 'inequality';
  if (opened && /\([^()]*[-+][^()]*\)\s*\^\(?2/.test(prev.text)) return 'square';
  if (count(line, '(') > count(prev, '(')) return 'factor';
  if (opened) return 'bracket';
  if (count(prev, '/') > 1 && count(line, '/') < count(prev, '/')) return 'fraction';
  if (fix?.kind === 'sign') return 'sign';
  if (fix?.kind === 'power') return 'power';
  if (fix?.kind === 'op') return 'sides';
  if (fix?.kind === 'number') {
    if (!line.alts) return 'sum';
    // Out by exactly twice a number above: it was added when it should have been taken away
    const out = Math.abs(Number(fix.at) - Number((fix.text.match(/-?\d+\.?\d*$/) || [])[0]));
    return nums(prev).some(n => n && near(out, 2 * n)) ? 'sign' : 'sides';
  }
  return line.vars.size > 1 && line.alts ? 'separate' : 'other';
}

// ---------- questions with more than one equation ----------

const one = line => line.alts?.length === 1 && line.alts[0].length === 1 && line.alts[0][0].op === '=' ? line.alts[0][0] : null;
const digits = line => (line.text.replace(/\^\(\d+\)/g, '').match(/\d+\.?\d*|π/g) || []);
const flatSum = n => ['+', '-'].includes(n[0]) ? flatSum(n[1]) && flatSum(n[2]) : varsOf(n).size === 1;

// Is this a second equation to use with the first, rather than a wrong step from it?
function isGiven(q, line, fix, base = q.first) {
  const a = one(q.first), b = one(line), all = union(q.first.vars, line.vars);
  if (!a || !b || !q.setup || all.size < 2 || ![...line.vars].some(v => q.first.vars.has(v))) return false;
  if (isAnswer(b)) return base.vars.size > 1; // y = 2x + 1, then x = 3
  if (all.size > (q.given.length > 1 || (digits(line).length && digits(q.first).length) ? 3 : 2) || line.vars.size < 2 || q.given.length >= all.size) return false;
  if (all.size === 3 && !(flatSum(a.l) && flatSum(b.l) && !varsOf(a.r).size && !varsOf(b.r).size)) return false;
  // 2x + y = 7 and 2x - y = 1 are laid out alike, which a rearrangement would not be
  if (flatSum(a.l) && flatSum(b.l) && !varsOf(a.r).size && !varsOf(b.r).size) return !fix || fix.kind === 'sign';
  if (fix) return false;
  const alone = r => r.l[0] === 'var' && !varsOf(r.r).has(r.l[1]);
  if (alone(b) && alone(a) && a.l[1] !== b.l[1]) return false;
  const seen = digits(q.first);
  return !(alone(b) && digits(line).every(d => seen.includes(d)));
}

// Every answer to a set of equations, found by Newton's method from many starting points
const solved = new Map();
function solveAll(lines) {
  const key = lines.map(l => l.text).join(';');
  if (solved.has(key)) return solved.get(key);
  let eqs = lines.flatMap(l => l.alts[0]).map(r => ['-', r.l, r.r]);
  const fixed = {};
  for (let again = true; again;) { // use up x = 3 first
    again = false;
    for (const e of eqs) if (e[1][0] === 'var' && !varsOf(e[2]).size) { fixed[e[1][1]] = value(e[2], {}); eqs = eqs.filter(o => o !== e).map(o => subst(o, e[1][1], N(fixed[e[1][1]]))); again = true; break; }
  }
  const vars = [...new Set(eqs.flatMap(e => [...varsOf(e)]))], n = vars.length, out = [];
  eqs = eqs.filter(e => varsOf(e).size);
  if (!n) out.push({ ...fixed });
  else if (n === eqs.length && n <= 3) {
    const at = n === 1 ? [-40, -9, -4, -2, -1, -0.4, 0.3, 0.9, 2.1, 4.2, 9.5, 40] : n === 2 ? [-15, -6, -2.6, -1.1, 0.4, 1.3, 3.2, 7.5, 16] : [-3, 0.5, 4];
    const slopes = eqs.map(e => vars.map(v => { try { return diff(e, v); } catch { return null; } }));
    if (!slopes.flat().includes(null)) for (let c = 0; c < at.length ** n; c++) {
      const env = Object.fromEntries(vars.map((v, i) => [v, at[Math.floor(c / at.length ** i) % at.length]]));
      let good = false;
      for (let step = 0; step < 60; step++) {
        const F = eqs.map(e => value(e, env)), M = slopes.map((row, i) => [...row.map(d => value(d, env)), -F[i]]);
        if (!F.every(isFinite)) break;
        for (let i = 0; i < n; i++) { // Gaussian elimination
          const p = M.slice(i).reduce((b, row, j) => Math.abs(row[i]) > Math.abs(M[b][i]) ? j + i : b, i);
          [M[i], M[p]] = [M[p], M[i]];
          for (let j = 0; j < n; j++) if (j !== i) { const f = M[j][i] / M[i][i]; for (let m = i; m <= n; m++) M[j][m] -= f * M[i][m]; }
        }
        const move = M.map((row, i) => row[n] / row[i]);
        if (!move.every(isFinite)) { good = F.every(f => Math.abs(f) < 1e-12); break; }
        vars.forEach((v, i) => { env[v] += move[i]; });
        if (move.every((m, i) => Math.abs(m) < 1e-11 * (1 + Math.abs(env[vars[i]])))) { good = true; break; }
      }
      if (good && eqs.every(e => Math.abs(value(e, env)) < 1e-7) && !out.some(o => vars.every(v => Math.abs(o[v] - env[v]) < 1e-5))) out.push({ ...fixed, ...env });
    }
  }
  if (solved.size > 200) solved.clear();
  solved.set(key, out);
  return out;
}
// Does a line agree with the answers to the whole set?
function agrees(line, sols) {
  const fits = (r, env) => { const w = isAnswer(r) && written(r.r); return w ? Math.abs(env[r.l[1]] - w.v) <= w.give + 1e-6 : relTrue(r, env) || Math.abs(value(r.l, env) - value(r.r, env)) < 1e-6; };
  if ([...line.vars].some(v => !(v in sols[0]))) return null;
  // x = 1 or x = -2 lists answers, so each has to be one; anything else has to be true of them all
  if (line.alts.every(alt => alt.every(isAnswer))) return line.alts.every(alt => sols.some(env => alt.every(r => fits(r, env))));
  return sols.every(env => line.alts.some(alt => alt.every(r => fits(r, env))));
}

// ---------- saying what went wrong ----------

// Every sentence here is about the student's own numbers and is worked out, not guessed. If nothing certain can be said it
// returns null. It says what happened and where, and stops short of the right line.
const say_ = x => { const r = Math.round(x), n = near(x, r) ? String(r) : near(x * 100, Math.round(x * 100)) ? String(+x.toFixed(2)) : (x => { for (let d = 3; d <= 12; d++) if (near(x * d, Math.round(x * d))) return `${Math.round(x * d)}/${d}`; return null; })(x) || String(+x.toPrecision(3)); return n.replace('-', '−'); };
const raised = i => i > 1 ? [...String(i)].map(c => SUP[c]).join('') : '';
const termOf = (c, i, v) => !i ? say_(c) : (near(Math.abs(c), 1) ? (c < 0 ? '−' : '') : say_(c).replace(/(.+\/.+)/, '($1)')) + v + raised(i);
const polyText = (p, v) => p.map((c, i) => near(c, 0) ? null : [c, i]).filter(Boolean).reverse().map(([c, i], n) => n ? (c < 0 ? ' − ' : ' + ') + termOf(Math.abs(c), i, v) : termOf(c, i, v)).join('') || '0';
const kindOfTerm = (i, v) => i ? `${v}${raised(i)} term` : 'number on its own';
function poly(tree, v) {
  const q = fraction(tree, v, {});
  if (!q || pTrim(q[1]).length > 1) return null;
  return pTrim(q[0].map(c => c / q[1][0])).map(c => near(c, Math.round(c)) ? Math.round(c) : c);
}
const at = (p, i) => p[i] || 0;
const zero = p => p.every(c => near(c, 0));
const pretty_ = s => s.replace(/\^\((-?\d+)\)|\^(\d)/g, (_, a, b) => [...(a || b)].map(c => c === '-' ? '⁻' : SUP[c]).join('')).replace(/sqrt/g, '√').replace(/\*/g, '×').replace(/\s*([=<>≤≥])\s*/g, ' $1 ').replace(/(?<=[\w)²³])\s*([+-])\s*/g, ' $1 ').replace(/-/g, '−').trim();
const listed = xs => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`;

// k(ax + b) inside a tree: [outside, the bracket], when the outside is a plain number or a letter
function brackets(n, out = []) {
  if (!Array.isArray(n)) return out;
  if (n[0] === '*') for (const [k, b] of [[n[1], n[2]], [n[2], n[1]]]) if ('+-'.includes(b[0]) && !'+-'.includes(k[0])) out.push([k, b]);
  n.forEach(c => brackets(c, out));
  return out;
}
// Which terms differ between what the line should say and what it says
function byTerm(want, got, v, from) {
  const n = Math.max(want.length, got.length), off = [], right = [];
  for (let i = n - 1; i >= 0; i--) if (!near(at(want, i), at(got, i))) off.push(i); else if (!near(at(want, i), 0)) right.push(i);
  if (!off.length || off.length > 2) return null;
  const i = off[0], good = right.length ? `The ${listed(right.map(j => kindOfTerm(j, v)))} ${right.length > 1 ? 'are' : 'is'} right. ` : '';
  if (off.length === 1) for (const [k, b] of brackets(from)) {
    const out = poly(k, v), inside = poly(b, v);
    if (!out || !inside || out.length > 1 || near(at(inside, i), 0)) continue;
    const times = say_(out[0]), left = termOf(at(inside, i), i, v);
    if (near(at(got, i) - (at(want, i) - out[0] * at(inside, i)), at(inside, i))) return `The ${times} outside the bracket multiplies everything inside. You used it on ${listed(right.map(j => termOf(at(inside, j), j, v)).filter(t => t !== '0')) || 'the rest'}, but not on ${left}.`;
    if (near(at(got, i) - (at(want, i) - out[0] * at(inside, i)), -out[0] * at(inside, i))) return `${good}The sign of the ${kindOfTerm(i, v)} is wrong. It comes from ${times} × ${left.startsWith('−') ? `(${left})` : left}.`;
  }
  if (off.length === 1 && near(at(got, i), 0)) return `${good}The ${kindOfTerm(i, v)} has gone missing.`;
  if (off.length === 1 && near(at(want, i), 0)) return `${good}There should not be ${i ? `an ${v}${raised(i)} term` : 'a number on its own'} at all, but you have ${termOf(at(got, i), i, v)}.`;
  if (off.length === 1 && near(at(want, i), -at(got, i))) return `${good}The ${kindOfTerm(i, v)} has the wrong sign.`;
  return off.length === 1 ? `${good}Work out the ${kindOfTerm(i, v)} again: it is not ${termOf(at(got, i), i, v)}.` : good ? `${good}The ${listed(off.map(j => kindOfTerm(j, v)))} are not.` : null;
}
// From one equation to the next: what was done to each side?
function bothSides(a, b, v) {
  const [l, r, L, R] = [a.l, a.r, b.l, b.r].map(t => poly(t, v));
  if (!l || !r || !L || !R) return null;
  const k = (p, q) => { const i = p.findIndex(c => !near(c, 0)); if (i < 0) return null; const x = at(q, i) / p[i]; return x && p.length === q.length && p.every((c, j) => near(c * x, at(q, j))) ? x : null; };
  const did = x => near(Math.abs(x), 1) ? 'changed the sign of' : Math.abs(x) < 1 ? 'divided' : 'multiplied', by = x => near(Math.abs(x), 1) ? '' : ` by ${say_(Math.abs(x) < 1 ? 1 / x : x)}`;
  const x = k(l, L), y = zero(r) ? null : k(r, R);
  const plainly = x && [x, 1 / x].some(n => near(n, Math.round(n))); // by 4 or a third, not by 1.56
  if (plainly && !near(x, 1) && !zero(r) && l.length > 1) {
    if (y && near(y, 1)) return `You ${did(x)} the left side${by(x)}, but left the right side as it was.`;
    if (y && near(y * x, 1)) return `You ${did(x)} the left side${by(x)}, but ${did(y)} the right side${by(y)}.`;
    if (r.length === 1 && R.length === 1) return `You ${did(x)} the left side${by(x)}, which is fine. Now do the same to the right: ${Math.abs(x) < 1 ? `${say_(r[0])} ÷ ${say_(1 / x)}` : `${say_(r[0])} × ${say_(x)}`} is not ${say_(R[0])}.`;
  }
  const d = pTrim(pAdd(l, L, -1)), e = pTrim(pAdd(r, R, -1)), one_ = p => p.filter(c => !near(c, 0)).length === 1 ? p.findIndex(c => !near(c, 0)) : -1, i = one_(d);
  if (i >= 0 && !zero(d)) {
    const t = d[i], took = t > 0 ? 'took' : 'added', amount = termOf(Math.abs(t), i, v), off = t > 0 ? `took ${amount} off` : `added ${amount} to`;
    if (zero(e)) return `You ${off} the left side, but left the right side as it was.`;
    if (zero(pTrim(pAdd(d, e)))) return `You ${off} the left side, but ${t > 0 ? `added ${amount} to` : `took ${amount} off`} the right. Both sides need the same.`;
    if (!i && r.length === 1 && R.length === 1) return `You ${off} the left side, which is fine. Now do the same to the right: ${say_(r[0])} ${t > 0 ? '−' : '+'} ${amount} is not ${say_(R[0])}.`;
  }
  return null;
}
// Puts a number in and shows the two sides disagree
function tryIt(line, v, x) {
  if (holds(line, { [v]: x })) return null;
  for (const { l, op, r } of line.alts.flat()) {
    const a = value(l, { [v]: x }), b = value(r, { [v]: x });
    if (op !== '=' || !isFinite(a) || !isFinite(b) || Math.abs(a - b) < 0.006 * (1 + Math.abs(b))) continue;
    const text = pretty_(line.text), sum = varsOf(r).size ? `the left side makes ${say_(a)} and the right side makes ${say_(b)}` : `the left side makes ${say_(a)}, not ${say_(b)}`;
    return `Put ${v} = ${say_(x)} into ${text}: ${sum}.`;
  }
  return null;
}
function because(kind, base, line, fix, more = {}) {
  const vars = [...union(base?.vars || new Set(), line.vars)], v = vars[0];
  if (more.prev?.alts && line.alts && line.vars.size === 1 && [...line.vars].every(x => more.prev.vars.has(x)) && more.prev.vars.size === 1) { const said = because(kindOf(more.prev, null, line), more.prev, line, null); if (said) return said; }
  if (more.sols?.length && line.alts) { // two equations at once
    const s = more.sols[0], r = line.alts[0][0];
    if (line.alts.length === 1 && isAnswer(r)) for (const g of more.given) for (const e of g.alts.flat()) {
      const env = { ...s, [r.l[1]]: value(r.r, {}) }, a = value(e.l, env), b = value(e.r, env), others = [...g.vars].filter(x => x !== r.l[1]);
      if (g.vars.has(r.l[1]) && others.length && !near(a, b)) return `With ${listed(others.map(o => `${o} = ${say_(s[o])}`))}, ${r.l[1]} = ${say_(value(r.r, {}))} does not fit ${pretty_(g.text)}: the left side makes ${say_(a)}, not ${say_(b)}.`;
    }
    return 'The pair of numbers that fits both of your equations does not fit this line. Look at how you put the two equations together.';
  }
  if (!line.vars.size && line.alts) {
    for (const { l, op, r } of line.alts.flat()) { const a = value(l, {}), b = value(r, {}); if (op === '=' && isFinite(a) && !near(a, b)) return `The two sides are not equal: the right side is too ${b > a ? 'big' : 'small'}.`; }
    return null;
  }
  if (kind === 'differentiate' && more.want) {
    const p = poly(more.def, more.v), want = poly(more.want, more.v), got = poly(more.got, more.v);
    if (!p || !want || !got) return null;
    for (let i = p.length - 1; i > 0; i--) if (!near(at(p, i), 0) && !near(at(want, i - 1), at(got, i - 1))) {
      const t = termOf(p[i], i, more.v);
      if (near(at(got, i), at(want, i) + p[i])) return `You left ${t} as it was. It needs differentiating too.`;
      if (near(at(got, i - 1), p[i])) return `For ${t}, you took one off the power but did not multiply by the ${i}.`;
      return `Look at ${t} again. It does not differentiate to ${near(at(got, i - 1), 0) ? 'nothing' : termOf(at(got, i - 1), i - 1, more.v)}.`;
    }
    return !near(at(got, 0), at(want, 0)) ? 'A number on its own disappears when you differentiate.' : null;
  }
  if (kind === 'integrate' && more.want) { const a = poly(more.want, more.v), b = poly(more.got, more.v); return a && b ? `Differentiate your answer and you get ${polyText(b, more.v)}, not ${polyText(a, more.v)}.` : null; }
  if (!base) return null;
  if (line.expr && base.expr) {
    if (!vars.length) { const a = value(base.expr, {}), b = value(line.expr, {}); return near(a, b) || !isFinite(a) || !isFinite(b) ? null : `This line comes to ${say_(b)}, which is ${b > a ? 'more' : 'less'} than the line above.`; }
    if (vars.length === 1) {
      const want = poly(base.expr, v), got = poly(line.expr, v);
      if (want && got) {
        if (kind === 'factor') return `Your brackets multiply out to ${polyText(got, v)}, but the line above is ${polyText(want, v)}.`;
        if (kind === 'square' && near(at(got, 1), 0) && !near(at(want, 1), 0)) return `Squaring a bracket means writing it twice and multiplying everything by everything. That gives ${v} terms too, and yours has none.`;
        const said = byTerm(want, got, v, base.expr);
        if (said) return said;
      }
      for (const x of [2, 3, 5, 1, 4]) { const a = value(base.expr, { [v]: x }), b = value(line.expr, { [v]: x }); if (isFinite(a) && isFinite(b) && !near(a, b)) return `Try ${v} = ${x}: the line above makes ${say_(a)}, but yours makes ${say_(b)}.`; }
    }
    return null;
  }
  const a = one(base), b = one(line);
  if (more.slope) return `Your dy/dx was ${pretty_(more.slope)}, but this line does not match it.`;
  if (more.set) return `${pretty_(more.set)} does not come to ${say_(value(b.r, {}))}.`;
  if (vars.length > 1 && vars.length < 5 && a && b && b.l[0] === 'var' && !varsOf(b.r).has(b.l[1])) { // a formula rearranged: put numbers in
    const w = b.l[1], env = {};
    [...line.vars].filter(x => x !== w).forEach((x, i) => { env[x] = [12, 2, 3, 5][i]; });
    const got = value(b.r, env), all = { ...env, [w]: got }, p = value(a.l, all), q = value(a.r, all);
    if ([...base.vars].every(x => x in all) && isFinite(got) && isFinite(p) && isFinite(q) && !near(p, q)) return `Try ${listed(Object.keys(env).map(x => `${x} = ${env[x]}`))}. Your line gives ${w} = ${say_(got)}, but then the two sides of ${pretty_(base.text)} make ${say_(p)} and ${say_(q)}.`;
  }
  if (vars.length === 1 && a && b) {
    const [l, r, L, R] = [a.l, a.r, b.l, b.r].map(t => poly(t, v));
    if (l && r && L && R) {
      if (kind === 'factor' && zero(r) && zero(R)) return `Your brackets multiply out to ${polyText(L, v)}, but the line above has ${polyText(l, v)}.`;
      const same = (p, q) => pTrim(pAdd(p, q, -1)).every(c => near(c, 0));
      if (brackets(a.l).length && same(r, R)) { const said = byTerm(l, L, v, a.l); if (said) return said; }
      const said = bothSides(a, b, v);
      if (said) return said;
      if (same(r, R)) { const t = byTerm(l, L, v, a.l); if (t) return t; }
    }
  }
  if (vars.length === 1 && line.alts && !line.alts.flat().every(r => r.op === '=')) {
    if (fix?.kind === 'flip') return 'To get here you multiplied or divided by a negative number, and that turns the sign round.';
    if (fix?.kind === 'edge') return 'The line has gained or lost its “or equal to”.';
    for (const x of [0, 1, -1, 2, -2, 3, -3, 4, 5, -4, -5, 6, 8, 10, -6, -8, -10]) { const a = holds(base, { [v]: x }), b = holds(line, { [v]: x }); if (a !== b) return `Try ${v} = ${say_(x)}: it fits ${b ? 'this line but not the line above' : 'the line above but not this one'}.`; }
    return null;
  }
  if (vars.length === 1 && line.alts) for (const x of line.alts.flat().every(isAnswer) ? line.alts.flat().map(r => value(r.r, {})) : uniq(line.alts.flat().flatMap(r => switches(r, v, {}))).sort((p, q) => (q > 0) - (p > 0))) { const said = tryIt(base, v, x); if (said) return line.alts.flat().every(isAnswer) ? said : said.replace(/^Put (.+?) into/, 'Your line would mean $1. Put that into'); }
  return null;
}
// What went wrong on line i, in the student's own numbers, or null
let asking = -1;
function explain(lines, i) {
  const keep = bridge(lines);
  asking = keep.indexOf(i);
  try { return mark(keep.map(n => lines[n]))[asking]?.why || null; } catch { return null; } finally { asking = -1; }
}

// ---------- marking a page ----------

// Returns one mark per line: {is: blank|start|ok|note|wrong|carried|unsure|unread, kind, fix}
function mark(lines) {
  const was = about;
  try { return markAll(lines); } finally { about = was; }
}
// A tick has to be earned: by a step that changes something, not by a stray mark, a copied line or 3 = 3
const bare = l => l.text.replace(/\s/g, '');
const doesSums = l => /[-+*/^(√%]|sqrt|sin|cos|tan|log|ln/.test(bare(l).replace(/^-/, ''));
const earned = (from, to) => bare(from) !== bare(to) && (!!to.alts || doesSums(from) || doesSums(to));
const isFact = l => !!l.alts && !l.vars.size && doesSums(l) && l.alts.every(alt => alt.every(r => JSON.stringify(r.l) !== JSON.stringify(r.r)));
function markAll(lines) {
  const out = [];
  let prev = null, base = null, wrongAt = 0, q = null, loose = false;
  // How to read this question, from everything in it
  const setAbout = i => {
    let z = i; while (z < lines.length && lines[z].trim()) z++;
    const all = lines.slice(i, z).join('\n'), trig = /sin|cos|tan/.test(all);
    about = plain();
    about.euler = /e\s*\^|e[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]|ln/.test(all);
    if (trig && /π|pi|d\/d|dy|[fgh]['′’]|∫/.test(all)) about.turn = 1;
  };
  lines.forEach((raw, i) => {
    const text = raw.replace(/[−–—]/g, '-').trim();
    if (!text) { prev = base = q = null; wrongAt = 0; loose = false; return out.push({ is: 'blank' }); }
    if (!i || !lines[i - 1].trim()) setAbout(i);
    let line;
    const tail = /^=/.test(tidy(text));
    try { line = parse(tail ? text.slice(1) : text); }
    catch (e) {
      return out.push({ is: 'unread' });
    }
    if (tail && line.expr) { // "= 3x + 6" carries on from the right-hand side above
      const toExpr = p => p?.alts ? { expr: p.alts.at(-1).at(-1).r, text: p.text.split(REL).at(-1), vars: p.vars } : p;
      prev = toExpr(prev); base = toExpr(base);
    }
    const define = () => { // y = x² - 4x and f(x) = x² - 4x can be differentiated later
      const r = one(line);
      if (r && r.l[0] === 'var' && varsOf(r.r).size === 1 && !varsOf(r.r).has(r.l[1]) && !hasInt(r.r) && ![DY, DDY].includes(r.l[1])) {
        const def = { tree: r.r, v: [...varsOf(r.r)][0], name: r.l[1] };
        q.def ??= def;
        if (/^[fgh]$/.test(r.l[1])) about.defs[r.l[1]] = def;
      }
    };
    const start = () => {
      prev = base = line; wrongAt = 0; loose = false;
      q = { first: line, given: [line], setup: true, def: null, slope: null, xs: [], lengths: /^[a-z]\^\(?2\)?=/i.test(line.text.replace(/\s/g, '')) && line.vars.size === 1 && line.text.split('^').length > 2 };
      if (line.alts?.length === 1 && line.alts[0].length > 1 && line.alts[0].every(r => r.op === '=') && line.vars.size > 1 && !line.alts[0].some((r, n, all) => n && all[n - 1].r === r.l)) q.system = true;
      define();
    };
    const say = m => { out.push(m); if (['ok', 'start', 'note', 'unsure'].includes(m.is)) wrongAt = 0; };
    const wrong = (kind, fix, more, found) => { out.push({ is: 'wrong', kind, fix, ...(asking === i && { why: because(kind, base, line, found, more) }) }); prev = line; wrongAt = i + 1; };

    // Something like 3/4 + 1/6 = 11/12 is right or wrong by itself
    if (line.alts && !line.vars.size) {
      const rounded = line.alts.every(alt => alt.every(r => { const w = written(r.r); return relTrue(r, {}) || (w && r.op === '=' && Math.abs(value(r.l, {}) - w.v) <= w.give); }));
      if (!holds(line, {}) && !rounded) {
        const f = briefly(text, () => repair(text, p => p.alts && !p.vars.size && holds(p, {}), lineHoles(line)));
        return out.push({ is: 'wrong', kind: 'sum', fix: /[-+*×÷/]/.test(text) ? f?.text : undefined, ...(asking === i && { why: because('sum', null, line) }) });
      }
      if (prev) return out.push({ is: isFact(line) ? 'ok' : 'start' });
    }
    const first = !prev;
    if (first) {
      start();
      return out.push({ is: 'start', fact: isFact(line) }); // sin(90) = 1 is right all by itself
    }

    const lengthy = l => /^[^=]*=/.test(l.text) && l.vars.size === 1 && (l.text.match(/\d\s*\^\s*\(?2/g) || []).length > 1 && /[a-z]\s*\^\s*\(?2/i.test(l.text);
    if (/^\s*[fgh]\([a-z]\)\s*=/.test(text) && one(line) && one(line).l[1] !== one(base)?.l[1]) { prev = base = line; define(); return say({ is: 'start' }); } // another function

    // ---- differentiating, and what is done with the result ----
    const r = one(line) || (line.alts?.length === 1 && line.alts[0].every(x => x.op === '=') ? line.alts[0][0] : null), rest = line.alts?.[0]?.slice(1) || [];
    const answersIn = () => { if (line.alts?.every(alt => alt.length === 1 && isAnswer(alt[0]) && alt[0].l[1] === (q.def?.v ?? alt[0].l[1]))) q.xs = line.alts.map(alt => value(alt[0].r, {})); };
    if (r && q.def && r.l[0] === 'var' && (r.l[1] === DY || r.l[1] === DDY)) {
      const { tree, v } = q.def;
      let d; try { d = diff(tree, v); if (r.l[1] === DDY) d = diff(d, v); } catch { return say({ is: 'unsure' }); }
      const chained = rest.every(x => varsOf(x.l).size || varsOf(x.r).size || relTrue(x, {}));
      prev = line;
      if (varsOf(r.r).size) {
        if (r.l[1] === DY) q.slope = r.r;
        base = line;
        return sameExpr(d, r.r) ? say({ is: 'ok' }) : wrong('differentiate', undefined, { def: tree, want: d, got: r.r, v });
      }
      const k = value(r.r, {});
      if (!chained) return wrong('sum');
      if (near(k, 0) || !q.xs.length) { q.slope ??= d; return say({ is: 'start' }); }
      return q.xs.some(x => Math.abs(value(d, { [v]: x }) - k) < 1e-6 * (1 + Math.abs(k))) ? say({ is: 'ok' }) : wrong('sum');
    }
    if (r && q.slope && line.vars.size === 1 && line.vars.has(q.def?.v)) { // 2x - 4 = 0
      const turningPoint = { alts: [[{ l: q.slope, op: '=', r: N(0) }]], vars: varsOf(q.slope), text: 'slope' };
      const c = compare(turningPoint, line).is, side = [r.l, r.r].some(t => varsOf(t).size && sameExpr(t, q.slope));
      if (c === 'same' || side) { q.slope = null; prev = base = line; answersIn(); return say({ is: 'ok' }); }
      if (c === 'fewer') { q.slope = null; prev = base = line; answersIn(); return say({ is: 'note', kind: 'lost', v: q.def.v, lost: [] }); }
      if ([r.l, r.r].some(t => t[0] === 'num' && t[1] === 0)) { const had = polyText(poly(q.slope, q.def.v) || [], q.def.v); q.slope = null; return wrong('other', undefined, { slope: had === '0' ? null : had }); }
      if (isAnswer(r)) { answersIn(); prev = line; return say({ is: 'start' }); } // "when x = 3"
      q.slope = null; prev = base = line;
      return say({ is: 'unsure' });
    }
    if (!q.system && q.def && q.xs.length && line.alts?.every(([x]) => isAnswer(x) && x.l[1] === q.def.name)) { // so y = ...
      if (!line.alts.every(alt => alt.slice(1).every(x => relTrue(x, {})))) return wrong('sum');
      const fits = line.alts.every(([x]) => { const n = value(x.r, {}), w = written(x.r) || { v: n, give: 1e-6 * (1 + Math.abs(n)) }; return q.xs.some(at => Math.abs(value(q.def.tree, { [q.def.v]: at }) - w.v) <= w.give); });
      prev = line;
      return fits ? say({ is: 'ok' }) : wrong('sum');
    }
    if (r && one(base)?.l[1] === DY && r.l[0] === 'var' && r.l[1] !== DY && !q.def && varsOf(one(base).r).size === 1) { // dy/dx = 2x, so y = x² + c
      const v = [...varsOf(one(base).r)][0], from = one(base).r, c = antiderivative(from, r.r, v);
      prev = base = line;
      return c.is === 'different' ? wrong('integrate', undefined, { want: from, got: diff(r.r, v), v }) : say(c.is === 'constant' ? { is: 'note', kind: 'constant' } : { is: c.is === 'same' ? 'ok' : 'unsure' });
    }

    // ---- two equations or more ----
    const set = q.system && r && isAnswer(r) && q.given.map(one).find(g => g && isAnswer(g) && g.l[1] === r.l[1]);
    if (set) { // v = 5 + 2 × 3, then v = 11
      const w = written(r.r) || { v: value(r.r, {}), give: 1e-6 };
      prev = line;
      return Math.abs(value(set.r, {}) - w.v) <= w.give && rest.every(x => relTrue(x, {})) ? say({ is: 'ok' }) : wrong('sum', undefined, { set: q.given.find(g => one(g) === set)?.text.split('=').at(-1) });
    }
    if (q.system && line.alts) {
      const sols = solveAll(q.given);
      const yes = sols.length ? agrees(line, sols) : null;
      if (yes) { q.setup = false; prev = line; answersIn(); return say({ is: 'ok' }); }
      if (q.setup && isGiven(q, line, null) && !(yes === false && q.given.length >= union(q.first.vars, line.vars).size)) { q.given.push(line); prev = line; return say({ is: 'start' }); }
      if (yes === null) { prev = line; return say({ is: 'unsure' }); }
      if (wrongAt && prev.alts && compare(prev, line).is === 'same') { prev = line; return out.push({ is: 'carried' }); }
      return wrong('system', undefined, { sols, given: q.given, prev });
    }

    const c = compare(base, line);
    if (c.is === 'unrelated') { start(); return out.push({ is: 'start' }); }
    if (c.is === 'unsure') { prev = line; return say({ is: 'unsure' }); }
    if (c.is === 'constant') { prev = base = line; return say({ is: 'note', kind: 'constant' }); }
    const rounded = c.is !== 'same' && c.is !== 'answers' && roundedFrom(base, line, q.lengths);
    const positive = q.lengths && c.is === 'fewer' && c.lost.every(x => x < 0);
    if (c.is === 'same' || c.is === 'answers' || rounded || positive) {
      const real = earned(prev, line);
      prev = line; loose = rounded;
      if (c.is === 'same' || positive) base = line;
      if (line.alts && !line.expr) { answersIn(); if (!q.def) define(); }
      return say({ is: real ? 'ok' : 'start' });
    }
    const viaPrev = prev !== base ? compare(prev, line).is : '';
    // Working on from a rounded number: right, as long as it follows from that
    if (loose && !wrongAt && (viaPrev === 'same' || roundedFrom(prev, line, q.lengths))) { prev = line; return say({ is: 'ok' }); }
    if (wrongAt && (viaPrev === 'same' || roundedFrom(prev, line))) {
      prev = line;
      return out.push({ is: 'carried' });
    }
    if (c.is === 'fewer') {
      prev = line; answersIn();
      return say({ is: 'note', kind: 'lost', v: c.v, lost: c.lost });
    }
    if (c.is === 'more') {
      prev = line;
      return say({ is: 'note', kind: 'extra', ...(asking === i && { why: because('extra', base, line) }) });
    }
    if (c.kind) { // an integral
      const f = base.expr, v = f && f[0] === 'int' ? f[2] : null;
      return wrong(c.kind, undefined, v && line.expr ? { want: f[1], got: diff(line.expr, v), v } : {});
    }
    const fix = briefly(`${base.text}|${line.text}|${text}`, () => findFix(base, line, tail ? text.slice(1) : text));
    if (line.alts && base.alts && !wrongAt) {
      if (isGiven(q, line, fix, base)) { q.given.push(line); q.system = true; prev = line; answersIn(); return say({ is: 'start' }); }
      // A = πr² then A = π × 5²: numbers have gone in, and only the student knows which
      if (one(line) && line.vars.size && line.vars.size < base.vars.size && [...line.vars].every(v => base.vars.has(v))) { prev = base = line; q.setup = false; q.lengths ||= lengthy(line); return say({ is: 'start' }); }
    }
    // x = 0.777, then 9x = 7: the first line was cut short, so there is no telling
    const cut = one(base), short = cut && isAnswer(cut) && cut.r[2] > 1 && cut.r[0] === 'num' && line.vars.size === 1 && one(line);
    if (short && switches(short, cut.l[1], {}).some(x => Math.abs(x - cut.r[1]) <= 10 ** -cut.r[2])) { prev = line; return say({ is: 'unsure' }); }
    q.setup = false;
    wrong(kindOf(base, fix, line), fix && (tail ? '=' : '') + fix.text, {}, fix);
  });
  return out;
}

// What to show once a question is finished: only the first slip, or a tick on the last line
function review(lines) {
  const marks = mark(lines), out = marks.map(m => ({ is: m.is === 'unread' ? 'unread' : m.is === 'blank' ? 'blank' : 'start' }));
  for (let a = 0; a < lines.length; a++) {
    if (marks[a].is === 'blank') continue;
    let b = a;
    while (b + 1 < lines.length && marks[b + 1].is !== 'blank') b++;
    const slip = marks.findIndex((m, i) => i >= a && i <= b && m.is === 'wrong');
    let z = b;
    while (z > a && marks[z].is === 'unread') z--;
    const last = marks[z];
    if (slip >= 0) out[slip] = { is: 'wrong', kind: marks[slip].kind };
    else if (last.is === 'note' && last.kind === 'lost') {
      // "x = 2" and "x = 3" may sit on separate lines
      const others = lines.slice(a, z).map(tryParse).filter(p => p?.alts?.every(r => r[0].l[0] === 'var' && !varsOf(r[0].r).size));
      out[z] = last.lost.every(x => others.some(p => holds(p, { [last.v]: x }))) ? { is: 'ok' } : { is: 'note', kind: 'lost' };
    } else if (z === a && last.fact) out[z] = { is: 'ok' };
    else if (z > a && ['ok', 'note', 'unsure'].includes(last.is)) out[z] = { is: last.is, kind: last.kind };
    a = b;
  }
  return out;
}

// Some people leave an empty line between steps. If working carries on across a gap anywhere, single gaps are not new questions
function bridge(lines) {
  const gap = i => i > 1 && lines[i] && !lines[i - 1] && lines[i - 2];
  return lines.some((l, i) => gap(i) && follows(lines[i - 2], l)) ? lines.map((l, i) => i).filter(i => lines[i] || !(lines[i - 1] && lines[i + 1])) : lines.map((l, i) => i);
}
// Runs mark or review with those gaps closed up
function across(check, lines) {
  const keep = bridge(lines), got = check(keep.map(i => lines[i])), out = lines.map(() => ({ is: 'blank' }));
  keep.forEach((i, n) => { out[i] = got[n]; });
  return out;
}

// Does the second line say the same as the first?
function follows(a, b) {
  const p = tryParse(a), q = tryParse(b);
  return !!p && !!q && p.vars.size > 0 && compare(p, q).is === 'same';
}

if (typeof module !== 'undefined') module.exports = { mark, review, follows, across, explain };
