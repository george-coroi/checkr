// Checks maths working one line at a time. No AI: every verdict comes from comparing values.
// A plain script, not a module, so index.html works by double-clicking it.
// Solution sets are compared by testing both lines at (and between) every point where either could change.

// What the rest of the question says about how to read a line: is e the number, are angles in radians, what is f?
const plain = () => ({ euler: false, turn: Math.PI / 180, defs: {} });
let about = plain();
const FUNCS = {
  sqrt: Math.sqrt, cbrt: Math.cbrt, ln: Math.log, log: Math.log10, abs: Math.abs,
  sin: a => Math.sin(a * about.turn), cos: a => Math.cos(a * about.turn), tan: a => Math.tan(a * about.turn), // degrees, unless there is π
  asin: x => Math.asin(x) / about.turn, acos: x => Math.acos(x) / about.turn, atan: x => Math.atan(x) / about.turn,
};
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹⁻';
const DY = 'ⅅ', DDY = 'ⅆ'; // stand for dy/dx and d²y/dx², once read
const FLIP = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' };
const REL = /[=<>≤≥]/;

// ---------- reading a line ----------

// What each unit is worth, so 45 mins = 0.75 hours can be checked
const UNITS = { mm: 1e-3, cm: 1e-2, km: 1e3, mg: 1e-3, kg: 1e3, ml: 1e-6, cl: 1e-5, litres: 1e-3, litre: 1e-3, hours: 3600, hour: 3600, hrs: 3600, hr: 3600, minutes: 60, minute: 60, mins: 60, min: 60, seconds: 1, second: 1, secs: 1, sec: 1, days: 86400, day: 86400, metres: 1, metre: 1, grams: 1, gram: 1, mph: 1, kph: 1, m: 1, g: 1, s: 1, l: 1, h: 3600, N: 1, J: 1, W: 1, V: 1, A: 1 };
const NAMED = Object.keys(UNITS).sort((a, b) => b.length - a.length), LONG = NAMED.filter(u => u.length > 1).join('|');
// A number, then a unit: 12 cm², 60 km/h, 3 m/s. One letter alone could be algebra, so it needs a gap before it
const UNIT = new RegExp(`(?<=[\\d)π²³]|\\d\\^\\(?\\d\\)?)(?:\\s*(${LONG})|\\s+([mgslhNJWVA])|\\s*(m)(?=\\/s(?![a-z])))(?![a-z])(?:\\^\\(?([23])\\)?|([²³]))?(?:\\s*\\/\\s*(${NAMED.join('|')})(?![a-z])(?:\\^\\(?([23])\\)?|([²³]))?)?(?=\\s*(?:$|[=<>≤≥≈,)+×*÷-]|or\\b))`, 'g');
const upTo = (a, b) => +a || (b ? '²³'.indexOf(b) + 2 : 1);
function unitless(s) {
  const sides = s.split(/[=≈]/), has = sides.map(t => t.search(UNIT) >= 0), both = has.filter(Boolean).length > 1 && has.every((h, i) => h || (!i && /^\s*(?:[a-zA-Zθρλ]|[a-z]{3,}[a-z ]*)[₀-₉]?\s*$/.test(sides[0]))); // m = 500 g = 0.5 kg
  return s.replace(UNIT, (_, a, b, c, p, q, d, e, f) => both ? `*${+(UNITS[a || b || c] ** upTo(p, q) / (d ? UNITS[d] ** upTo(e, f) : 1)).toPrecision(12)}` : '');
}
// Every unit turned into the same kind, to compare m = 500 g with m = 0.5 kg. null when there is none
const inUnits = s => s.search(UNIT) < 0 ? null : s.replace(UNIT, (_, a, b, c, p, q, d, e, f) => `*${+(UNITS[a || b || c] ** upTo(p, q) / (d ? UNITS[d] ** upTo(e, f) : 1)).toPrecision(12)}`);
// image = 3 cm = 30 mm, 72 km/h = 72000/3600: the units explain why the numbers differ, if every part with a unit comes to the same
function unitChain(s) {
  const sides = s.split(/[=≈]/).slice(s.split(/[=≈]/).length > 2 ? 1 : 0), with_ = sides.map(t => inUnits(t)).filter(Boolean).map(t => tryParse(t)?.expr).map(t => t && value(t, {}));
  return with_.length > 1 && with_.every(x => x !== undefined && Math.abs(x - with_[0]) <= 0.006 * Math.abs(with_[0]));
}
// 0.777... goes on for ever, so it is 7/9
function forever(whole, dp) {
  for (let n = 1; n <= dp.length / 2; n++) for (let from = 0; from + 2 * n <= dp.length; from++) {
    const run = dp.slice(from, from + n), rest = dp.slice(from);
    if (rest === run.repeat(Math.ceil(rest.length / n)).slice(0, rest.length)) return `((${+(whole + dp.slice(0, from) + run) - +(whole + dp.slice(0, from))})/(${'9'.repeat(n)}${'0'.repeat(from)}))`;
  }
  return (+`${whole}.${dp}`).toFixed(dp.length - 1);
}
// Area = 12, mean = 24/4, AB = 5: a word before the = is a name for one number, kept as a single private character
const words = new Map();
const NAME = /^\s*(?!a?sin|a?cos|a?tan|log|ln|sqrt|cbrt|or\b|and\b)([A-Z]{2,3}|ans|sum|vol|avg|tax|[A-Za-z][a-z]{3,}(?:\s+[a-z]+){0,3})\s*(?=(?:\^\(?2\)?|²)?\s*[=≈])/;
const asName = (_, w) => { let h = 0; for (const c of w) h = (h * 31 + c.charCodeAt(0)) % 6000; const c = String.fromCharCode(0xE000 + h); words.set(c, w); return c; };
// Things people write round their maths, taken off or put into plain signs before it is read
const PARTS = { '½': '1/2', '¼': '1/4', '¾': '3/4', '⅓': '1/3', '⅔': '2/3', '⅕': '1/5', '⅛': '1/8' };
const plainer = s => s
  .replace(/\s*[✓✔☑]+\s*$/, '').replace(/(?<=[\w)²³⁴⁵⁶⁷⁸⁹])\s*\+\s*(?:\.{2,}|…)\s*$/, '')
  .replace(/^\s*(?:(?:final\s+)?answers?|ans|check(?:ing)?|hence|therefore|thus|then|critical values|add(?:ing)?|subtract(?:ing)?)\b\s*[:,]?\s*(?=[-−\d(a-zA-Z√])(?!\s*=)/i, '') // Answer: x = 5
  .replace(/^\s*(?:when|if|let|at|for|put|sub(?:stitut(?:e|ing))?(?:\s+in)?)\s+(?=[a-zθ]\s*=)/i, '')   // when x = 4
  .replace(/^\s*(?:\(\d\)|[①-⑨])\s*(?:[×x*+−-]\s*(?:\d+|\(\d\)|[①-⑨]))?\s*:\s*/, '')   // (1) × 3: 15x + 6y = 33
  .replace(/(?<==.*)\s+\(\d\)\s*[-+−]\s*\(\d\)\s*$/, '')                                // 2x = 6   (1) + (2)
  .replace(/(?<==.*)\s*\[[^\][=]*\]\s*$/, '')                                             // 3x = 15 [÷3]
  .replace(/(?<=[=<>≤≥].*[\w)²³])\s{2,}[-+−×÷*/]\s*[\w.]+\s*$/, '')                        // 3x = 15    ÷3
  .replace(/(?<=[\d)°%²³a-z])\s*\(\s*(?:to\s+)?(?:\d+\s*(?:d\.?\s?p\.?|s\.?\s?f\.?|marks?)|nearest\s+[\w ]+)\s*\)\s*$/i, '') // (3 s.f.)
  .replace(/(?<=\d)\s+to\s+\d+\s*(?:d\.?\s?p\.?|s\.?\s?f\.?)\s*$/i, '')
  .replace(/(?<=[\d)°²³%]|\b[a-z])\s*[,;]?\s*\((?=[^()]*[a-z]{4,}|[^()]*\b[a-z]{2,}\s+[a-z]{2,})(?![^()]*(?:sin|cos|tan|sqrt|log))[^()=]*\)\s*$/i, '') // (angles in a triangle)
  .replace(/(?<=\d°?)\s*,\s*(?!and\b|or\b)[a-z]{3,}(?:\s+[a-z]+)+\s*$/i, '')
  .replace(/(?<=\d)\s*(?:Ω|ohms?|°C)\s*$/i, '')
  .replace(/^(.*=.*\S)\s{3,}((?:[a-z]|\d).*=.*)$/i, '$1 or $2')                          // x − 3 = 0     x + 2 = 0
  .replace(/([×*]\s*100\s*[=≈]\s*[-−]?\d+(?:\.\d+)?)\s*%\s*$/, '$1')                     // 8/40 × 100 = 20%
  .replace(/(\d)\s*([½¼¾⅓⅔⅕⅛])/g, (_, w, f) => `(${w}+${PARTS[f]})`).replace(/[½¼¾⅓⅔⅕⅛]/g, f => `(${PARTS[f]})`)
  .replace(/^\s*(?:Q\s?\d+[a-z]?[).:]\s*|\(?(?:[a-h]|i{1,3}|iv|v)\)\s+|(?:[a-h]|i{1,3}|iv|v|\d{1,2})\)\s*)(?=\S)/, '') // a) or (b) or Q3.
  .replace(/^.*(?:→|⇒|∴)\s*(?=\S)/, '')                                      // 2x = 10 → x = 5: the last part is the step
  .replace(/(?<=[=<>≤≥].*[^\s+\-−–×÷*/^(=<>≤≥±,])\s+(?:\(\s*(?:[-+−×÷*/]\s*[\w.√]+|\d|[ivx]+|[A-C])\s*\)|[①-⑨])\s*$/, '')   // a note at the side: (÷2), or a label: (1). But not the end of 5 + (−3)
  .replace(/(?<![\d.])\d{1,3}(?:,\d{3})+(?![\d])/g, m => m.replace(/,/g, ''))
  .replace(/(\d+)\.(\d{2,})\s*(?:\.{2,}|…)/g, (_, a, b) => forever(a, b))
  .replace(/³√|∛/g, 'cbrt').replace(/≡/g, '=')
  .replace(/(?:(?<=\b(?:or|and)\s+)|(?<![\d.\w)^]\s*|[\w)]\s*\^\s*))(\d+)(?:\s+(\d+)\s*\/\s*(\d+)(?![\d.])|\s*\(\((\d+)\)\/\((\d+)\)\)|\s+\((\d+)\/(\d+)\))/g, (m, w, a, b, c, d, e, f) => { // 2⅓ is 2 + ⅓
    const [n, t] = [a ?? c ?? e, b ?? d ?? f];
    return +n < +t ? `(${w}+${n}/${t})` : m;
  });
