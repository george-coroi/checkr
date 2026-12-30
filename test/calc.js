// A simple scientific calculator, like the ones on phones and maths sites, that also keeps fractions, roots and π exact.
// makeCalc() is the calculator itself (keys in, screen out) and knows nothing about the page.

const makeCalc = (() => {
  const fail = m => { throw Object.assign(Error(m), { calc: true }); };

  // ---------- exact numbers: a sum of (fraction × √r), all times a power of π ----------
  // {k: power of π, t: [[r, n, d], ...]}, with n and d as BigInt. null means "only known as a decimal".
  const gcd = (a, b) => { a = a < 0n ? -a : a; while (b) [a, b] = [b, a % b]; return a; };
  const big = n => (n < 0n ? -n : n) > 10n ** 40n;
  function tidy(k, terms) {
    const m = new Map();
    for (const [r, n, d] of terms) { const [p, q] = m.get(r) || [0n, 1n]; m.set(r, [p * d + n * q, q * d]); }
    const t = [];
    for (let [r, [n, d]] of m) {
      if (!n) continue;
      if (d < 0n) { n = -n; d = -d; }
      const g = gcd(n, d); n /= g; d /= g;
      if (big(n) || big(d)) return null;
      t.push([r, n, d]);
    }
    return t.length > 2 ? null : { k: t.length ? k : 0, t };
  }
  const rat = (n, d = 1n) => tidy(0, [[1, BigInt(n), BigInt(d)]]);
  const isRat = x => !!x && !x.k && x.t.every(t => t[0] === 1);
  const ratOf = x => x.t.length ? [x.t[0][1], x.t[0][2]] : [0n, 1n];
  const isInt = x => isRat(x) && ratOf(x)[1] === 1n;
  const size = x => x.t.reduce((s, [r, n, d]) => s + ratio(n, d) * Math.sqrt(r), 0) * Math.PI ** x.k;
  const ratio = (n, d) => { const a = Number(n), b = Number(d); return isFinite(a) && isFinite(b) ? a / b : Number(n * 10n ** 20n / d) / 1e20; };
  function xAdd(a, b, s = 1n) {
    if (!a || !b) return null;
    if (a.k !== b.k && a.t.length && b.t.length) return null;
    return tidy(a.t.length ? a.k : b.k, [...a.t, ...b.t.map(([r, n, d]) => [r, n * s, d])]);
  }
  function pull(r) { // √r = out × √left
    let out = 1;
    for (let p = 2; p * p <= r; p++) while (r % (p * p) === 0) { r /= p * p; out *= p; }
    return [out, r];
  }
  function xMul(a, b) {
    if (!a || !b) return null;
    const t = [];
    for (const [r, n, d] of a.t) for (const [q, m, e] of b.t) {
      if (r * q > 1e10) return null;
      const [out, left] = pull(r * q);
      t.push([left, n * m * BigInt(out), d * e]);
    }
    return tidy(a.k + b.k, t);
  }
  function xInv(a) {
    if (!a || !a.t.length) return null;
    if (a.t.length === 1) { const [r, n, d] = a.t[0]; return tidy(-a.k, [[r, d, n * BigInt(r)]]); }
    const [p, q] = a.t, flip = { k: 0, t: [p, [q[0], -q[1], q[2]]] };
    return xMul({ k: -a.k, t: flip.t }, xInv(xMul({ k: 0, t: a.t }, flip)));
  }
  function xSqrt(a) {
    if (!isRat(a)) return null;
    const [n, d] = ratOf(a), nd = n * d;
    if (nd < 0n || nd > 10n ** 12n) return null;
    const [out, left] = pull(Number(nd));
    return n ? tidy(0, [[left, BigInt(out), d]]) : a;
  }

  // ---------- values: {f: decimal, x: exact or null} ----------
  const val = (f, x = null) => {
    if (x) f = size(x);
    if (!isFinite(f) || Math.abs(f) >= 1e100) fail('Not possible');
    if (Math.abs(f) < 1e-99) f = 0;
    if (!x && Number.isInteger(f) && Math.abs(f) < 1e15) x = rat(f);
    return { f, x };
  };
  const int = n => val(n, rat(n));
  const add = (a, b) => val(a.f + b.f, xAdd(a.x, b.x));
  const sub = (a, b) => val(snap(a.f - b.f, a.f), xAdd(a.x, b.x, -1n));
  const snap = (d, a) => Math.abs(d) < 1e-14 * Math.abs(a) ? 0 : d; // 0.1 + 0.2 - 0.3 is nought
  const mul = (a, b) => val(a.f * b.f, xMul(a.x, b.x));
  const div = (a, b) => b.f === 0 ? fail('Not possible') : val(a.f / b.f, xMul(a.x, xInv(b.x)));
  const neg = a => mul(a, int(-1));
  const whole = v => Number.isInteger(v.f) || Math.abs(v.f - Math.round(v.f)) < 1e-11 ? Math.round(v.f) : null;
  function root(n, a) {
    const k = whole(n);
    if (n.f === 0) fail('Not possible');
    if (k === 2) return a.f < 0 ? fail('Not possible') : val(Math.sqrt(a.f), xSqrt(a.x));
    if (a.f < 0 && (k === null || k % 2 === 0)) fail('Not possible');
    const f = Math.sign(a.f) * Math.abs(a.f) ** (1 / n.f);
    if (k > 0 && isRat(a.x)) { // cube root of 27/8 is exactly 3/2
      const [p, q] = ratOf(a.x), P = BigInt(Math.round(Math.sign(a.f) * Math.abs(Number(p)) ** (1 / k))), Q = BigInt(Math.round(Number(q) ** (1 / k)));
      if (k < 200 && P ** BigInt(k) === p && Q ** BigInt(k) === q) return val(0, tidy(0, [[1, P, Q]]));
    }
    return val(f);
  }
  function pow(a, b) {
    const k = whole(b);
    if (a.f === 0 && b.f <= 0) fail('Not possible');
    if (k !== null && Math.abs(k) <= 200 && a.x) {
      let x = rat(1);
      for (let i = 0; i < Math.abs(k) && x; i++) x = xMul(x, a.x);
      if (k < 0) x = xInv(x);
      return val(a.f ** k, x);
    }
    if (isRat(b.x)) {
      const [n, d] = ratOf(b.x);
      if (d > 1n && d < 100n && n < 100n && n > -100n) return pow(root(val(Number(d)), a), val(Number(n)));
    }
    if (a.f < 0 && k === null) fail('Not possible');
    return val(a.f ** b.f);
  }
  function factorial(v) {
    const n = whole(v);
    if (n === null || n < 0 || n > 69) fail('Not possible');
    let f = 1; for (let i = 2; i <= n; i++) f *= i;
    return val(f);
  }
  // ---------- angles ----------
  const surd = (...t) => ({ k: 0, t: t.map(([r, n, d]) => [r, BigInt(n), BigInt(d)]) });
  const SIN = { 0: rat(0), 15: surd([6, 1, 4], [2, -1, 4]), 30: rat(1, 2), 45: surd([2, 1, 2]), 60: surd([3, 1, 2]), 75: surd([6, 1, 4], [2, 1, 4]), 90: rat(1) };
  const toDeg = (v, unit) => unit === 'Degree' ? v : v.x && v.x.k === 1 ? val(0, xMul(v.x, { k: -1, t: [[1, 180n, 1n]] })) : val(v.f * 180 / Math.PI);
  const fromDeg = (v, unit) => unit === 'Degree' ? v : mul(v, val(0, { k: 1, t: [[1, 1n, 180n]] }));
  function sine(v, unit, shift = 0) {
    const d = toDeg(v, unit);
    if (Math.abs(d.f) >= 9e9) fail('Not possible');
    const a = ((d.f + shift) % 360 + 360) % 360, near = Math.round(a / 15) * 15;
    if (Math.abs(a - near) < 1e-9) { // the angles with exact answers
      const n = near % 360, x = SIN[n % 180 > 90 ? 180 - n % 180 : n % 180];
      return val(0, n >= 180 ? xMul(x, rat(-1)) : x);
    }
    return val(Math.sin((shift ? 90 - d.f : d.f) * Math.PI / 180));
  }
  function arc(f, name, unit) {
    const d = { sin: Math.asin, cos: Math.acos, tan: Math.atan }[name](f) * 180 / Math.PI, near = Math.round(d / 15) * 15;
    if (isNaN(d)) fail('Not possible');
    return fromDeg(Math.abs(d - near) < 1e-11 ? int(near) : val(d), unit);
  }

  // ---------- what is on the input line ----------
  // A row is {k: [token, ...], p: the template it sits in}. A token is a string, or a template {t, s: [rows], p: its row}.
  const row = (p = null) => ({ k: [], p });
  const SLOTS = { frac: 2, sqrt: 1, cbrt: 1, root: 2, pow: 1, ten: 1, exp: 1, sci: 1, abs: 1 };
  const template = t => { const n = { t, s: [], p: null }; for (let i = 0; i < SLOTS[t]; i++) n.s.push(row(n)); return n; };
  const FUNCS = ['sin(', 'cos(', 'tan(', 'sin⁻¹(', 'cos⁻¹(', 'tan⁻¹(', 'log(', 'ln('];

  function evaluate(r, st) {
    const k = r.k;
    let i = 0;
    const syntax = () => fail('Check what you typed');
    const sub_ = s => s.k.length ? evaluate(s, st) : syntax();
    const digit = c => typeof c === 'string' && /^[\d.]$/.test(c);
    const starts = c => c !== undefined && (typeof c !== 'string' ? !['pow', 'sci'].includes(c.t) : digit(c) || FUNCS.includes(c) || ['(', 'π', 'e', 'Ans', 'M', 'Rand'].includes(c));
    // 80 + 15% adds 15% of the 80, as phones do
    const part = a => { const from = i, b = prod(); return i - from > 1 && k[i - 1] === '%' && k.slice(from, i - 1).every(digit) ? mul(a, b) : b; };
    const sum = () => { let a = prod(); while (k[i] === '+' || k[i] === '−') a = k[i++] === '+' ? add(a, part(a)) : sub(a, part(a)); return a; };
    const prod = () => { let a = impl(); while (k[i] === '×' || k[i] === '÷') a = k[i++] === '×' ? mul(a, impl()) : div(a, impl()); return a; };
    const impl = () => { let a = sign(); while (starts(k[i])) a = mul(a, post()); return a; };
    const sign = () => { if (k[i] === '−') { i++; return neg(sign()); } if (k[i] === '+') { i++; return sign(); } return post(); };
    const post = () => {
      let a = prim();
      for (;;) {
        const c = k[i];
        if (c === '²' || c === '³') { i++; a = pow(a, int(c === '²' ? 2 : 3)); }
        else if (c === '⁻¹') { i++; a = div(int(1), a); }
        else if (c === '!') { i++; a = factorial(a); }
        else if (c === '%') { i++; a = div(a, int(100)); }
        else if (c?.t === 'pow') { i++; a = pow(a, sub_(c.s[0])); }
        else if (c?.t === 'sci') { i++; a = mul(a, pow(int(10), sub_(c.s[0]))); }
        else return a;
      }
    };
    const number = () => {
      let s = '';
      while (digit(k[i])) s += k[i++];
      if (s.split('.').length > 2 || s === '.') syntax();
      const [w, d = ''] = s.split('.');
      const v = rat(BigInt((w + d) || '0'), 10n ** BigInt(d.length));
      return val(Number(s) || 0, v);
    };
    const prim = () => {
      const c = k[i];
      if (c === undefined) syntax();
      if (digit(c)) return number();
      i++;
      const inside = () => { const a = sum(); if (k[i] === ')') i++; else if (i < k.length) syntax(); return a; };
      if (c === '(') return inside();
      if (c === 'π') return val(0, { k: 1, t: [[1, 1n, 1n]] });
      if (c === 'e') return val(Math.E);
      if (c === 'Ans') return st.ans;
      if (c === 'Rand') return val(0, rat(Math.floor(Math.random() * 1000), 1000));
      if (c === 'M') return st.m;
      if (FUNCS.includes(c)) return call(c.slice(0, -1), inside());
      if (typeof c === 'string') syntax();
      const s = c.s;
      switch (c.t) {
        case 'frac': return div(sub_(s[0]), sub_(s[1]));
        case 'sqrt': return root(int(2), sub_(s[0]));
        case 'cbrt': return root(int(3), sub_(s[0]));
        case 'root': return root(sub_(s[0]), sub_(s[1]));
        case 'ten': return pow(int(10), sub_(s[0]));
        case 'exp': return pow(val(Math.E), sub_(s[0]));
        case 'abs': { const a = sub_(s[0]); return a.f < 0 ? neg(a) : a; }
      }
      syntax();
    };
    const near = f => Math.abs(f - Math.round(f)) < 1e-12 ? int(Math.round(f)) : val(f);
    const call = (name, p) => {
      const u = st.angle;
      switch (name) {
        case 'sin': return sine(p, u);
        case 'cos': return sine(p, u, 90);
        case 'tan': { const c = sine(p, u, 90); return Math.abs(c.f) < 1e-14 ? fail('Not possible') : c.x ? div(sine(p, u), c) : val(Math.tan(toDeg(p, u).f * Math.PI / 180)); }
        case 'log': case 'ln': return p.f <= 0 ? fail('Not possible') : near(Math[name === 'ln' ? 'log' : 'log10'](p.f));
        default: return arc(p.f, name.slice(0, 3), u);
      }
    };
    const v = sum();
    if (i < k.length) syntax();
    return v;
  }

  // ---------- drawing, as MathML ----------
  const mo = s => `<mo stretchy="false" lspace="0" rspace="0">${s}</mo>`, op = s => `<mo lspace=".22em" rspace=".22em">${s}</mo>`, mn = s => `<mn>${s}</mn>`;
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const CURSOR = '<mspace class="cur" width="2px" height=".85em" depth=".2em"></mspace>', BOX = '<mi mathvariant="normal" class="box">□</mi>';
  function draw(r, cur) {
    const out = [];
    const base = () => { let c = ''; if (out.at(-1) === CURSOR) c = out.pop(); return `<mrow>${out.pop() || BOX}${c}</mrow>`; };
    const inner = s => s.k.length || cur?.r === s ? draw(s, cur) : BOX;
    r.k.forEach((c, i) => {
      if (cur?.r === r && cur.i === i) out.push(CURSOR);
      if (typeof c === 'string') {
        if (/^[\d.]$/.test(c)) { const p = out.at(-1); if (p?.startsWith('<mn>')) out[out.length - 1] = p.replace('</mn>', c + '</mn>'); else out.push(mn(c)); }
        else if ('²³'.includes(c)) out.push(`<msup>${base()}${mn(c === '²' ? 2 : 3)}</msup>`);
        else if (c === '⁻¹') out.push(`<msup>${base()}<mrow>${mo('−')}${mn(1)}</mrow></msup>`);
        else if ('+−×÷'.includes(c)) out.push(op(c));
        else if (/^(sin|cos|tan)⁻¹\($/.test(c)) out.push(`<msup><mi mathvariant="normal">${c.slice(0, -3)}</mi><mrow>${mo('−')}${mn(1)}</mrow></msup>${mo('(')}`);
        else if (c === 'e') out.push(`<mi>${c}</mi>`);
        else out.push(c === 'M' || c === 'Ans' || c === 'Rand' ? `<mi mathvariant="normal">${c}</mi>` : mo(c));
        return;
      }
      const s = c.s.map(inner), g = x => `<mrow>${x}</mrow>`;
      out.push({
        frac: () => `<mfrac>${g(s[0])}${g(s[1])}</mfrac>`,
        sqrt: () => `<msqrt>${s[0]}</msqrt>`, cbrt: () => `<mroot>${g(s[0])}${mn(3)}</mroot>`, root: () => `<mroot>${g(s[1])}${g(s[0])}</mroot>`,
        pow: () => `<msup>${base()}${g(s[0])}</msup>`, sci: () => `${op('×')}<msup>${mn(10)}${g(s[0])}</msup>`,
        ten: () => `<msup>${mn(10)}${g(s[0])}</msup>`, exp: () => `<msup><mi>e</mi>${g(s[0])}</msup>`,
        abs: () => `<mrow>${mo('|')}${s[0]}${mo('|')}</mrow>`,
      }[c.t]());
    });
    if (cur?.r === r && cur.i === r.k.length) out.push(CURSOR);
    return out.join('');
  }

  // ---------- showing answers ----------
  const sciText = (m, e) => `${mn(m.replace('-', '−'))}${op('×')}<msup>${mn(10)}<mrow>${mn(String(e).replace('-', '−'))}</mrow></msup>`;
  function decimal(f) {
    if (f === 0) return mn('0');
    const n = Number(f.toPrecision(10)), a = Math.abs(n);
    if (a >= 1e10 || a < 1e-6) { const [m, e] = n.toExponential().split('e'); return sciText(m, +e); }
    let s = a.toFixed(Math.min(20, Math.max(0, 9 - Math.floor(Math.log10(a)))));
    if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return mn((n < 0 ? '−' : '') + s);
  }
  function exactText(x) {
    if (!x || x.k < 0 || x.k > 1) return null;
    if (!x.t.length) return mn(0);
    const pi = x.k ? '<mi mathvariant="normal">π</mi>' : '';
    const D = x.t.reduce((d, t) => d * t[2] / gcd(d, t[2]), 1n);
    const top = x.t.map(([r, n, d]) => [r, n * D / d]).sort((a, b) => (b[0] === 1) - (a[0] === 1) || (a[1] < 0n) - (b[1] < 0n) || b[0] - a[0]);
    const digits = top.reduce((s, t) => s + String(t[1]).replace('-', '').length + (t[0] > 1 ? String(t[0]).length : 0), 0) + (D > 1n ? String(D).length + 1 : 0);
    if (digits > (D === 1n && isRat(x) ? 10 : isRat(x) ? 11 : 12)) return null;
    const one = ([r, n], first) => {
      const a = n < 0n ? -n : n, body = (r > 1 ? `<msqrt>${mn(r)}</msqrt>` : '');
      return (n < 0n ? (first ? mo('−') : op('−')) : first ? '' : op('+')) + (a === 1n && (body || pi) ? '' : mn(a)) + body;
    };
    const minus = top.length === 1 && top[0][1] < 0n;
    if (minus) top[0][1] = -top[0][1];
    let body = top.map((t, i) => one(t, !i)).join('');
    if (pi) body = top.length > 1 ? `${mo('(')}${body}${mo(')')}${pi}` : body + pi;
    return `<mrow>${minus ? mo('−') : ''}${D > 1n ? `<mfrac><mrow>${body}</mrow>${mn(D)}</mfrac>` : body}</mrow>`;
  }

  // ---------- the machine ----------
  return function (saved = {}) {
    const wrap = v => ({ f: v.f, x: v.x && { k: v.x.k, t: v.x.t.map(t => t.map(String)) } });
    const open = v => val(v.f, v.x && { k: v.x.k, t: v.x.t.map(([r, n, d]) => [+r, BigInt(n), BigInt(d)]) });
    const st = { ans: int(0), m: int(0), angle: saved.set?.angle === 'Radian' ? 'Radian' : 'Degree' };
    try { if (saved.ans) st.ans = open(saved.ans); if (saved.vars?.M) st.m = open(saved.vars.M); } catch { /* start fresh */ }

    let main = row(), cur = { r: main, i: 0 }, done = null, error = '';
    const fresh = () => { main = row(); cur = { r: main, i: 0 }; done = null; error = ''; };

    // Typing after an answer: a sign carries on from Ans, anything else starts again
    function ready(c) {
      if (error) { error = ''; return; }
      if (!done) return;
      fresh();
      if (['+', '−', '×', '÷', '²', '³', '⁻¹', '!', '%', 'pow', 'sci', 'frac'].includes(c)) { main.k.push('Ans'); cur.i = 1; }
    }
    function put(c) { ready(c); cur.r.k.splice(cur.i++, 0, c); }
    // Where the thing just before the cursor starts: a number, a bracket, or a template with its power
    function before() {
      const k = cur.r.k;
      let i = cur.i;
      const one = () => {
        while (i && (['²', '³', '⁻¹', '!', '%'].includes(k[i - 1]) || k[i - 1]?.t === 'pow')) i--;
        const c = k[i - 1];
        if (c === undefined) return;
        if (/^[\d.]$/.test(c)) while (i && typeof k[i - 1] === 'string' && /^[\d.]$/.test(k[i - 1])) i--;
        else if (c === ')') { let n = 0; do { i--; if (k[i] === ')') n++; else if (typeof k[i] === 'string' && k[i].endsWith('(')) n--; } while (n && i); }
        else if (typeof c !== 'string' || ['π', 'e', 'Ans', 'M', 'Rand'].includes(c)) i--;
      };
      let was;
      do { was = i; one(); } while (i < was && i && !['+', '−', '×', '÷'].includes(k[i - 1]) && !(typeof k[i - 1] === 'string' && k[i - 1].endsWith('(')));
      return i;
    }
    function tpl(t) {
      ready(t);
      const n = template(t), r = cur.r;
      n.p = r;
      let slot = 0;
      if (t === 'frac') { // what is already there becomes the top
        const i = before();
        if (i < cur.i) { n.s[0].k = r.k.splice(i, cur.i - i); for (const c of n.s[0].k) if (typeof c !== 'string') c.p = n.s[0]; cur.i = i; slot = 1; }
      }
      r.k.splice(cur.i, 0, n);
      cur = { r: n.s[slot], i: 0 };
    }
    function move(d) {
      if (done || error) { if (done) cur = d === 'left' ? { r: main, i: main.k.length } : { r: main, i: 0 }; error = ''; done = null; return; }
      const { r, i } = cur, p = r.p;
      if (d === 'right') {
        if (i < r.k.length) { const c = r.k[i]; cur = typeof c === 'string' ? { r, i: i + 1 } : { r: c.s[0], i: 0 }; }
        else if (p) { const n = p.s[p.s.indexOf(r) + 1]; cur = n ? { r: n, i: 0 } : { r: p.p, i: p.p.k.indexOf(p) + 1 }; }
        else cur = { r, i: 0 };
      } else if (i) { const c = r.k[i - 1]; cur = typeof c === 'string' ? { r, i: i - 1 } : { r: c.s.at(-1), i: c.s.at(-1).k.length }; }
      else if (p) { const n = p.s[p.s.indexOf(r) - 1]; cur = n ? { r: n, i: n.k.length } : { r: p.p, i: p.p.k.indexOf(p) }; }
      else cur = { r, i: r.k.length };
    }
    function del() {
      if (done) { done = null; cur = { r: main, i: main.k.length }; }
      if (error) { error = ''; return; }
      const { r, i } = cur;
      if (i) {
        const c = r.k[i - 1];
        if (typeof c !== 'string' && c.s.some(s => s.k.length)) { cur = { r: c.s.at(-1), i: c.s.at(-1).k.length }; return; }
        r.k.splice(i - 1, 1); cur.i--;
      } else if (r.p) { // at the front of a template: take the template away and keep what is in it
        const t = r.p, q = t.p, n = q.k.indexOf(t), all = t.s.flatMap(s => s.k), lead = t.s.slice(0, t.s.indexOf(r)).reduce((s, x) => s + x.k.length, 0);
        for (const c of all) if (typeof c !== 'string') c.p = q;
        q.k.splice(n, 1, ...all); cur = { r: q, i: n + lead };
      }
    }

    // An answer is shown exactly if it can be; swap changes it to a decimal and back
    function equals() {
      if (error) { error = ''; return; }
      if (done || !main.k.length) return;
      const v = evaluate(main, st), exact = exactText(v.x);
      st.ans = v;
      done = { v, exact, decimal: decimal(v.f), as: exact ? 'exact' : 'decimal' };
      if (exact && isInt(v.x)) done.decimal = null;
    }
    const memory = f => { equals(); if (done) st.m = f(st.m, done.v); };

    const t = c => () => tpl(c), p = c => () => put(c);
    const KEYS = {
      mc: () => { st.m = int(0); }, mplus: () => memory(add), mminus: () => memory(sub), mr: p('M'), rand: p('Rand'), abs: t('abs'),
      lb: p('('), rb: p(')'), sq: p('²'), cube: p('³'), pow: t('pow'), frac: t('frac'),
      inv: p('⁻¹'), sqrt: t('sqrt'), cbrt: t('cbrt'), root: t('root'), fact: p('!'), sci: t('sci'),
      sin: p('sin('), cos: p('cos('), tan: p('tan('), ln: p('ln('), log: p('log('), e: p('e'),
      asin: p('sin⁻¹('), acos: p('cos⁻¹('), atan: p('tan⁻¹('), exp: t('exp'), ten: t('ten'), pi: p('π'),
      ac: fresh, del, percent: p('%'), div: p('÷'), mul: p('×'), sub: p('−'), add: p('+'), dot: p('.'), ans: p('Ans'), eq: equals,
      left: () => move('left'), right: () => move('right'),
      angle: () => { st.angle = st.angle === 'Degree' ? 'Radian' : 'Degree'; if (done) { done = null; equals(); } },
      swap: () => { if (done?.exact && done.decimal) done.as = done.as === 'exact' ? 'decimal' : 'exact'; },
    };
    for (const d of '0123456789') KEYS[d] = p(d);

    function press(key) {
      try { KEYS[key](); } catch (e) {
        if (!e.calc && !(e instanceof RangeError)) throw e;
        done = null; error = e.calc ? e.message : 'Not possible';
      }
    }
    const screen = () => ({ angle: st.angle, memory: st.m.f !== 0, empty: !main.k.length, input: draw(main, done || error ? null : cur), output: done ? done[done.as] : '', error,
      swap: done?.exact && done.decimal ? (done.as === 'exact' ? 'Decimal' : 'Exact') : '' });
    return { press, screen, save: () => ({ set: { angle: st.angle }, ans: wrap(st.ans), vars: { M: wrap(st.m) } }) };
  };
})();

if (typeof module !== 'undefined') module.exports = { makeCalc };
