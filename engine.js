// Checks maths working one line at a time. No AI: every verdict comes from comparing values.
// A plain script, not a module, so index.html works by double-clicking it.
// Solution sets are compared by testing both lines at (and between) every point where either could change.

const FUNCS = {
  sqrt: Math.sqrt,
  sin: d => Math.sin(d * Math.PI / 180), // GCSE works in degrees
  cos: d => Math.cos(d * Math.PI / 180),
  tan: d => Math.tan(d * Math.PI / 180),
};
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const FLIP = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' };
const REL = /[=<>≤≥]/;

// ---------- reading a line ----------

const tidy = s => s
  .replace(/[−–—]/g, '-').replace(/[×·∙]/g, '*').replace(/÷/g, '/')
  .replace(/<=/g, '≤').replace(/>=/g, '≥').replace(/\+-/g, '±')
  .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => '^(' + [...m].map(c => SUP.indexOf(c)).join('') + ')');

function tokenise(s) {
  if (/[a-z]{4,}/i.test(s.replace(/sqrt|sin|cos|tan|pi/g, ' '))) throw Error('unreadable'); // words, not algebra
  const out = [], re = /\s*(?:(\d+\.?\d*|\.\d+)|(sqrt|sin|cos|tan|pi)|([a-zA-Zθ])|([-+*/^()√π#]))/y;
  s = s.trimEnd();
  while (re.lastIndex < s.length) {
    const m = re.exec(s);
    if (!m) throw Error('unreadable');
    if (m[1]) out.push({ t: 'num', v: +m[1] });
    else if (m[2] === 'pi' || m[4] === 'π') out.push({ t: 'num', v: Math.PI });
    else if (m[2] || m[4] === '√') out.push({ t: 'fn', v: m[2] || 'sqrt' });
    else if (m[3] || m[4] === '#') out.push({ t: 'var', v: m[3] || '#' });
    else out.push({ t: m[4] });
  }
  return out;
}

// Trees are plain arrays: ['num', 3], ['var', 'x'], ['+', a, b], ['fn', name, a]
function parseExpr(s) {
  const k = tokenise(s);
  let i = 0;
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
      else if (is('num', 'var', 'fn', '(')) a = ['*', a, power()];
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
    if (c.t === 'num' || c.t === 'var') return [c.t, c.v];
    if (c.t === '(') { const a = sum(); need(')'); return a; }
    if (c.t === 'fn') return ['fn', c.v, power()];
    throw Error('unfinished');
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

// A line is {alts: [[{l, op, r}, ...], ...]} meaning "or" of "and", or {expr}.
function parse(raw) {
  let s = tidy(raw).trim().replace(/^(∴|so|=>|⇒)\s*/, '');
  if (s.includes('±')) s = s.replace(/±/g, '+') + ' or ' + s.replace(/±/g, '-');
  const parts = s.split(/\s*(?:\bor\b|,)\s*/);
  if (parts.length === 1 && !REL.test(s)) {
    const expr = parseExpr(s);
    return { expr, vars: varsOf(expr), text: s };
  }
  let head = '';
  const texts = parts.map(p => {
    if (REL.test(p)) { head = p.match(/^[^=<>≤≥]*[=<>≤≥]/)[0]; return p; }
    if (!head) throw Error('unfinished');
    return head + p; // "x = 2 or 3"
  });
  // "x = 2 and x = 3" lists two answers, but "x > 1 and x < 3" is one range
  const joined = texts.flatMap(p => /[<>≤≥]/.test(p) ? [p.split(/\s+and\s+/)] : p.split(/\s+and\s+/).map(q => [q]));
  const alts = joined.map(ps => ps.flatMap(p => {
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
  if (n[0] === 'fn') return null;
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
const hasTrigVar = n => Array.isArray(n) && ((n[0] === 'fn' && n[1] !== 'sqrt' && varsOf(n).size > 0) || n.some(hasTrigVar));
const trees = line => line.expr ? [line.expr] : line.alts.flat().flatMap(r => [r.l, r.r]);

// Which letter to treat as the unknown: the subject of the new line if it has one
function unknown(a, b) {
  const r = b.alts[0][0];
  if (r.l[0] === 'var' && a.vars.has(r.l[1])) return r.l[1];
  return [...b.vars].find(v => a.vars.has(v)) ?? [...a.vars, ...b.vars][0];
}

// 'same' | 'fewer' (answers lost) | 'more' (answers gained) | 'different' | 'unsure'
function compare(a, b) {
  if (!!a.expr !== !!b.expr) return { is: 'unrelated' };
  if ([...trees(a), ...trees(b)].some(hasTrigVar)) return { is: 'unsure' };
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
function roundedFrom(a, b) {
  if (!b.alts || !a.alts || a.vars.size !== 1 || !isEq(a) || !isEq(b)) return false;
  const v = [...a.vars][0];
  const roots = uniq(a.alts.flat().flatMap(r => switches(r, v, {}))).filter(x => holds(a, { [v]: x }));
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

// ---------- marking a page ----------

// Returns one mark per line: {is: blank|start|ok|note|wrong|carried|unsure|unread, kind, fix}
function mark(lines) {
  const out = [];
  let prev = null, base = null, wrongAt = 0;
  lines.forEach((raw, i) => {
    const text = raw.replace(/[−–—]/g, '-').trim();
    if (!text) { prev = base = null; wrongAt = 0; return out.push({ is: 'blank' }); }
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
    const start = () => { prev = base = line; wrongAt = 0; };

    // Something like 3/4 + 1/6 = 11/12 is right or wrong by itself
    if (line.alts && !line.vars.size && !holds(line, {})) {
      const f = briefly(text, () => repair(text, p => p.alts && !p.vars.size && holds(p, {}), lineHoles(line)));
      return out.push({ is: 'wrong', kind: 'sum', fix: /[-+*×÷/]/.test(text) ? f?.text : undefined });
    }
    const first = !prev;
    if (first) {
      start();
      return out.push({ is: 'start' });
    }
    const c = compare(base, line);
    if (c.is === 'unrelated') { start(); return out.push({ is: 'start' }); }
    if (c.is === 'unsure') { prev = line; return out.push({ is: 'unsure' }); }
    if (c.is === 'same' || roundedFrom(base, line)) {
      prev = line;
      if (c.is === 'same') base = line;
      wrongAt = 0;
      return out.push({ is: 'ok' });
    }
    const viaPrev = prev !== base ? compare(prev, line).is : '';
    if (wrongAt && (viaPrev === 'same' || roundedFrom(prev, line))) {
      prev = line;
      return out.push({ is: 'carried' });
    }
    if (c.is === 'fewer') {
      prev = line; wrongAt = 0;
      return out.push({ is: 'note', kind: 'lost', v: c.v, lost: c.lost });
    }
    if (c.is === 'more') {
      prev = line; wrongAt = 0;
      return out.push({ is: 'note', kind: 'extra' });
    }
    const fix = briefly(`${base.text}|${line.text}|${text}`, () => findFix(base, line, tail ? text.slice(1) : text));
    out.push({ is: 'wrong', kind: kindOf(base, fix, line), fix: fix && (tail ? '=' : '') + fix.text });
    prev = line; wrongAt = i + 1;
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
    } else if (z > a && ['ok', 'note', 'unsure'].includes(last.is)) out[z] = { is: last.is, kind: last.kind };
    a = b;
  }
  return out;
}

// Does the second line say the same as the first?
function follows(a, b) {
  const p = tryParse(a), q = tryParse(b);
  return !!p && !!q && p.vars.size > 0 && compare(p, q).is === 'same';
}

if (typeof module !== 'undefined') module.exports = { mark, review, follows };