// x₀, u_(n+1), v_2: a letter with a small sign under it is one name. (log_(2) and the limits on ∫ are not)
const SUBS = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', '+': '₊', '-': '₋', a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ', o: 'ₒ', p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ' };
const under = s => s.replace(/(?<!lo)([a-zA-Zθαβλμ])_(?:\(([\w+−\s∞-]+)\)|(\d+|[\w∞]))/g, (m, a, b, c) => (b &&= b.replace(/\s/g, '').replace(/−/g, '-'),  [...(b || c)].every(x => SUBS[x]) ? a + [...(b || c)].map(x => SUBS[x]).join('') : asName('', `${a}_(${b || c})`)));
const LOW = new RegExp(`[a-zA-Zθαβλμ][${Object.values(SUBS).join('')}]+`, 'g');
const tidy = s => unitless(plainer(under(s).replace(LOW, m => asName('', m))).replace(NAME, asName))
  .replace(/÷/.test(s) ? /(?<![\w.)])(\d+|[a-z])\s*\/\s*(\d+|[a-z])(?![\w.(])/g : /(?!)/g, '($1/$2)') // 2/3 ÷ 4/5 is one fraction divided by another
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
  if (/[a-z]{4,}/i.test(s.replace(/sqrt|cbrt|a?sin|a?cos|a?tan|log|ln|pi/g, ' '))) throw Error('unreadable'); // words, not algebra
  const out = [], re = /\s*(?:(\d+\.?\d*|\.\d+)|(sqrt|cbrt|a?sin|a?cos|a?tan|log|ln|pi)|d\/d([a-z])(?=\s*[([])|([a-zA-Zθαβλμⅅⅆ\uE000-\uF8FF])|([-+*/^()√π#|[\]_∫']))/y;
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
    if (c.t === 'var') {
      if (about.defs[c.v] && is("'", '(')) return call(about.defs[c.v]);
      const n = k[i + 1]?.t === '-' ? 1 : 0; // f(3) with no rule for f is only the name of a number
      if (/^[fgh]$/.test(c.v) && is('(') && /^(num|var)$/.test(k[i + 1 + n]?.t) && k[i + 2 + n]?.t === ')') { const w = asName('', `${c.v}(${n ? '−' : ''}${k[i + 1 + n].v})`); i += 3 + n; return ['var', w]; }
      return ['var', c.v];
    }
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
    if (name === 'sqrt' || name === 'cbrt') return ['fn', name, power()];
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
const has_ = (n, f) => Array.isArray(n) && (f(n) || n.some(c => has_(c, f)));
const hasInt = n => Array.isArray(n) && (n[0] === 'int' || n.some(hasInt));

// A line is {alts: [[{l, op, r}, ...], ...]} meaning "or" of "and", or {expr}.
function parse(raw) {
  let s = tidy(raw).trim().replace(/^(∴|so|=>|⇒)\s*/, '');
  if (s.includes('±')) s = s.replace(/±/g, '+') + ' or ' + s.replace(/±/g, '-');
  // "or" splits answers; a comma or "and" does too, unless the parts belong together: x = 3, y = 1 or x > 1 and x < 3
  let head = '';
  const letters = p => (p.replace(/sqrt|a?sin|a?cos|a?tan|log|ln|pi/g, '').match(/[a-zA-Zθαβλμ]/g) || []);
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
    return { expr, vars: varsOf(expr), text: s, said: raw };
  }
  if (!groups.flat().every(p => REL.test(p))) throw Error('unfinished');
  const alts = groups.map(ps => ps.flatMap(p => {
    const sides = p.split(REL), ops = p.match(/[=<>≤≥]/g);
    const trees = sides.map(parseExpr);
    return ops.map((op, i) => ({ l: trees[i], op, r: trees[i + 1] }));
  }));
  const vars = new Set();
  for (const r of alts.flat()) { varsOf(r.l, vars); varsOf(r.r, vars); }
  return { alts, vars, text: texts.join(' or '), said: raw };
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

const near = (a, b) => Math.abs(a - b) <= 1e-7 * (1 + Math.abs(a) + Math.abs(b)) && (a === b || !(Number.isInteger(a) && Number.isInteger(b) && Math.abs(a) < 1e9)); // 20000002 is not 2 × 10⁷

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
    const size = Math.max(Math.abs(p), Math.abs(q)); // 3.4 × 10⁻⁸ is not 3.4 × 10⁻¹⁸, small as both are
    if (!near(p, q) || (!vars.size && size < 1e-4 && size > 1e-15 && Math.abs(p - q) > 1e-6 * size)) return false;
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
  return n[0] === 'num' ? { v: n[1], give: n[2] ? 0.5000001 * 10 ** -n[2] : 1e-9 * (1 + Math.abs(n[1])) } : null;
}
// Is w a fair way to write x? Exactly, to as many decimal places as it has, or rounded to 2 significant figures or more: 311 for 311.018.
// An answer that comes out short, like 31.25, has no need of rounding to a whole number, so 31 is still a slip
// 2.645 for 2.6457…: three places or more, copied from the calculator without rounding
const cutShort = (x, v, give) => give < 0.001 && give > 1e-8 && Math.abs(x) >= Math.abs(v) && x * v > 0 && Math.abs(x - v) < 2 * give && !near(x * 1e5, Math.round(x * 1e5));
const fair = (x, w) => Math.abs(x - w.v) <= w.give || cutShort(x, w.v, w.give) || (Number.isInteger(w.v) && Math.abs(w.v) >= 10 && Math.abs(x * 1000 - Math.round(x * 1000)) > 1e-4 && [2, 3, 4, 5, 6].some(k => near(w.v, +x.toPrecision(k))))
  || (Number.isInteger(w.v) && Math.abs(w.v) >= 100 && [3, 4, 5].some(k => near(w.v, +x.toPrecision(k)))); // 863 for 863.28: three figures, as in physics
// c² = 169 + 144 − 16.33: how far off a sum may be because of the decimals in it
const slack = (n, whole) => !Array.isArray(n) ? 0 : n[0] === 'num' ? (n[2] ? 0.5000001 * 10 ** -n[2] : whole && n[1] >= 100 ? 0.5 : 0) : n[0] === '+' || n[0] === '-' ? slack(n[1], whole) + slack(n[2], whole)
  : n[0] === '*' ? Math.abs(value(n[1], {})) * slack(n[2], whole) + Math.abs(value(n[2], {})) * slack(n[1], whole)
  : n[0] === '/' ? slack(n[1], whole) / Math.abs(value(n[2], {})) + Math.abs(value(n[1], {})) * slack(n[2], whole) / value(n[2], {}) ** 2
  : n[0] === 'fn' && slack(n[2]) ? (s => { const x = value(n[2], {}), f = FUNCS[n[1]], d = Math.abs(f(x + s) - f(x - s)) / 2; return isFinite(d) ? d : 0; })(slack(n[2])) : 0;
// 353.25 may be written as 81 + 272, but 0.2 × 38 is not 0.2 × 40 rounded
const fairSum = (x, n) => { const w = written(n), s = w ? 0 : slack(n, !Number.isInteger(x)); return w ? fair(x, w) : s > 0 && s < 0.004 * Math.abs(x) && Math.abs(x - value(n, {})) <= s; };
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
    const e = one(a), cut = e && e.r[0] === 'num' && e.r[2] ? trigRoots({ ...a, alts: [[{ ...e, r: N(e.r[1] - 0.5 * 10 ** -e.r[2]) }]] }, v) : [], loose_ = cut.length ? 1.5 * Math.min(...cut.map(x => Math.abs(x - A[0]))) : 0; // sin B = 0.826 was rounded, so B may be a little off
    const good = b.alts.flat().every(({ r }) => { const w = written(r) || { v: value(r, {}), give: 1e-6 }; return among(w.v % edge, A, w.give + 1e-6 + (loose_ < 0.5 ? loose_ : 0)); });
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
  if (a.vars.size && b.vars.size && [a, b].every(x => one(x) && sameExpr(one(x).l, one(x).r))) return { is: 'same', v: unknown(a, b) }; // sin²θ + cos²θ = 1: true whatever θ is
  if (!a.expr && [...trees(a), ...trees(b)].some(hasTrigVar)) {
    const v = turning(a, b);
    if (!v) return compareTrig(a, b);
    if (v === true) return { is: 'unsure' };
  }
  if (a.expr) {
    const s = sameExpr(a.expr, b.expr);
    return { is: s === null ? 'unsure' : s ? 'same' : 'different' };
  }
  const v = unknown(a, b), all = union(a.vars, b.vars), p1 = one(a), q1 = one(b);
  if (p1 && q1 && isAnswer(p1) && isAnswer(q1) && p1.l[1] === q1.l[1]) { const x = value(p1.r, {}), y = value(q1.r, {}), same = Math.abs(x - y) <= 1e-7 * Math.max(Math.abs(x), Math.abs(y)); return { is: same ? 'same' : 'different', v, lost: same ? [] : [x], gained: same ? [] : [y] }; }
  if (p1 && q1 && v && all.size === a.vars.size) { const f = ['-', p1.l, p1.r], g = ['-', q1.l, q1.r]; if (sameExpr(f, g) || sameExpr(f, ['*', ['num', -1], g])) return { is: 'same', v }; }
  if (!v) return { is: holds(a, {}) === holds(b, {}) ? 'same' : 'different' };
  const many = all.size > 1;
  const steep = n => Array.isArray(n) && ((n[0] === '^' && varsOf(n[2]).size > 0) || n.some(steep)), far = [...trees(a), ...trees(b)].some(steep) ? 60 : Infinity;
  const lost = [], gained = [];
  let kept = 0;
  for (let t = 0; t < (many ? 8 : 1); t++) {
    const env = sampleEnv(all, t);
    const cuts = uniq([a, b].flatMap(n => n.alts.flat()).flatMap(r => switches(r, v, env))).filter(x => Math.abs(x) <= far);
    const pts = [...cuts, ...cuts.slice(1).map((c, i) => (c + cuts[i]) / 2)];
    pts.push(...(cuts.length ? [cuts[0] - 1.234, cuts.at(-1) + 1.234] : [0.777]));
    for (const x of pts) {
      const e = { ...env, [v]: x }, p = holds(a, e), q = holds(b, e);
      if (p && q) kept++;
      else if (p) lost.push(x);
      else if (q) gained.push(x);
    }
  }
  const rooted = l => trees(l).some(t => has_(t, n => n[0] === 'fn' && n[1] === 'sqrt' && varsOf(n).size));
  if (many && kept && !lost.length && rooted(a) && !rooted(b)) return { is: 'same', v }; // squared, which is how to get rid of a root
  // In a formula, r = √(A/π) is fine: lengths are not negative
  if (many && kept && !gained.length && lost.every(x => x < 0)) return { is: 'same', v };
  if (!kept && !lost.length && !gained.length) { // neither has an answer
    if (many) return { is: 'unsure', v };
    const [f, g] = [p1, q1].map(e => e && e.op === '=' && ['-', e.l, e.r]);
    if (!f || !g || inStep(f, g)) return { is: 'same', v };
    const [m, n] = [f, g].map(t => poly(t, v));
    return { is: m && n && m.length === n.length ? 'different' : 'unsure', v };
  }
  const is = !lost.length && !gained.length ? 'same'
    : many || !isEq(a) || !isEq(b) || !kept ? 'different'
    : !gained.length ? 'fewer' : !lost.length ? 'more' : 'different';
  return { is, lost, gained, v };
}

// 2x² + 8 and x² + 4: one is the other times a number
function inStep(f, g) {
  const v = [...varsOf(f)], k = SAMPLES.slice(0, 5).map((_, t) => { const env = sampleEnv(new Set(v), t); return value(f, env) / value(g, env); });
  return k.every(x => isFinite(x) && near(x, k[0]));
}
// x = 3.33 after 3x = 10: right, just rounded
function roundedFrom(a, b, lengths) {
  if (a.expr && b.expr) { const w = !a.vars.size && b.expr[2] && written(b.expr) || (!a.vars.size && b.expr[0] === '*' && written(b.expr)); const x = value(a.expr, {}), short = a.expr[0] !== 'num' && near(x * 100, Math.round(x * 100)) && /^-?0*\.?0*[1-9]0*$/.test(b.text.replace(/\s/g, ''));
    return w ? !(short && !near(x, w.v)) && fair(x, w) : !a.vars.size && !b.vars.size && fairSum(x, b.expr); }
  const p = one(a), n = one(b); // sin(x) = 8sin(75)/12, then sin(x) = 0.644
  if (p && n && !varsOf(p.r).size && !varsOf(n.r).size && varsOf(n.l).size && (written(n.r) || slack(n.r, true)) && sameExpr(p.l, n.l)) return fairSum(value(p.r, {}), n.r);
  const only = e => e.alts?.length === 1 && e.alts[0].length === 1 && !/^[=≠]/.test(e.alts[0][0].op) ? e.alts[0][0] : null, P = only(a), Q = only(b);
  if (P && Q && a.vars.size === 1 && b.vars.size === 1 && Q.r[2] && written(Q.r)) { // 3 × 2ⁿ > 1000, then 2ⁿ > 333.3
    const [v] = a.vars, at = b.vars.has(v) ? uniq(switches(P, v, {})).filter(x => Math.abs(x) < 500) : [], [x] = at, by = Math.max(1e-3, Math.abs(x) * 0.05);
    return at.length === 1 && Math.abs(value(Q.l, { [v]: x }) - value(Q.r, {})) <= written(Q.r).give && [x - by, x + by].every(t => holds(a, { [v]: t }) === holds(b, { [v]: t }));
  }
  if (!b.alts || !a.alts || a.vars.size !== 1 || !isEq(a) || !isEq(b)) return false;
  const v = [...a.vars][0];
  const roots = uniq(a.alts.flat().flatMap(r => switches(r, v, {}))).filter(x => holds(a, { [v]: x }) && (!lengths || x > 0));
  if (b.alts.length === 1 && n && isAnswer(n) && !written(n.r) && roots.filter(x => x > 0).some(x => fairSum(x, n.r))) return true; // a = √(510.16)
  return b.alts.length === roots.length && b.text.split(' or ').every(p => {
    const m = p.match(/^\s*(\w)\s*=\s*(-?\s*\d*\.(\d+))\s*$/);
    return m && m[1] === v && roots.some(x => { const w = +m[2].replace(/\s/g, ''), give = 0.5000001 * 10 ** -m[3].length; return Math.abs(x - w) <= give || cutShort(x, w, give); });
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

const pretty = (k, dp = 0) => near(k * 10 ** dp, Math.round(k * 10 ** dp)) ? String(+k.toFixed(dp)) : null;
function asFraction(k) {
  for (let d = 2; d <= 20; d++) if (near(k * d, Math.round(k * d))) return `${Math.round(k * d)}/${d}`;
  return null;
}
const tryParse = s => { try { return parse(s); } catch { return null; } };
// The parts of a text between commas, leaving commas inside brackets alone
function between(s) {
  const out = [''];
  let deep = 0;
  for (const c of s) { deep += (c === '(') - (c === ')'); if (c === ',' && !deep) out.push(''); else out[out.length - 1] += c; }
  return out;
}
// (−4, 7) is a point: its two halves, or null if this is not one
function pointOf(text) {
  const s = text.trim();
  let deep = 0;
  if (s[0] !== '(' || s.at(-1) !== ')' || [...s].some((c, i) => { deep += (c === '(') - (c === ')'); return !deep && i < s.length - 1; })) return null;
  const halves = between(s.slice(1, -1));
  return halves.length === 2 && halves.every(h => tryParse(h)?.expr) ? halves : null;
}
// (1, 3), (−9, 8), or a sequence: 10, 13, 16
const isList = text => { const all = between(text); return all.length > 1 && (all.every(pointOf) || (all.length > 2 && all.every(t => /^\s*-?\d+(?:\.\d+)?\s*$/.test(t)))); };
// Could a reading be a line of maths? "= 3x + 6" carries on from the line above
function isMaths(text) {
  const s = text.replace(/[−–—]/g, '-').replace(/^\s*=(?=.)/, '');
  let deep = 0;
  for (const c of s) { deep += (c === '(') - (c === ')'); if (deep < 0) return false; }
  return !deep && !/\d\.\d+\.\d/.test(s) && (!!tryParse(s) || !!pointOf(s) || isList(s));
}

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
        const shown = wantFraction ? asFraction(near0) : pretty(near0, m[0].split('.')[1]?.length);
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

// The mistake by name, when it is one that is known (see why.js)
const named = (a, b, text) => typeof mistake === 'function' ? mistake(a, b, text) : null;
// What sort of slip it was, so the page can nudge without giving the answer away
function kindOf(prev, fix, line) {
  const flat = l => l.text.replace(/\^\(\d+\)/g, ''), count = (l, c) => flat(l).split(c).length - 1;
  const opened = count(prev, '(') > count(line, '('), nums = l => (flat(l).match(/\d+\.?\d*/g) || []).map(Number);
  if (fix?.kind === 'flip' || fix?.kind === 'edge') return 'inequality';
  const has = (n, f) => Array.isArray(n) && (f(n) || n.some(c => has(c, f))), sum = n => n[0] === '+' || n[0] === '-', inA = f => trees(prev).some(t => has(t, f)), inB = f => trees(line).some(t => has(t, f));
  const squared = n => n[0] === '^' && sum(n[1]) && varsOf(n[1]).size, product = n => n[0] === '*' && ((sum(n[1]) && varsOf(n[1]).size) || (sum(n[2]) && varsOf(n[2]).size)) || squared(n);
  if (inA(squared) && !inB(squared)) return 'square';
  if (inB(product) && !inA(product)) return 'factor';
  if (inA(n => n[0] === '*' && (sum(n[1]) || sum(n[2]))) && opened) return 'bracket';
  if (/%/.test(prev.said + line.said)) return 'percent';
  if (!prev.vars.size && !line.vars.size) {
    if (inA(n => n[0] === '^')) return 'power';
    if (inA(n => n[0] === 'fn' && n[1] === 'sqrt')) return 'root';
    if (inA(n => n[0] === '/' && n[1][0] === 'num' && n[2][0] === 'num')) return 'fraction';
    if (/(^|[(+*/-]\s*)-\s*\d/.test(prev.text)) return 'negative';
    const ops = new Set((prev.text.replace(/^\s*-/, '').match(/[-+*/]/g) || []).map(o => '+-'.includes(o)));
    return ops.size > 1 ? 'order' : /\d\.\d/.test(prev.text) ? 'decimal' : 'sum';
  }
  if (prev.expr && prev.expr[0] === '/' && prev.vars.size && prev.expr.slice(1).some(sum)) return 'cancel';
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
  // Out by one sign but coming to the same number is a slip: x + y = 2020 − 2018, then x − y = 2
  if (flatSum(a.l) && flatSum(b.l) && !varsOf(a.r).size && !varsOf(b.r).size) return !fix || (fix.kind === 'sign' && !near(value(a.r, {}), value(b.r, {})));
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
  const fits = (r, env) => { const w = isAnswer(r) && written(r.r); return w ? fair(env[r.l[1]], { v: w.v, give: w.give + 1e-6 }) : relTrue(r, env) || Math.abs(value(r.l, env) - value(r.r, env)) < 1e-6; };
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
const pretty_ = s => s.replace(/[\uE000-\uF8FF]/g, c => words.get(c)).replace(/\^\((-?\d+)\)|\^(\d)/g, (_, a, b) => [...(a || b)].map(c => c === '-' ? '⁻' : SUP[c]).join('')).replace(/sqrt/g, '√').replace(/\*/g, '×').replace(/\s*([=<>≤≥])\s*/g, ' $1 ').replace(/(?<=[\w)²³])\s*([+-])\s*/g, ' $1 ').replace(/-/g, '−').trim();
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
  if (Math.abs(x) >= 1e7) return null;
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
    const r = line.alts[0][0];
    if (line.alts.length === 1 && isAnswer(r)) { // what each equation would make the other letter
      const w = r.l[1], k = value(r.r, {}), gives = more.given.filter(g => one(g) && g.vars.has(w) && g.vars.size === 2).map(g => { const o = [...g.vars].find(x => x !== w), z = switches(one(g), o, { [w]: k }); return { g, o, z: z.length === 1 ? z[0] : null }; }).filter(x => x.z !== null);
      const [p, q] = gives;
      if (p && q && p.o === q.o && !near(p.z, q.z)) return `Put ${pretty_(w)} = ${say_(k)} into both. ${pretty_(p.g.text)} makes ${pretty_(p.o)} = ${say_(p.z)}, but ${pretty_(q.g.text)} makes ${pretty_(q.o)} = ${say_(q.z)}. They should agree.`;
    }
    return 'The pair of numbers that fits both of your equations does not fit this line. Look at how you put the two equations together.';
  }
  if (!line.vars.size && line.alts) {
    for (const { l, op, r } of line.alts.flat()) { const a = value(l, {}), b = value(r, {}); if (op === '=' && isFinite(a) && !near(a, b)) return `The two sides are not equal: the right side is too ${b > a ? 'big' : 'small'}.`; }
    return null;
  }
  if (kind === 'differentiate' && more.want) {
    if (more.def && (!poly(more.want, more.v) || has_(more.def, n => n[0] === '^' && n[1][0] !== 'var' && varsOf(n[1]).size))) { // sin 8x, e^(3x), x⁴ ln x, (2x + 1)³
      if (more.def[0] === '*' && varsOf(more.def[1]).size && varsOf(more.def[2]).size) return 'This is two things multiplied together. Differentiate each one in turn, keep the other as it is, and add.';
      const k = inStep(more.got, more.want) && value(more.got, sampleEnv(new Set([more.v]), 0)) / value(more.want, sampleEnv(new Set([more.v]), 0));
      if (k) return near(k, -1) ? 'Everything is right except the sign.' : 'The number in front is not right. Multiply by what the inside differentiates to.';
      return `Keep the inside as it was: only the outside changes, and then you multiply by what the inside differentiates to.`;
    }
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
    if (fix?.kind === 'flip') {
      const L = poly(base.alts[0][0].l, v), R = poly(base.alts[0][0].r, v), turned = L && R && base.alts.length === 1 && at(L, 1) - at(R, 1);
      return turned && L.length < 3 && R.length < 3 && (at(L, 1) || 0) >= 0 && (at(R, 1) || 0) >= 0 ? 'The sign points the wrong way. If you swap the two sides over, it has to turn round too.' : 'To get here you multiplied or divided by a negative number, and that turns the sign round.';
    }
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
  lines = unstick(lines);
  try { return plugIn(lines, markAll(lines)); } finally { about = was; }
}
// F = 3 × 4, then F = 12N, or t = 5s: a letter stuck to the answer is a unit, if a line above gave the same thing in numbers alone
function unstick(lines) {
  return lines.map((text, i) => {
    const m = /^(\s*(\S+)\s*=\s*[-−]?\d+(?:\.\d+)?)[mgslhNJWVA]\s*$/.exec(text);
    for (let j = i - 1; m && j >= 0 && lines[j].trim(); j--) {
      const side = lines[j].split('=');
      if (side.length === 2 && side[0].trim() === m[2] && !/[a-z]/i.test(side[1].replace(/sin|cos|tan|log|ln|sqrt|pi/g, ''))) return m[1];
    }
    return text;
  });
}
// u = 5, a = 3, t = 4, then v = u + at, then v = 5 + 3 × 4: known numbers put into a formula that comes after them.
// It only speaks about lines the rest of the engine has nothing to say about
function plugIn(lines, out) {
  let known = {}, rules = [];
  lines.forEach((text, i) => {
    if (!text.trim()) { known = {}; rules = []; return; }
    const line = tryParse(text), quiet = out[i].is === 'start' || out[i].is === 'unsure';
    if (!line?.alts || out[i].is === 'wrong') return;
    if (line.alts.length > 1) { for (const v of line.vars) delete known[v]; return; } // x = 2 or x = 3: no longer one number
    for (const { l, op, r } of line.alts[0]) {
      if (op !== '=') continue;
      const [lead, tree] = l[0] !== 'var' && r[0] === 'var' ? [r, l] : [l, r], on = [...varsOf(lead)], bareLetter = lead[0] === 'var', name = bareLetter ? lead[1] : JSON.stringify(lead);
      if (on.length !== 1) continue;
      const inside = varsOf(tree);
      if (inside.size) { // a formula
        if (inside.has(on[0])) continue;
        if (out[i].is === 'unsure' && [...inside].some(v => v in known)) out[i] = { is: 'start' };
        if (Object.keys(known).length || rules.length) rules.push({ name, tree, inside, text });
        continue;
      }
      const x = value(tree, {}), rule = quiet && line.alts[0].length === 1 && rules.findLast(q => q.name === name && [...q.inside].every(v => v in known && v !== on[0]));
      if (!isFinite(x)) continue;
      if (rule) {
        const want = value(rule.tree, known), w = written(tree) || { v: x, give: 1e-6 * (1 + Math.abs(x)) };
        if (isFinite(want)) {
          const same = fair(want, w), put = [...rule.inside].filter(v => v in known).map(v => `${pretty_(v)} = ${say_(known[v])}`).join(' and ');
          out[i] = same ? { is: 'ok' } : { is: 'wrong', kind: 'sum', why: `Put ${put} into ${pretty_(rule.text)}. This line comes to ${say_(x)}, which is too ${x > want ? 'big' : 'small'}.` };
          if (!same) continue;
        }
      }
      if (bareLetter) known = { ...known, [name]: x };
    }
  });
  // Too many letters to follow, until the numbers go in. From that line on there is one letter, so the rest can be checked after all
  for (let i = 1; i < lines.length; i++) {
    const line = out[i].is === 'unsure' || (out[i].is === 'ok' && out[i + 1]?.is === 'unsure') ? tryParse(lines[i]) : null;
    if (!line?.alts || line.vars.size !== 1) continue;
    let z = i;
    while (z < lines.length && lines[z].trim()) z++;
    const ask = asking;
    asking = ask >= i ? ask - i : -1;
    const rest = markAll(lines.slice(i, z));
    asking = ask;
    if (out[i].is === 'unsure') out[i] = { is: 'start' };
    for (let k = i + 1; k < z; k++) if (out[k].is === 'unsure') out[k] = rest[k - i];
  }
  return out;
}
// A tick has to be earned: by a step that changes something, not by a stray mark, a copied line or 3 = 3
const bare = l => l.text.replace(/\s/g, '');
const doesSums = l => /[-+*/^(√%]|sqrt|sin|cos|tan|log|ln/.test(bare(l).replace(/^-/, ''));
const earned = (from, to) => bare(from) !== bare(to) && (!!to.alts || doesSums(from) || doesSums(to));
const isFact = l => !!l.alts && !l.vars.size && doesSums(l) && l.alts.every(alt => alt.every(r => JSON.stringify(r.l) !== JSON.stringify(r.r)));
// (41 × 19)/0.52 then (40 × 20)/0.5: the same sum with its numbers rounded, for an estimate
function roughly(a, b) {
  let changed = false;
  const round1 = x => { const k = 10 ** Math.floor(Math.log10(Math.abs(x))); return [k, k / 10, 1, 10].map(d => Math.round(x / d) * d); };
  const like = (p, q) => {
    if (p[0] === 'num' && q[0] === 'num') { if (near(p[1], q[1])) return true; changed = true; return p[1] !== 0 && round1(p[1]).some(x => near(x, q[1])); }
    return p[0] === q[0] && p.length === q.length && p.slice(1).every((c, i) => Array.isArray(c) ? Array.isArray(q[i + 1]) && like(c, q[i + 1]) : c === q[i + 1]);
  };
  return trees(a).length === trees(b).length && trees(a).every((t, i) => like(t, trees(b)[i])) && changed && trees(a).some(t => t[0] !== 'num');
}
// x² + 10x, then (−5)² + 10(−5): the same shape with numbers where letters were. The same letter has to get the same number
function plugged(a, b, put = {}) {
  if (a[0] === 'var') { if (a[1] === b[1] && b[0] === 'var') return true; if (varsOf(b).size) return false; const v = value(b, {}); if (put[a[1]] !== undefined) return near(put[a[1]], v); put[a[1]] = v; return true; }
  if (a[0] === 'num' && b[0] === 'num') return near(a[1], b[1]);
  return a[0] === b[0] && a.length === b.length && a.slice(1).every((c, i) => Array.isArray(c) ? Array.isArray(b[i + 1]) && plugged(c, b[i + 1], put) : c === b[i + 1]);
}
// Which of sin, cos and tan are in it
const uniqNames = ts => [...new Set(JSON.stringify(ts).match(/"(?:sin|cos|tan)"/g))].sort();
// The same shape with numbers where the letters were, but one other number has changed: [what it was, what it is now]
function miscopied(a, b) {
  const odd = []; let put = 0;
  const walk = (p, q) => {
    if (p[0] === 'var') { if (varsOf(q).size) return q[0] === 'var' && q[1] === p[1]; put++; return q[0] === 'num'; }
    if (p[0] === 'num' && q[0] === 'num') { if (!near(p[1], q[1])) odd.push([p[1], q[1]]); return true; }
    return p[0] === q[0] && p.length === q.length && p.slice(1).every((c, i) => Array.isArray(c) ? Array.isArray(q[i + 1]) && walk(c, q[i + 1]) : c === q[i + 1]);
  };
  return walk(a, b) && put && odd.length === 1 && odd[0].every(x => Math.abs(x) !== 1) ? odd[0] : null;
}
const signsIn = n => !Array.isArray(n) ? 0 : ('+-*/^'.includes(n[0]) && !(n[0] === '*' && n[1][1] === -1) ? 1 : 0) + n.reduce((s, c) => s + signsIn(c), 0);
// 3 × 4 = 12 + 5 = 17: the = is doing two jobs, but the working is sound
const runOn = l => l.alts.length === 1 && l.alts[0].length > 1 && l.alts[0].every(r => r.op === '=') && l.alts[0].every((r, i, all) => {
  let t = i ? all[i].l : null, first = t; while (first && first.length === 3 && '+-*/'.includes(first[0])) first = first[1];
  return !i || (first[0] === 'num' && near(first[1], value(all[i - 1].l, {}))) || near(value(t, {}), value(all[i - 1].l, {}));
}) && near(value(l.alts[0].at(-1).l, {}), value(l.alts[0].at(-1).r, {}));
function markAll(lines) {
  const out = [];
  let prev = null, base = null, wrongAt = 0, q = null, loose = false, whole = null, carry = null, spot = null, seq = null;
  // How to read this question, from everything in it
  const setAbout = i => {
    let z = i; while (z < lines.length && lines[z].trim()) z++;
    const all = lines.slice(i, z).join('\n'), trig = /sin|cos|tan/.test(all);
    about = plain();
    about.euler = /e\s*\^|e[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]|ln/.test(all);
    if (trig && /π|pi|d\/d|dy|[fgh]['′’]|∫/.test(all) && !/(?:sin|cos|tan)\s*\(?\s*\d{2}/.test(all)) about.turn = 1; // sin(60) is in degrees, whatever else is there
  };
  lines.forEach((raw, i) => {
    const text = raw.replace(/[−–—]/g, '-').replace(/^(.*\S)\s*=>\s*(?=\S)/, '$1 → ').trim();
    // (b) or Q2 in front: another question
    if (text && prev && /^(?:\(?(?:[b-h]|i{1,3}|iv|v)\)\s*(?=\S)|Q\s?\d+[a-z]?[).:\s]\s*(?=\S))/.test(text) && !/^\([b-h]\)\s*[\^(=+*/-]/.test(text)) { prev = base = q = null; wrongAt = 0; loose = false; whole = carry = spot = seq = null; }
    if (!text) { prev = base = q = null; wrongAt = 0; loose = false; whole = carry = spot = seq = null; return out.push({ is: 'blank' }); }
    if (!i || !lines[i - 1].trim()) setAbout(i);
    const was = spot, listing = text.replace(/^=/, '');
    spot = pointOf(listing);
    if (prev && /\b(?:reject(?:ed)?|ignore|impossible|not (?:possible|valid)|invalid)\b/i.test(raw)) return out.push({ is: 'start' }); // x = −1 (reject)
    if (spot) { // ((1 − 9)/2, (3 + 8)/2), then (−4, 5.5): each half by itself
      const same = was?.some(h => /[-+×÷*/^√(]/.test(h.trim().replace(/^-/, ''))) && spot.map((h, n) => { const [a, b] = [was[n], h].map(tryParse); return compare(a, b).is === 'same' || roundedFrom(a, b); });
      if (!same) return out.push({ is: 'start' });
      if (same.every(Boolean)) return out.push({ is: 'ok' });
      return out.push({ is: 'wrong', kind: 'sum', ...(asking === i && { why: `The ${same[0] ? 'second' : 'first'} number in the bracket does not match the line above.` }) });
    }
    if (isList(listing)) { const all = between(listing).map(Number); if (!seq && all.every(isFinite)) seq = all; return out.push({ is: 'start' }); }
    const from = prev && (/=/.test(prev.text) ? prev.text.split(REL).at(-1) : prev.text);
    const run = /^\s*=[^=<>≤≥]+=/.test(text) && prev && !REL.test(text.replace(/=/g, '')) ? text.split('=').filter(t => t.trim()).map(t => `=${t}`) : null; // = A = B = C carries on from above, one step at a time
    const chain = run ? [from, ...run] : text.split(/→|⇒|;/).map(t => t.trim()).filter(Boolean);
    if (chain.length > 1) { // 2x = 10 → x = 5: two steps on one line, so the first has to lead to the second
      const [was, ask] = [about, asking];
      asking = -1;
      let k = markAll(chain).findIndex(m => m.is === 'wrong'), slip = null;
      if (k >= 0) { asking = ask === i ? k : -1; about = was; slip = markAll(chain)[k]; }
      about = was; asking = ask;
      if (slip) return out.push(slip);
      const last = run && tryParse(run.at(-1).slice(1));
      if (last?.expr) { prev = base = last; q.seen.push(last); return out.push({ is: 'ok' }); }
    }
    if (carry) { // the rest of a long line
      if (--carry.left) return out.push({ is: 'start' });
      prev = base = carry.line; q.seen.push(base); carry = null; return out.push({ is: 'ok' });
    }
    let line;
    const tail = /^=/.test(tidy(text));
    try { line = parse(tail ? text.slice(1) : text); }
    catch (e) {
      return out.push({ is: 'unread' });
    }
    if (tail && line.expr && prev?.alts?.length === 1 && prev.alts[0].every(isAnswer)) {
      const from = q.seen.findLast(p => p.expr && prev.alts[0].some(e => p.vars.has(e.l[1])));
      if (from) { const t = prev.alts[0].reduce((t, e) => subst(t, e.l[1], e.r), from.expr); prev = base = { expr: t, vars: varsOf(t), text: from.text, said: from.said }; }
    }
    if (tail && line.expr) { // "= 3x + 6" carries on from the right-hand side above
      // 0 = 4x² − 8x, then = x² − 2x: both sides were divided, and 0 stays 0
      const e = base && one(base), whole_ = e && { alts: [[{ l: e.l, op: '=', r: line.expr }]], vars: union(varsOf(e.l), line.vars), text: `${base.text.split('=')[0]}=${line.text}`, said: text };
      if (whole_ && whole_.vars.size && !sameExpr(e.r, line.expr) && compare(base, whole_).is === 'same') { prev = base = whole_; q.seen.push(whole_); return out.push({ is: 'ok' }); }
      const toExpr = p => p?.alts ? { expr: p.alts.at(-1).at(-1).r, text: p.text.split(REL).at(-1), vars: varsOf(p.alts.at(-1).at(-1).r), said: p.said.split(REL).at(-1) } : p;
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
      q = { first: line, given: [line], setup: true, def: null, slope: null, xs: [], seen: [line], known: {}, lengths: /^[a-z]\^\(?2\)?=/i.test(line.text.replace(/\s/g, '')) && line.vars.size === 1 && line.text.split('^').length > 2 };
      if (line.alts?.length === 1 && line.alts[0].length > 1 && line.alts[0].every(r => r.op === '=') && line.vars.size > 1 && !line.alts[0].some((r, n, all) => n && all[n - 1].r === r.l)) q.system = true;
      define();
    };
    const say = m => { out.push(m); if (['ok', 'start', 'note', 'unsure'].includes(m.is)) { wrongAt = 0; q.seen.push(line); const a = one(line); if (a && isAnswer(a) && m.is !== 'unsure') q.known[a.l[1]] = a.r; } };
    const wrong = (kind, fix, more, found) => {
      // It may follow from a line further up: x² + 5x + 6 = 0, then the formula, then straight to the answers
      if (line.alts && line.vars.size && q.seen.some(p => p !== base && p.alts && earned(p, line) && (compare(p, line).is === 'same' || (p.vars.size === 1 && roundedFrom(p, line, q.lengths))))) { prev = base = line; return say({ is: 'ok' }); }
      out.push({ is: 'wrong', kind, fix, ...(asking === i && { why: more?.known || because(kind, base, line, found, more) }) }); prev = line; wrongAt = i + 1; };

    // Something like 3/4 + 1/6 = 11/12 is right or wrong by itself
    if (line.alts && !line.vars.size) {
      const rounded = line.alts.every(alt => alt.every(r => { const w = written(r.r); return relTrue(r, {}) || (w && r.op === '=' && fair(value(r.l, {}), w)); }));
      // 10% = 8: a tenth of the amount is 8. Lines like this only have to agree with each other
      const part = text.match(/^(\d+\.?\d*)\s*%\s*=\s*£?\s*(\d+\.?\d*)\s*[a-z]*$/);
      if (!holds(line, {}) && part && !(+part[2] < 1 && Number.isInteger(+(Math.log10(part[1] / 100 / part[2])).toFixed(6)))) {
        const all = part[2] / part[1] * 100, had = whole;
        whole ??= all;
        if (!prev) start(); else prev = line;
        return Math.abs(all - (had ?? all)) <= 0.006 * Math.abs(all) + 100 * (/\./.test(part[2]) ? 0.005 : 1e-9) / part[1] ? out.push({ is: had == null ? 'start' : 'ok' }) : out.push({ is: 'wrong', kind: 'percent', ...(asking === i && { why: `Going by the lines above, the whole amount is ${say_(had)}. ${say_(+part[1])}% of that is not ${say_(+part[2])}.` }) });
      }
      if (!holds(line, {}) && !rounded && /[≈~]/.test(raw) && line.alts.every(alt => alt.every(r => Math.abs(value(r.l, {}) - value(r.r, {})) <= 0.1 * Math.abs(value(r.l, {}))))) { if (!prev) start(); return out.push({ is: 'start' }); }
      if (!holds(line, {}) && !rounded && /°/.test(raw) && /π|pi/.test(raw)) { const e = tryParse(raw.replace(/°/g, '×(π/180)')); if (e && holds(e, {})) { if (!prev) start(); return out.push({ is: 'ok' }); } } // 180° = π
      if (!holds(line, {}) && !rounded && (runOn(line) || unitChain(raw) || (sidesOf => sidesOf.length === 2 && /\b(?:km\/h|mph)\s*$/.test(sidesOf[0]) && /\/\s*3600\s*$/.test(sidesOf[1]))(raw.split('=')))) { if (!prev) start(); return out.push({ is: 'start' }); }
      if (!holds(line, {}) && !rounded) {
        const f = briefly(text, () => repair(text, p => p.alts && !p.vars.size && holds(p, {}), lineHoles(line)));
        const e = one(line), sides = line.text.split('='), known = e && named({ expr: e.l, vars: line.vars, text: sides[0], said: text.split('=')[0] }, { expr: e.r, vars: line.vars, text: sides[1] }, text.split('=')[1]);
        return out.push({ is: 'wrong', kind: known?.kind ?? 'sum', fix: /[-+*×÷/]/.test(text) ? f?.text : undefined, ...(asking === i && { why: known?.why || because('sum', null, line) }) });
      }
      if (prev) return out.push({ is: isFact(line) ? 'ok' : 'start' });
    }
    if (line.alts?.length === 1 && line.alts[0].length > 1 && prev && line.alts[0].every(e => e.op === '=') && varsOf(line.alts[0][0].l).size && !line.alts[0].some(e => varsOf(e.r).size) && line.alts[0].slice(1).every(e => relTrue(e, {}) || fairSum(value(e.l, {}), e.r) || (/[≈~]/.test(raw) && Math.abs(value(e.l, {}) - value(e.r, {})) < 0.1 * Math.abs(value(e.l, {}))))) {
      const sides = line.text.split('=');
      line = { ...line, alts: [[line.alts[0][0]]], text: `${sides[0]}=${sides[1]}` };
    }
    if (seq) { // 10, 13, 16, then 3n + 7: the rule has to give the numbers. 3n by itself is only the first half of it
      const rule = line.expr || (one(line)?.l[0] === 'var' && one(line).l[1] !== 'n' && one(line).r), c = rule && varsOf(rule).size === 1 && varsOf(rule).has('n') && poly(rule, 'n');
      if (c && c.length > 1) {
        const k = seq.findIndex((x, j) => !near(value(rule, { n: j + 1 }), x));
        if (k < 0) { if (prev) prev = base = line; else start(); return out.push({ is: 'ok' }); }
        if (!near(c[0], 0)) { if (!prev) start(); return out.push({ is: 'wrong', kind: 'sum', ...(asking === i && { why: `Put n = ${k + 1} into your rule. Number ${k + 1} in the list is ${say_(seq[k])}.` }) }); }
      }
    }
    if (line.alts?.length === 1 && line.alts[0].length > 1 && !unitChain(raw) && line.alts[0].slice(1).some(e => e.op === '=' && !varsOf(e.l).size && !varsOf(e.r).size && !relTrue(e, {}) && !fairSum(value(e.l, {}), e.r)) && !runOn(line)) { // HCF = 2 × 2 = 14
      if (!prev) start();
      return out.push({ is: 'wrong', kind: 'sum', ...(asking === i && { why: 'The two sides of the last = are not the same number. Work that sum out again.' }) });
    }
    const first = !prev;
    if (first) {
      const of = text.match(/(\d+\.?\d*)\s*%\s*(?:of|×|\*)\s*£?\s*(\d+\.?\d*)/) || text.match(/()£?(\d+\.?\d*)\s*(?:×|\*)\s*\d+\.?\d*\s*%/);
      whole = of ? +of[2] : null;
      start();
      return out.push({ is: 'start', fact: isFact(line) }); // sin(90) = 1 is right all by itself
    }

    const named_ = /^([fgh]{1,2}(?:\^\(?-1\)?)?\([^()=]+\))=([^=]+)$/.exec(text.replace(/\s/g, '').replace(/⁻¹/g, '^-1')), had = named_ && prev?.said && /^([fgh]{1,2}(?:\^\(?-1\)?)?\([^()=]+\))=([^=]+)$/.exec(prev.said.replace(/[−–—]/g, '-').replace(/\s/g, '').replace(/⁻¹/g, '^-1'));
    const y_ = one(line), d_ = q.def;
    if (d_ && y_ && y_.l[0] === 'var' && y_.l[1] === d_.name && varsOf(y_.r).size === 1 && varsOf(y_.r).has(d_.v) && !sameExpr(y_.r, d_.tree) && q.seen.some(p => { const e = one(p); return e && (e.l[1] === DY || (isAnswer(e) && [d_.v, d_.name].includes(e.l[1])) || p.alts[0].length === 2 && p.alts[0].every(isAnswer)); })) { start(); return out.push({ is: 'start' }); } // y = x³, after all was done with y = x²
    const two = named_ && /^([fgh])([fgh])\(([a-z])\)$/.exec(named_[1]), back = named_ && /^([fgh])\^\(?-1\)?\(([a-z])\)$/.exec(named_[1]), [f_, g_] = two ? [about.defs[two[1]], about.defs[two[2]]] : back ? [about.defs[back[1]], true] : [];
    const right_ = f_ && g_ && tryParse(named_[2]);
    if (right_?.expr) { // fg(x) is f with all of g(x) put in, and f⁻¹(x) undoes f
      const fine = two ? sameExpr(subst(f_.tree, f_.v, subst(g_.tree, g_.v, ['var', two[3]])), right_.expr) : sameExpr(subst(f_.tree, f_.v, right_.expr), ['var', back[2]]);
      if (fine !== null) {
        prev = base = line;
        return fine ? say({ is: 'ok' }) : out.push({ is: 'wrong', kind: 'sum', ...(asking === i && { why: two ? `Start with ${two[2]}(${two[3]}), and put all of it into ${two[1]} where the ${f_.v} is.` : `Try a number: put it into ${back[1]}, then put the answer into this line. You should get your number back.` }) });
      }
    }
    if (had && had[1] === named_[1]) {
      const [a, b] = [had[2], named_[2]].map(tryParse);
      if (a?.expr && b?.expr && doesSums(a) && a.vars.size === b.vars.size && [...a.vars].every(v => b.vars.has(v))) {
        const fine = compare(a, b).is === 'same' || roundedFrom(a, b);
        prev = base = line;
        return fine ? say({ is: 'ok' }) : out.push({ is: 'wrong', kind: 'sum', ...(asking === i && { why: named(a, b, named_[2])?.why || 'The right-hand side is not equal to the one on the line above.' }) });
      }
    }
    const lengthy = l => /^[^=]*=/.test(l.text) && l.vars.size === 1 && (l.text.match(/\d\s*\^\s*\(?2/g) || []).length > 1 && /[a-z]\s*\^\s*\(?2/i.test(l.text);
    if (/^\s*[fgh]\([a-z]\)\s*=/.test(text) && one(line) && one(line).l[1] !== one(base)?.l[1]) { prev = base = line; define(); return say({ is: 'start' }); } // another function

    // ---- differentiating, and what is done with the result ----
    const r = one(line) || (line.alts?.length === 1 && line.alts[0].every(x => x.op === '=') ? line.alts[0][0] : null), rest = line.alts?.[0]?.slice(1) || [];
    const answersIn = () => { if (line.alts?.every(alt => alt.length === 1 && isAnswer(alt[0]) && alt[0].l[1] === (q.def?.v ?? alt[0].l[1]))) { q.xs = line.alts.map(alt => value(alt[0].r, {})); q.xOf = line.alts[0][0].l[1]; } };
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
      if (!isAnswer(r) && [r.l, r.r].some(t => t[0] === 'num' && t[1] === 0)) { const had = polyText(poly(q.slope, q.def.v) || [], q.def.v); q.slope = null; return wrong('other', undefined, { slope: had === '0' ? null : had }); }
      if (isAnswer(r)) { answersIn(); prev = line; return say({ is: 'start' }); } // "when x = 3"
      q.slope = null; prev = base = line;
      return say({ is: 'unsure' });
    }
    if (!q.system && q.def && q.xs.length && q.xOf === q.def.v && line.alts?.every(([x]) => isAnswer(x) && x.l[1] === q.def.name)) { // so y = ...
      if (!line.alts.every(alt => alt.slice(1).every(x => relTrue(x, {})))) return wrong('sum');
      const fits = line.alts.every(([x]) => { const n = value(x.r, {}), w = written(x.r) || { v: n, give: 1e-6 * (1 + Math.abs(n)) }; return q.xs.some(at => fair(value(q.def.tree, { [q.def.v]: at }), w)); });
      prev = line;
      return fits ? say({ is: 'ok' }) : wrong('sum');
    }
    if (r && one(base)?.l[1] === DY && r.l[0] === 'var' && r.l[1] !== DY && !q.def && varsOf(one(base).r).size === 1) { // dy/dx = 2x, so y = x² + c
      const v = [...varsOf(one(base).r)][0], from = one(base).r, c = antiderivative(from, r.r, v);
      prev = base = line;
      return c.is === 'different' ? wrong('integrate', undefined, { want: from, got: diff(r.r, v), v }) : say(c.is === 'constant' ? { is: 'note', kind: 'constant' } : { is: c.is === 'same' ? 'ok' : 'unsure' });
    }

    // ---- two equations or more ----
    if (q.def && line.alts?.length === 1 && line.alts[0].every(isAnswer)) { // points on y = x² − 4x: x = 1, y = −3, and then another x
      const { tree, v, name } = q.def, all = line.alts[0], x = all.find(e => e.l[1] === v), y = all.find(e => e.l[1] === name);
      if (x && y && all.length === 2) { prev = line; return fairSum(value(tree, { [v]: value(x.r, {}) }), y.r) ? say({ is: 'ok' }) : wrong('sum'); }
      const old = e => e && isAnswer(e) && (e.l[1] === v || e.l[1] === name);
      if (x && all.length === 1 && q.system && q.given.some(g => old(one(g)) && one(g).l[1] === v) && q.seen.some(p => old(one(p)) && one(p).l[1] === name)) {
        q.given = [...q.given.filter(g => !old(one(g))), line]; q.seen = q.seen.filter(p => !old(one(p))); prev = line; answersIn(); return say({ is: 'start' });
      }
    }
    const set = q.system && r && isAnswer(r) && q.given.map(one).find(g => g && isAnswer(g) && g.l[1] === r.l[1]);
    if (set) { // v = 5 + 2 × 3, then v = 11
      const w = written(r.r) || { v: value(r.r, {}), give: 1e-6 };
      prev = line;
      return fair(value(set.r, {}), w) && rest.every(x => relTrue(x, {})) ? say({ is: 'ok' }) : wrong('sum', undefined, { set: q.given.find(g => one(g) === set)?.text.split('=').at(-1) });
    }
    if (q.system && line.alts) {
      const sols = solveAll(q.given);
      const yes = sols.length ? agrees(line, sols) : null;
      if (yes) { q.setup = false; prev = line; answersIn(); return say({ is: 'ok' }); }
      if (q.setup && isGiven(q, line, null) && !(yes === false && q.given.length >= union(q.first.vars, line.vars).size)) { q.given.push(line); prev = line; return say({ is: 'start' }); }
      if (yes === null) { prev = line; return say({ is: 'unsure' }); }
      if (wrongAt && prev.alts && compare(prev, line).is === 'same') { prev = line; return out.push({ is: 'carried' }); }
      const ans = r && isAnswer(r) && line.alts.length === 1, fixed = q.given.map(one).filter(g => g && isAnswer(g)), other = ans && fixed.length && q.given.find(g => one(g) && !isAnswer(one(g)) && g.vars.has(r.l[1]));
      const into = other && (({ l, op, r: right }) => { const put = t => fixed.reduce((t, g) => subst(t, g.l[1], g.r), t), e = { l: put(l), op, r: put(right) }; return { alts: [[e]], vars: union(varsOf(e.l), varsOf(e.r)), text: `${other.text} with ${fixed.map(g => g.l[1]).join()}`, said: other.said }; })(one(other));
      const known = into && into.vars.size === 1 ? named(into, line, text) : null;
      return wrong('system', undefined, { sols, given: q.given, prev, known: known && `With ${fixed.map(g => `${pretty_(g.l[1])} = ${say_(value(g.r, {}))}`).join(' and ')}, that leaves ${mistake.show(into.alts[0][0].l)} = ${mistake.show(into.alts[0][0].r)}. ${known.why}` });
    }

    // 12/8 = 1.5, and then x = 6 × 1.5: a sum on the way does not say anything about x
    if (base.alts && !base.vars.size && line.vars.size) { const { seen, known } = q; start(); q.seen = [...seen, line]; q.known = known; return out.push({ is: 'start' }); }
    const c = compare(base, line);
    if (c.is === 'unrelated') { const { seen, known } = q; start(); q.seen = [...seen, line]; q.known = known; return out.push({ is: 'start' }); }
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
    if (loose && !wrongAt && (viaPrev === 'same' || (viaPrev === 'fewer' && compare(prev, line).lost.every(x => x < 0)) || roundedFrom(prev, line, q.lengths))) { prev = line; return say({ is: 'ok' }); }
    if (wrongAt && (viaPrev === 'same' || roundedFrom(prev, line))) {
      prev = line;
      return out.push({ is: 'carried' });
    }
    if (c.is === 'fewer' && !wrongAt && one(line) && one(base) && one(line).r[0] === 'num' && one(line).r[1] === 0 && one(line).l[0] === '*' && varsOf(one(line).l[1]).size && varsOf(one(line).l[2]).size) {
      const size_ = e => poly(['-', e.l, e.r], c.v)?.findLastIndex(k => !near(k, 0));
      if (size_(one(base)) > 1 && size_(one(line)) === size_(one(base))) return wrong('factor');
    }
    if (c.is === 'fewer') {
      prev = line; answersIn();
      return say({ is: 'note', kind: 'lost', v: c.v, lost: c.lost });
    }
    if (c.is === 'more') {
      const was = prev, hard = l => l.alts && trees(l).some(t => has_(t, n => (n[0] === 'fn' && /sqrt|abs/.test(n[1]) && varsOf(n).size) || (n[0] === '/' && varsOf(n[2]).size)));
      prev = line;
      if (!line.alts.every(alt => alt.every(isAnswer)) && ((hard(was) && !hard(line)) || compare(was, line).is === 'same')) return say({ is: 'ok' });
      return say({ is: 'note', kind: 'extra', ...(asking === i && { why: because('extra', base, line) }) });
    }
    if (c.kind) { // an integral
      const f = base.expr, v = f && f[0] === 'int' ? f[2] : null;
      return wrong(c.kind, undefined, v && line.expr ? { want: f[1], got: diff(line.expr, v), v } : {});
    }
    const fix = briefly(`${base.text}|${line.text}|${text}`, () => findFix(base, line, tail ? text.slice(1) : text));
    if (line.alts && base.alts && !wrongAt) {
      const was_ = one(base), now_ = one(line), copied = was_ && now_ && line.vars.size < base.vars.size && sameExpr(was_.l, now_.l) && miscopied(was_.r, now_.r);
      if (copied) return wrong('other', undefined, { known: `The ${say_(copied[0])} on the line above has become ${say_(copied[1])} here.` });
      // y = 4x − 6, then 8x + 2y = 12: one sign away from the same line, but the next line uses both
      const then = !isGiven(q, line, fix, base) && base.vars.size === 2 && line.vars.size === 2 && lines[i + 1]?.trim() && tryParse(lines[i + 1]), both = then?.alts && solveAll([base, line]);
      if ((both?.length && agrees(then, both) && compare(base, then).is !== 'same' && compare(line, then).is !== 'same') || isGiven(q, line, fix, base)) { q.given.push(line); q.system = true; prev = line; answersIn(); return say({ is: 'start' }); }
      // A = πr² then A = π × 5²: numbers have gone in, and only the student knows which
      if (one(line) && line.vars.size && line.vars.size < base.vars.size && [...line.vars].every(v => base.vars.has(v))) { prev = base = line; q.setup = false; q.lengths ||= lengthy(line); return say({ is: 'start' }); }
    }
    // Before a line is called wrong, is there a fair way to read it that makes it right?
    const again = () => { prev = base = line; q.setup = false; define(); };
    if (!wrongAt && line.alts && base.alts && base.vars.size === 1 && line.vars.size === 1 && !isEq(base)) {
      const v = [...base.vars][0], ends = uniq(base.alts.flat().flatMap(e => switches(e, v, {}))), got = isEq(line) ? uniq(line.alts.flat().flatMap(e => switches(e, v, {}))).filter(x => holds(line, { [v]: x })) : [];
      // x² − 5x + 4 > 0, then x² − 5x + 4 = 0 or x = 1, x = 4: where it changes over
      const solved_ = prev.alts?.flat().every(e => (e.l[0] === 'var' || e.r[0] === 'var') && e.op !== '=');
      if (!solved_ && ends.length && got.length === ends.length && got.every((x, n) => near(x, ends[n]))) { prev = line; return say({ is: 'ok' }); }
      // n < 4.6, then n = 4: a whole number that fits
      if (solved_ && line.alts.every(alt => alt.length === 1 && isAnswer(alt[0]))) {
        const out_ = line.alts.map(alt => value(alt[0].r, {})).find(x => !holds(base, { [v]: x }));
        if (out_ === undefined) { prev = line; return say({ is: 'start' }); }
        return wrong('inequality', undefined, { known: `Put ${say_(out_)} into the line above. Does it fit?` });
      }
      const a = base.alts.flat(), b = line.alts.flat(), near_ = isEq(line) ? [] : uniq(b.flatMap(e => switches(e, v, {}))); // x > 333.3 after 3x > 1000
      if (near_.length && near_.length === ends.length && b.some(e => e.r[2]) && near_.every((x, n) => Math.abs(x - ends[n]) <= 0.003 * (1 + Math.abs(x))) && a.some(e => '≤≥'.includes(e.op)) === b.some(e => '≤≥'.includes(e.op)) && [ends[0] - 1, ends.at(-1) + 1].every(x => holds(base, { [v]: x }) === holds(line, { [v]: x }))) { prev = line; return say({ is: 'ok' }); }
      if (ends.length && b.length === ends.length && b.some(e => e.r[2]) && a.some(e => '≤≥'.includes(e.op)) === b.some(e => '≤≥'.includes(e.op)) && b.every(e => e.l[0] === 'var' && written(e.r) && ends.some(x => fair(x, written(e.r)))) && line.alts.length === base.alts.length && holds(base, { [v]: 1e6 }) === holds(line, { [v]: 1e6 }) && holds(base, { [v]: -1e6 }) === holds(line, { [v]: -1e6 })) { prev = line; return say({ is: 'ok' }); }
    }
    if (!wrongAt && line.alts && prev?.said) { // m = 500 g, then m = 0.5 kg
      const [p_, l_] = [prev.said, raw].map(t => { const e = t.split('='); return inUnits(e.length > 2 ? `${e[0]}=${e.at(-1)}` : t); }), [a, b] = p_ && l_ ? [p_, l_].map(tryParse) : [];
      if (a?.alts && b?.alts && (compare(a, b).is === 'same' || roundedFrom(a, b))) { prev = base = line; return say({ is: 'ok' }); }
      if (p_ && !l_ && one(line) && one(base) && !varsOf(one(line).r).size && sameExpr(one(line).l, one(base).l)) { // t = 5 min, then t = 5 × 60: changing the units
        const [x, ...more] = raw.split('=').at(-1).replace(/[()\s]/g, '').split(/[×*/÷]/), n = value(one(base).r, {});
        if (more.length && near(+x, n) && more.every(k => /^(?:10+|60|3600|24)$/.test(k))) { again(); return say({ is: 'start' }); }
      }
    }
    if (!wrongAt && one(line) && one(base) && /%\s*$/.test(raw) && /[×*x]\s*100(?!\d)/.test(base.said)) { const n = tryParse(raw.replace(/%\s*$/, '')); if (n && (compare(base, n).is === 'same' || roundedFrom(base, n))) { prev = base = n; return say({ is: 'ok' }); } } // y = 45/60 × 100, then y = 75%
    if (!wrongAt && one(line) && one(base) && [one(line), one(base)].every(e => e.l[0] === 'fn' && /^(sin|cos|tan)$/.test(e.l[1]) && !varsOf(e.r).size) && one(line).l[1] !== one(base).l[1]) { again(); return say({ is: 'start' }); } // sin θ = 3/5, then cos θ = 4/5
    if (!wrongAt && q.def && line.alts && base.vars.size) { // y = (x − 2)(x − 3), then its roots, or points on it: x = 2, y = 4
      const { tree, v, name } = q.def, all = line.alts.flat();
      if (all.every(e => isAnswer(e) && e.l[1] === v)) { if (all.length > 1 && all.every(e => near(value(tree, { [v]: value(e.r, {}) }), 0))) { prev = line; answersIn(); return say({ is: 'ok' }); } if (all.length === 1 && one(base)?.l[0] === 'var' && one(base).l[1] === name) { prev = line; answersIn(); return say({ is: 'start' }); } }
    }
    if (!wrongAt && one(base) && isAnswer(one(base)) && one(base).r[0] === 'num' && line.alts?.length === 1 && line.alts[0].length === 2 && line.vars.size === 1 && line.vars.has(one(base).l[1]) && line.alts[0].every(e => e.op !== '=')) {
      const x = one(base).r[1], ends = uniq(line.alts[0].flatMap(e => switches(e, one(base).l[1], {})));
      if (ends.length === 2 && near(ends[0] + ends[1], 2 * x) && ends[0] < x) { prev = line; return say({ is: 'start' }); } // the limits of a rounded number
    }
    if (!wrongAt && line.expr && /^[≈~]/.test(raw.trim()) && !line.vars.size && !base.vars.size && base.expr && Math.abs(value(line.expr, {}) - value(base.expr, {})) <= 0.1 * Math.abs(value(base.expr, {}))) { prev = base = line; return say({ is: 'start' }); } // a rough estimate
    const trigIn = l => JSON.stringify(uniqNames(trees(l)));
    if (!wrongAt && one(base) && one(line) && hasTrigVar(one(base).l) && sameExpr(one(base).l, one(base).r) && trigIn(base) !== trigIn(line)) { again(); return say({ is: 'start' }); } // sin²θ + cos²θ = 1, then cos²θ = 1 − (3/5)²
    // 2x = 8, x = 4, then 3x = 18: the letter has been found, so this is a new question
    if (!wrongAt && line.alts && prev?.alts && line.vars.size === 1 && prev.alts.every(alt => alt.length === 1 && isAnswer(alt[0]) && line.vars.has(alt[0].l[1])) && !line.alts.every(alt => alt.every(isAnswer)) && !(q.seen.length < 2)) { start(); return out.push({ is: 'start' }); }
    // 3(x + 2), = 3x + 6, then 5(x − 1): this one does not start with =
    if (!wrongAt && line.expr && !tail && /[a-z(+×*]/i.test(text) && /^\s*=/.test(lines[i - 1] || '')) { start(); return out.push({ is: 'start' }); }
    if (!wrongAt && line.alts && base.alts && line.vars.size === 2 && base.vars.size === 2 && one(base)?.l[0] === 'var') { // y = 8x + 9, then x = 8y + 9: looking for the inverse
      const [a, b] = base.vars, swap = t => subst(subst(subst(t, a, ['var', '\uE7FF']), b, ['var', a]), '\uE7FF', ['var', b]), e = one(base), now = one(line);
      if (now && sameExpr(swap(e.l), now.l) && sameExpr(swap(e.r), now.r)) { again(); return say({ is: 'start' }); }
    }
    if (!wrongAt && one(line) && one(base) && one(line).l[0] === 'var' && one(base).l[0] === 'var' && one(line).l[1] === one(base).l[1] && varsOf(one(line).r).size === 1) { // y = x² + 3x − 18 and y = x − 3: a curve and a line, not a step
      const v = [...varsOf(one(line).r)][0], size_ = t => varsOf(t).size === 1 && varsOf(t).has(v) ? poly(t, v)?.findLastIndex(c => !near(c, 0)) : undefined, d = [one(base).r, one(line).r].map(size_);
      if (d.every(n => n > 0) && d[0] !== d[1]) { q.given.push(line); q.system = true; q.setup = true; prev = line; return say({ is: 'start' }); }
    }
    if (!wrongAt && one(line) && one(base) && isAnswer(one(line)) && isAnswer(one(base)) && one(line).l[1] === 'm' && one(base).l[1] === 'm' && near(value(one(line).r, {}) * value(one(base).r, {}), -1)) { again(); return say({ is: 'start' }); } // the gradient at right angles
    if (!wrongAt) { // the answers so far, put back in
      const L = one(line), known = Object.entries(q.known);
      let clash = null;
      // y = 2x + c, c = 1, then y = 2x + 1: what was found goes back into an earlier line
      if (L && known.length) for (const p of q.seen) {
        if (!p.alts || !known.some(([v]) => p.vars.has(v) && !line.vars.has(v))) continue;
        const put = t => known.reduce((t, [v, k]) => line.vars.has(v) ? t : subst(t, v, k), t), alts = p.alts.map(alt => alt.map(e => ({ l: put(e.l), op: e.op, r: put(e.r) })));
        const with_ = { alts, vars: alts.flat().reduce((s, e) => union(s, union(varsOf(e.l), varsOf(e.r))), new Set()), text: p.text };
        if (with_.vars.size && (compare(with_, line).is === 'same' || roundedFrom(with_, line, q.lengths))) { again(); return say({ is: 'ok' }); }
        const w = one(with_);
        if (w && w.l[0] === 'var' && L.l[0] === 'var' && w.l[1] === L.l[1] && with_.vars.size === line.vars.size && [...line.vars].every(v => with_.vars.has(v))) clash = with_;
      }
      if (clash) { // y = 2x + c and c = 1, but then y = 2x − 1
        base = clash;
        const f = briefly(`${clash.text}|${line.text}|${text}|${JSON.stringify(clash.alts)}`, () => findFix(clash, line, text)), m = named({ ...clash, text: `${clash.text}|${JSON.stringify(q.known)}` }, line, text);
        return wrong(m?.kind ?? kindOf(clash, f, line), f?.text, { known: m?.why }, f);
      }
    }
    if (!wrongAt && base.expr && line.expr && base.vars.size === 1 && line.vars.size === 1) { // (1 + 2x)⁶, then only its first three terms
      const v = [...base.vars][0], all = line.vars.has(v) && poly(base.expr, v), some = all && poly(line.expr, v)?.slice(0, 1 + poly(line.expr, v).findLastIndex(c => !near(c, 0)));
      if (some && all.length > 3 && some.length > 2 && some.length < all.length && some.every((c, n) => near(c, all[n]))) { again(); return say({ is: 'ok' }); }
    }
    // Numbers put into a formula or an expression. With nothing said about what the letters are, there is no telling
    if (!wrongAt && base.vars.size) {
      const fewer = [...line.vars].every(v => base.vars.has(v)) && line.vars.size < base.vars.size, A = trees(base), B = trees(line), put = {};
      if (fewer && A.length === B.length && A.every((t, i) => plugged(t, B[i], put)) && Object.entries(put).every(([v, x]) => !q.known[v] || near(value(q.known[v], {}), x))) { again(); return say({ is: 'start' }); }
      const busy = B.some(t => signsIn(t) > 1);
      if (fewer && line.alts && base.vars.size > 1 && (busy || !line.alts.flat().every(isAnswer))) { again(); return say({ is: 'start' }); }
      if (line.expr && fewer && (busy ? !named(base, line, text) : !line.vars.size && !named(base, line, text))) { again(); return say({ is: 'start' }); }
      // Nothing in common: a² + 2ab + b² with a = x + 1 goes back to being about x
      if (line.vars.size && ![...line.vars].some(v => base.vars.has(v))) { again(); return say({ is: 'start' }); }
      // f with no rule: there is no knowing what it does
      if (/(?<![a-z])[fgh](?:\^\(?-1\)?)?'*\(/.test(text) && !Object.keys(about.defs).length) { again(); return say({ is: 'unsure' }); }
      const a_ = line.alts?.length === 1 && one(line);
      if (a_ && isAnswer(a_) && base.vars.size > 1) { q.given.push(line); prev = line; return say({ is: 'start' }); } // e = 10, with too little said to check it
    }
    // A long line carried over: 2x(x + 7) then + 3(x + 7)
    const next = lines[i + 1]?.trim();
    if (!wrongAt && next && /^[+\-−–×]/.test(next)) for (let n = 1, whole_ = (tail ? text.slice(1) : text); n < 4 && /^[+\-−–×]/.test(lines[i + n]?.trim() || ''); n++) {
      whole_ += lines[i + n].trim();
      const j = tryParse(whole_);
      if (j && !!j.expr === !!base.expr && compare(base, j).is === 'same') { carry = { line: j, left: n }; return out.push({ is: 'start' }); }
    }
    // … or carried over from a line there was no telling about
    if (!wrongAt && /^[+×]/.test(text) && !(REL.test(text) && REL.test(prev.text))) { const j = tryParse(prev.said.replace(/^\s*=/, '') + text); if (j) { prev = base = j; q.seen.push(j); return out.push({ is: 'start' }); } }
    // Letters that have not come up before bring something new, so nothing above can say it is wrong. The same goes for i, which has i² = −1
    const old = new Set(q.seen.flatMap(p => [...p.vars]));
    if (!wrongAt && [...line.vars].some(v => !old.has(v)) && (line.expr ? line.vars.size > 1 : true)) { if (line.alts && base.alts) q.given.push(line); again(); return say({ is: 'start' }); }
    if (old.has('i') && /i/.test(line.text + base.text) && !q.seen.some(p => one(p)?.l[1] === 'i')) { again(); return say({ is: 'unsure' }); }
    if (!wrongAt) {
      const L = one(line);
      // A letter that has not come up before is being given a meaning. It cannot disagree with anything yet
      if (L && L.l[0] === 'var' && !varsOf(L.r).has(L.l[1]) && !q.seen.some(p => p.vars.has(L.l[1]))) {
        const from = one(prev), same = from && varsOf(L.r).size && sameExpr(from.r, L.r);
        again(); return say({ is: same ? 'ok' : 'start' });
      }
      if (roughly(base, line) || (prev !== base && roughly(prev, line))) { again(); return say({ is: 'start' }); }
      // 9/45 × 100, then 20%
      if (line.expr && /%\s*$/.test(text) && /[×*x]\s*100(?!\d)/.test(prev.said)) { const n = tryParse(text.replace(/%\s*$/, '').replace(/^=/, '')); if (n?.expr && base.expr && (sameExpr(base.expr, n.expr) || roundedFrom(base, n))) { prev = base = n; return say({ is: 'ok' }); } }
      // 12m² by hand has no gap, but when m is nowhere else it is metres
      const bare_ = text.replace(/(?<=\d)\s*[mgslh](?:\^\(?[23]\)?|[²³])?\s*$/, ''), unit = bare_ !== text && (text.slice(bare_.length).match(/[mgslh]/) || [])[0];
      if (unit && !q.seen.some(p => p.vars.has(unit))) { const n = tryParse(tail ? bare_.slice(1) : bare_); if (n && (compare(base, n).is === 'same' || roundedFrom(base, n, q.lengths))) { prev = n; return say({ is: 'ok' }); } }
      // One right answer out of two, rounded: x = 4.56
      if (line.alts?.every(alt => alt.length === 1 && isAnswer(alt[0]) && written(alt[0].r)) && base.alts && base.vars.size === 1 && isEq(base)) {
        const v = [...base.vars][0], roots = uniq(base.alts.flat().flatMap(e => switches(e, v, {}))).filter(x => holds(base, { [v]: x })), got = line.alts.map(([e]) => written(e.r));
        if (line.alts.every(([e]) => e.l[1] === v) && got.every(w => roots.some(x => fair(x, w)))) {
          prev = line;
          const e = one(base), lost = roots.filter(x => !got.some(w => fair(x, w)));
          return say(e && e.l[0] === 'var' && varsOf(e.r).has(v) ? { is: 'ok' } : { is: 'note', kind: 'lost', v, lost }); // x = √(5x − 2) is solved by going round and round to one answer
        }
      }
    }
    // x = 0.777, then 9x = 7: the first line was cut short, so there is no telling
    const short = line.vars.size === 1 && one(line), v_ = [...line.vars][0], rootOf = e => switches(e, v_, {})[0];
    if (short && [base, ...q.seen].map(one).some(e => {
      if (!e || e.op !== '=' || e.r[0] !== 'num' || !(e.r[2] > 1) || varsOf(e.l).size !== 1 || !varsOf(e.l).has(v_)) return false;
      if (!(e === one(base) && isAnswer(e)) && !/(\d{1,3}?)\1+$/.test(e.r[1].toFixed(e.r[2]).split('.')[1])) return false; // 82.8282 was cut short; 82.25 was not
      return Math.abs(rootOf(short) - rootOf(e)) <= Math.abs(rootOf({ ...e, r: N(e.r[1] + 10 ** -e.r[2]) }) - rootOf(e)) * 1.001;
    })) { prev = line; return say({ is: 'unsure' }); }
    const known = fix?.kind === 'flip' || fix?.kind === 'edge' ? null : named(base, line, tail ? text.slice(1) : text);
    // Several letters, not a slip anyone would make, and not one sign away from right: it is another fact, not a wrong step
    const alone_ = one(line), e = one(base), subject = alone_ && e && alone_.l[0] === 'var' && !varsOf(alone_.r).has(alone_.l[1]) && [...line.vars].every(v => base.vars.has(v)) && line.vars.size === base.vars.size;
    const mine = digits(line), theirs = digits(base), other = !mine.length !== !theirs.length || mine.some(d => !theirs.includes(d) && !q.seen.some(p => digits(p).includes(d)));
    if (!wrongAt && !known && !fix && line.alts && base.alts && line.vars.size > 1 && (!subject || other)) { q.given.push(line); prev = line; return say({ is: 'start' }); }
    q.setup = false;
    wrong(known?.kind ?? kindOf(base, fix, line), fix && (tail ? '=' : '') + fix.text, { known: known?.why }, fix);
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
      // Only negative ones missing? It may be a length, so that waits until it is asked to check
      out[z] = last.lost.every(x => others.some(p => holds(p, { [last.v]: x }))) ? { is: 'ok' } : { is: 'note', kind: 'lost', maybe: last.lost.length > 0 && last.lost.every(x => x < 0) };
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

// Does the second line say the same as the first? Plain numbers count when the point is to help the reader
function follows(a, b, numbers = false) {
  const p = tryParse(a), q = tryParse(b);
  return !!p && !!q && (numbers || p.vars.size > 0) && compare(p, q).is === 'same';
}

// 3 × 4 = 12: a sum that is right all by itself
function isTrue(text) {
  const p = tryParse(text);
  return !!p?.alts && isFact(p) && holds(p, {});
}

if (typeof module !== 'undefined') module.exports = { mark, review, follows, across, explain, isTrue, isMaths };
