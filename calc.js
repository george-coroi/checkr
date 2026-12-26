// A scientific calculator with the keys of a Casio fx-83GTX, worked out from its published user guide.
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

  // ---------- values: {f: decimal, x: exact or null, s: true when in degrees, minutes and seconds} ----------
  const val = (f, x = null, s = false) => {
    if (x) f = size(x);
    if (!isFinite(f) || Math.abs(f) >= 1e100) fail('Math ERROR');
    if (Math.abs(f) < 1e-99) f = 0;
    if (!x && Number.isInteger(f) && Math.abs(f) < 1e15) x = rat(f);
    return { f, x, s };
  };
  const int = n => val(n, rat(n));
  const add = (a, b) => val(a.f + b.f, xAdd(a.x, b.x), a.s || b.s);
  const sub = (a, b) => val(snap(a.f - b.f, a.f), xAdd(a.x, b.x, -1n), a.s || b.s);
  const snap = (d, a) => Math.abs(d) < 1e-14 * Math.abs(a) ? 0 : d; // 0.1 + 0.2 - 0.3 is nought
  const mul = (a, b) => val(a.f * b.f, xMul(a.x, b.x), a.s !== b.s);
  const div = (a, b) => b.f === 0 ? fail('Math ERROR') : val(a.f / b.f, xMul(a.x, xInv(b.x)), a.s && !b.s);
  const neg = a => mul(a, int(-1));
  const whole = v => Number.isInteger(v.f) || Math.abs(v.f - Math.round(v.f)) < 1e-11 ? Math.round(v.f) : null;
  function root(n, a) {
    const k = whole(n);
    if (n.f === 0) fail('Math ERROR');
    if (k === 2) return a.f < 0 ? fail('Math ERROR') : val(Math.sqrt(a.f), xSqrt(a.x));
    if (a.f < 0 && (k === null || k % 2 === 0)) fail('Math ERROR');
    const f = Math.sign(a.f) * Math.abs(a.f) ** (1 / n.f);
    if (k > 0 && isRat(a.x)) { // cube root of 27/8 is exactly 3/2
      const [p, q] = ratOf(a.x), P = BigInt(Math.round(Math.sign(a.f) * Math.abs(Number(p)) ** (1 / k))), Q = BigInt(Math.round(Number(q) ** (1 / k)));
      if (k < 200 && P ** BigInt(k) === p && Q ** BigInt(k) === q) return val(0, tidy(0, [[1, P, Q]]));
    }
    return val(f);
  }
  function pow(a, b) {
    const k = whole(b);
    if (a.f === 0 && b.f <= 0) fail('Math ERROR');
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
    if (a.f < 0 && k === null) fail('Math ERROR');
    return val(a.f ** b.f);
  }
  function factorial(v) {
    const n = whole(v);
    if (n === null || n < 0 || n > 69) fail('Math ERROR');
    let f = 1; for (let i = 2; i <= n; i++) f *= i;
    return val(f);
  }
  function choose(a, b, order) {
    const n = whole(a), r = whole(b);
    if (n === null || r === null || r < 0 || r > n || n >= 1e10) fail('Math ERROR');
    let f = 1;
    for (let i = 0; i < (order ? r : Math.min(r, n - r)); i++) { f = f * (n - i) / (order ? 1 : i + 1); if (f > 1e100) fail('Math ERROR'); }
    return val(Math.round(f) < 2 ** 53 ? Math.round(f) : f);
  }

  // ---------- angles ----------
  const surd = (...t) => ({ k: 0, t: t.map(([r, n, d]) => [r, BigInt(n), BigInt(d)]) });
  const SIN = { 0: rat(0), 15: surd([6, 1, 4], [2, -1, 4]), 30: rat(1, 2), 45: surd([2, 1, 2]), 60: surd([3, 1, 2]), 75: surd([6, 1, 4], [2, 1, 4]), 90: rat(1) };
  const PER = { Degree: 180, Radian: Math.PI, Gradian: 200 };
  function toDeg(v, unit) {
    if (unit === 'Degree') return v;
    if (unit === 'Radian') return v.x && v.x.k === 1 ? val(0, xMul(v.x, { k: -1, t: [[1, 180n, 1n]] })) : val(v.f * 180 / Math.PI);
    return mul(v, val(0.9, rat(9, 10)));
  }
  const fromDeg = (v, unit) => unit === 'Degree' ? v : unit === 'Radian' ? mul(v, val(0, { k: 1, t: [[1, 1n, 180n]] })) : mul(v, val(0, rat(10, 9)));
  function sine(v, unit, shift = 0) {
    const d = toDeg(v, unit);
    if (Math.abs(d.f) >= 9e9) fail('Math ERROR');
    const a = ((d.f + shift) % 360 + 360) % 360, near = Math.round(a / 15) * 15;
    if (Math.abs(a - near) < 1e-9) { // the angles with exact answers
      const n = near % 360, x = SIN[n % 180 > 90 ? 180 - n % 180 : n % 180];
      return val(0, n >= 180 ? xMul(x, rat(-1)) : x);
    }
    return val(Math.sin((shift ? 90 - d.f : d.f) * Math.PI / 180));
  }
  function arc(f, name, unit) {
    const d = { sin: Math.asin, cos: Math.acos, tan: Math.atan }[name](f) * 180 / Math.PI, near = Math.round(d / 15) * 15;
    if (isNaN(d)) fail('Math ERROR');
    return fromDeg(Math.abs(d - near) < 1e-11 ? int(near) : val(d), unit);
  }

  // ---------- what is on the input line ----------
  // A row is {k: [token, ...], p: the template it sits in}. A token is a string, or a template {t, s: [rows], p: its row}.
  const row = (p = null) => ({ k: [], p });
  const SLOTS = { frac: 2, mixed: 3, sqrt: 1, cbrt: 1, root: 2, pow: 1, ten: 1, exp: 1, sci: 1, logb: 2, abs: 1, rec: 1 };
  const template = t => { const n = { t, s: [], p: null }; for (let i = 0; i < SLOTS[t]; i++) n.s.push(row(n)); return n; };
  const freeze = r => r.k.map(c => typeof c === 'string' ? c : { t: c.t, s: c.s.map(freeze) });
  function thaw(list, p = null) {
    const r = row(p);
    r.k = list.map(c => { if (typeof c === 'string') return c; const n = { t: c.t, s: [], p: r }; n.s = c.s.map(s => thaw(s, n)); return n; });
    return r;
  }
  const FUNCS = ['sin', 'cos', 'tan', 'sin⁻¹', 'cos⁻¹', 'tan⁻¹', 'sinh', 'cosh', 'tanh', 'sinh⁻¹', 'cosh⁻¹', 'tanh⁻¹', 'log', 'ln', 'Pol', 'Rec', 'Rnd', 'RanInt', '√', '∛', 'Abs'].map(f => f + '(');
  const VARS = ['A', 'B', 'C', 'D', 'E', 'F', 'M', 'x', 'y'];

  function evaluate(r, st) {
    const k = r.k;
    let i = 0;
    const syntax = () => fail('Syntax ERROR');
    const sub_ = s => s.k.length ? evaluate(s, st) : syntax();
    const digit = c => typeof c === 'string' && /^[\d.]$/.test(c);
    const starts = c => c !== undefined && (typeof c !== 'string' ? !['pow', 'sci', 'rec'].includes(c.t) : digit(c) || FUNCS.includes(c) || VARS.includes(c) || ['(', 'π', 'e', 'Ans', 'Ran#'].includes(c));
    const sum = () => { let a = prod(); while (k[i] === '+' || k[i] === '−') a = k[i++] === '+' ? add(a, prod()) : sub(a, prod()); return a; };
    const prod = () => { let a = comb(); while (k[i] === '×' || k[i] === '÷') a = k[i++] === '×' ? mul(a, comb()) : div(a, comb()); return a; };
    const comb = () => { let a = impl(); while (k[i] === 'P' || k[i] === 'C ') { const order = k[i++] === 'P'; a = choose(a, impl(), order); } return a; };
    const impl = () => { let a = sign(); while (starts(k[i])) a = mul(a, post()); return a; };
    const sign = () => { if (k[i] === '⁻' || k[i] === '−') { i++; return neg(sign()); } if (k[i] === '+') { i++; return sign(); } return post(); };
    const post = () => {
      let a = prim();
      for (;;) {
        const c = k[i];
        if (c === '²' || c === '³') { i++; a = pow(a, int(c === '²' ? 2 : 3)); }
        else if (c === '⁻¹') { i++; a = div(int(1), a); }
        else if (c === '!') { i++; a = factorial(a); }
        else if (c === '%') { i++; a = div(a, int(100)); }
        else if (c === 'deg' || c === 'rad' || c === 'gra') { i++; a = fromDeg(toDeg(a, { deg: 'Degree', rad: 'Radian', gra: 'Gradian' }[c]), st.set.angle); }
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
      let v = rat(BigInt((w + d) || '0'), 10n ** BigInt(d.length));
      if (k[i]?.t === 'rec') { // 0.1(6): the recurring part goes over 99...90...0
        const p = k[i++].s[0].k;
        if (!s.includes('.') || !p.length || !p.every(c => /^\d$/.test(c))) syntax();
        v = xAdd(v, rat(BigInt(p.join('')), (10n ** BigInt(p.length) - 1n) * 10n ** BigInt(d.length)));
      }
      return val(Number(s) || 0, v);
    };
    const args = () => { const a = [sum()]; while (k[i] === ',') { i++; a.push(sum()); } if (k[i] === ')') i++; else if (i < k.length) syntax(); return a; };
    const prim = () => {
      const c = k[i];
      if (c === undefined) syntax();
      if (digit(c)) {
        let v = number();
        if (k[i] === '°') { // 2°30°15° means 2 degrees, 30 minutes, 15 seconds
          i++;
          for (const per of [60, 3600]) { if (!digit(k[i])) break; v = add(v, div(number(), int(per))); if (k[i] !== '°') syntax(); i++; }
          v = { ...v, s: true };
        }
        return v;
      }
      i++;
      if (c === '(') { const a = sum(); if (k[i] === ')') i++; else if (i < k.length) syntax(); return a; }
      if (c === 'π') return val(0, { k: 1, t: [[1, 1n, 1n]] });
      if (c === 'e') return val(Math.E);
      if (c === 'Ans') return st.ans;
      if (c === 'Ran#') return val(0, rat(Math.floor(Math.random() * 1000), 1000));
      if (VARS.includes(c)) return st.vars[c] || int(0);
      if (FUNCS.includes(c)) return call(c.slice(0, -1), args());
      if (typeof c === 'string') syntax();
      const s = c.s;
      switch (c.t) {
        case 'frac': return div(sub_(s[0]), sub_(s[1]));
        case 'mixed': { const w = sub_(s[0]), f = div(sub_(s[1]), sub_(s[2])); return w.f < 0 ? sub(w, f) : add(w, f); }
        case 'sqrt': return root(int(2), sub_(s[0]));
        case 'cbrt': return root(int(3), sub_(s[0]));
        case 'root': return root(sub_(s[0]), sub_(s[1]));
        case 'ten': return pow(int(10), sub_(s[0]));
        case 'exp': return pow(val(Math.E), sub_(s[0]));
        case 'logb': return log(sub_(s[1]), sub_(s[0]));
        case 'abs': { const a = sub_(s[0]); return a.f < 0 ? neg(a) : a; }
      }
      syntax();
    };
    const log = (a, b) => {
      if (a.f <= 0 || (b && (b.f <= 0 || b.f === 1))) fail('Math ERROR');
      const f = b ? Math.log(a.f) / Math.log(b.f) : Math.log10(a.f), n = Math.round(f);
      return Math.abs(f - n) < 1e-12 ? int(n) : val(f);
    };
    const call = (name, a) => {
      const two = ['Pol', 'Rec', 'RanInt'].includes(name);
      if (a.length !== (two ? 2 : 1) && !(name === 'log' && a.length === 2)) syntax();
      const [p, q] = a, u = st.set.angle;
      switch (name) {
        case 'sin': return sine(p, u);
        case 'cos': return sine(p, u, 90);
        case 'tan': { const c = sine(p, u, 90); return Math.abs(c.f) < 1e-14 ? fail('Math ERROR') : c.x ? div(sine(p, u), c) : val(Math.tan(toDeg(p, u).f * Math.PI / 180)); }
        case 'sin⁻¹': case 'cos⁻¹': case 'tan⁻¹': return arc(p.f, name.slice(0, 3), u);
        case 'sinh': case 'cosh': case 'tanh': return val(Math[name](p.f));
        case 'sinh⁻¹': case 'cosh⁻¹': case 'tanh⁻¹': return val(Math['a' + name.slice(0, 4)](p.f));
        case 'log': return a.length === 2 ? log(q, p) : log(p);
        case 'ln': { if (p.f <= 0) fail('Math ERROR'); const f = Math.log(p.f); return Math.abs(f - Math.round(f)) < 1e-13 ? int(Math.round(f)) : val(f); }
        case '√': return root(int(2), p);
        case '∛': return root(int(3), p);
        case 'Abs': return p.f < 0 ? neg(p) : p;
        case 'Rnd': return val(Number(p.f.toPrecision(10)));
        case 'RanInt': { const lo = whole(p), hi = whole(q); if (lo === null || hi === null || lo > hi) fail('Argument ERROR'); return int(lo + Math.floor(Math.random() * (hi - lo + 1))); }
        case 'Pol': { const r = root(int(2), add(mul(p, p), mul(q, q))), t = Math.atan2(q.f, p.f) * 180 / Math.PI, n = Math.round(t / 15) * 15; return pair(r, fromDeg(Math.abs(t - n) < 1e-11 ? int(n) : val(t), u), 'r', 'θ'); }
        case 'Rec': return pair(mul(p, sine(q, u, 90)), mul(p, sine(q, u)), 'x', 'y');
      }
    };
    const pair = (a, b, n, m) => { st.vars.x = a; st.vars.y = b; return { ...a, pair: [[n, a], [m, b]] }; };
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
        else if (c === '⁻') out.push(mo('−'));
        else if (c === 'P' || c === 'C ') out.push(op(`<b>${c.trim()}</b>`.replace(/<\/?b>/g, '')));
        else if (/^(sin|cos|tan)h?⁻¹\($/.test(c)) out.push(`<msup><mi mathvariant="normal">${c.slice(0, -3)}</mi><mrow>${mo('−')}${mn(1)}</mrow></msup>${mo('(')}`);
        else if (VARS.includes(c) || c === 'e') out.push(`<mi>${c}</mi>`);
        else out.push(c.length > 1 && !c.endsWith('(') ? `<mi mathvariant="normal">${{ deg: '°', rad: 'ʳ', gra: 'ᵍ' }[c] || c}</mi>` : mo(c));
        return;
      }
      const s = c.s.map(inner), g = x => `<mrow>${x}</mrow>`;
      out.push({
        frac: () => `<mfrac>${g(s[0])}${g(s[1])}</mfrac>`, mixed: () => `<mrow>${s[0]}<mfrac>${g(s[1])}${g(s[2])}</mfrac></mrow>`,
        sqrt: () => `<msqrt>${s[0]}</msqrt>`, cbrt: () => `<mroot>${g(s[0])}${mn(3)}</mroot>`, root: () => `<mroot>${g(s[1])}${g(s[0])}</mroot>`,
        pow: () => `<msup>${base()}${g(s[0])}</msup>`, sci: () => `${op('×')}<msup>${mn(10)}${g(s[0])}</msup>`,
        ten: () => `<msup>${mn(10)}${g(s[0])}</msup>`, exp: () => `<msup><mi>e</mi>${g(s[0])}</msup>`,
        logb: () => `<mrow><msub><mi mathvariant="normal">log</mi>${g(s[0])}</msub>${mo('(')}${s[1]}${mo(')')}</mrow>`,
        abs: () => `<mrow>${mo('|')}${s[0]}${mo('|')}</mrow>`, rec: () => `<mover>${g(s[0])}${mo('‾')}</mover>`,
      }[c.t]());
    });
    if (cur?.r === r && cur.i === r.k.length) out.push(CURSOR);
    return out.join('');
  }

  // ---------- showing answers ----------
  const sciText = (m, e) => `${mn(m.replace('-', '−'))}${op('×')}<msup>${mn(10)}<mrow>${mn(String(e).replace('-', '−'))}</mrow></msup>`;
  function decimal(f, fmt) {
    if (f === 0) return mn(fmt[0] === 'Fix' ? (0).toFixed(fmt[1]) : fmt[0] === 'Sci' ? '0' : '0');
    if (fmt[0] === 'Fix' && Math.abs(f) < 1e10) return mn((Math.sign(f) * Math.round(Number(Math.abs(f).toPrecision(15) + 'e' + fmt[1]) || Math.abs(f) * 10 ** fmt[1]) / 10 ** fmt[1]).toFixed(fmt[1]).replace('-', '−'));
    if (fmt[0] === 'Sci') { const [m, e] = f.toExponential((fmt[1] || 10) - 1).split('e'); return sciText(m, +e); }
    const n = Number(f.toPrecision(10)), a = Math.abs(n);
    if (a >= 1e10 || a < (fmt[1] === 1 ? 1e-2 : 1e-9)) { const [m, e] = n.toExponential().split('e'); return sciText(m, +e); }
    let s = a.toFixed(Math.min(20, Math.max(0, 9 - Math.floor(Math.log10(a)))));
    if (fmt[1] !== 1 && a < 1) s = a.toFixed(10); // Norm 2 fills the ten-digit screen
    if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return mn((n < 0 ? '−' : '') + s);
  }
  function exactText(x, mixed) {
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
    if (isRat(x) && mixed && D > 1n) {
      const n = top[0][1], a = n < 0n ? -n : n;
      if (a > D) return `<mrow>${n < 0n ? mo('−') : ''}${mn(a / D)}<mfrac>${mn(a % D)}${mn(D)}</mfrac></mrow>`;
    }
    const minus = top.length === 1 && top[0][1] < 0n;
    if (minus) top[0][1] = -top[0][1];
    let body = top.map((t, i) => one(t, !i)).join('');
    if (pi) body = top.length > 1 ? `${mo('(')}${body}${mo(')')}${pi}` : body + pi;
    return `<mrow>${minus ? mo('−') : ''}${D > 1n ? `<mfrac><mrow>${body}</mrow>${mn(D)}</mfrac>` : body}</mrow>`;
  }
  function recurring(x) {
    if (!isRat(x)) return null;
    let [n, d] = ratOf(x);
    const minus = n < 0n; if (minus) n = -n;
    let p = d; while (p % 2n === 0n) p /= 2n; while (p % 5n === 0n) p /= 5n;
    if (p === 1n || String(n).length + String(d).length > 11) return null;
    const seen = new Map(), out = [];
    let r = n % d;
    while (!seen.has(r) && out.length < 40) { seen.set(r, out.length); r *= 10n; out.push(r / d); r %= d; }
    if (!seen.has(r) || String(n / d).length + out.length > 14) return null;
    const a = seen.get(r);
    return `<mrow>${minus ? mo('−') : ''}${mn(`${n / d}.${out.slice(0, a).join('')}`)}<mover>${mn(out.slice(a).join(''))}${mo('‾')}</mover></mrow>`;
  }
  function sexagesimal(f) {
    let s = Math.round(Math.abs(f) * 360000) / 100;
    const d = Math.floor(s / 3600), m = Math.floor((s -= d * 3600) / 60);
    s = Math.round((s - m * 60) * 100) / 100;
    return mn(`${f < 0 ? '−' : ''}${d}°${m}′${s}″`);
  }
  function primes(f) {
    if (!Number.isInteger(f) || f < 1 || f >= 1e10) return null;
    const m = new Map();
    for (let p = 2; p * p <= f; p++) while (f % p === 0) { m.set(p, (m.get(p) || 0) + 1); f /= p; }
    if (f > 1 || !m.size) m.set(f, 1);
    return [...m].map(([p, e]) => e > 1 ? `<msup>${mn(p)}${mn(e)}</msup>` : mn(p)).join(op('×'));
  }

  // ---------- the machine ----------
  const START = { angle: 'Degree', fmt: ['Norm', 1], mixed: false, recur: true, dec: false };
  return function (saved = {}) {
    const st = { ans: int(0), vars: {}, set: { ...START, ...saved.set } };
    const wrap = v => ({ f: v.f, x: v.x && { k: v.x.k, t: v.x.t.map(t => t.map(String)) } });
    const open = v => val(v.f, v.x && { k: v.x.k, t: v.x.t.map(([r, n, d]) => [+r, BigInt(n), BigInt(d)]) });
    try { if (saved.ans) st.ans = open(saved.ans); for (const n in saved.vars) st.vars[n] = open(saved.vars[n]); } catch { /* start fresh */ }

    let main = row(), cur = { r: main, i: 0 }, shift = '', done = null, error = '', menu = null, undo = [], ins = false;
    let past = [], at = 0, mode = 'Calculate', job = null, note = '';

    const setLine = list => { main = thaw(list); cur = { r: main, i: main.k.length }; };
    const mark = () => { undo.push([freeze(main), path()]); if (undo.length > 50) undo.shift(); };
    const path = () => { const p = [cur.i]; for (let r = cur.r; r.p; r = r.p.p) p.unshift(r.p.p.k.indexOf(r.p), r.p.s.indexOf(r)); return p; };
    const follow = p => { let r = main; for (let i = 0; i < p.length - 1; i += 2) r = r.k[p[i]].s[p[i + 1]]; cur = { r, i: p.at(-1) }; };
    const fresh = () => { main = row(); cur = { r: main, i: 0 }; done = null; error = ''; undo = []; ins = false; };

    // Typing after an answer: a sign carries on from Ans, anything else starts again
    function ready(c) {
      note = '';
      if (error) { error = ''; return; }
      if (!done) return;
      done = null; at = past.length;
      if (job?.show) job.show = null;
      setLine([]);
      if (['+', '−', '×', '÷', '²', '³', '⁻¹', '!', '%', 'P', 'C ', '°', 'deg', 'rad', 'gra', 'pow', 'sci'].includes(c)) { main.k.push('Ans'); cur.i = 1; }
    }
    function put(c) { ready(c); mark(); cur.r.k.splice(cur.i++, 0, c); }
    // The whole thing just before the cursor: a number, a bracket, or a template with its power
    function before() {
      const k = cur.r.k;
      let i = cur.i;
      const one = () => {
        while (i && (['²', '³', '⁻¹', '!', '%'].includes(k[i - 1]) || ['pow', 'rec'].includes(k[i - 1]?.t))) i--;
        const c = k[i - 1];
        if (c === undefined) return;
        if (/^[\d.]$/.test(c)) while (i && typeof k[i - 1] === 'string' && /^[\d.]$/.test(k[i - 1])) i--;
        else if (c === ')') { let n = 0; do { i--; if (k[i] === ')') n++; else if (typeof k[i] === 'string' && k[i].endsWith('(')) n--; } while (n && i); }
        else if (typeof c !== 'string' || VARS.includes(c) || ['π', 'e', 'Ans'].includes(c)) i--;
      };
      let was;
      do { was = i; one(); } while (i < was && i && !['+', '−', '×', '÷', '⁻', '(', ',', '°'].includes(k[i - 1]) && !(typeof k[i - 1] === 'string' && k[i - 1].endsWith('(')));
      return i;
    }
    function tpl(t) {
      ready(t); mark();
      const n = template(t), r = cur.r;
      n.p = r;
      let slot = 0;
      const fill = list => { n.s[0].k = list; for (const c of list) if (typeof c !== 'string') c.p = n.s[0]; };
      if (ins) { // INS then a template wraps what follows the cursor
        ins = false;
        const c = r.k[cur.i];
        let j = cur.i;
        if (/^[\d.]$/.test(c)) while (typeof r.k[j] === 'string' && /^[\d.]$/.test(r.k[j])) j++; else if (c !== undefined) j++;
        fill(r.k.splice(cur.i, j - cur.i));
        r.k.splice(cur.i, 0, n);
        cur = { r: n.s[0], i: 0 };
        return;
      }
      if (t === 'frac') {
        const i = before();
        if (i < cur.i) { fill(r.k.splice(i, cur.i - i)); cur.i = i; slot = 1; }
      }
      r.k.splice(cur.i, 0, n);
      cur = { r: n.s[slot], i: 0 };
    }
    function move(d) {
      if (done || error) {
        if (d === 'up' || d === 'down') return look(d);
        const e = error; error = ''; done = null;
        if (!e) cur = d === 'left' ? { r: main, i: main.k.length } : { r: main, i: 0 };
        return;
      }
      const { r, i } = cur, p = r.p;
      if (d === 'right') {
        if (i < r.k.length) { const c = r.k[i]; cur = typeof c === 'string' ? { r, i: i + 1 } : { r: c.s[0], i: 0 }; }
        else if (p) { const n = p.s[p.s.indexOf(r) + 1]; cur = n ? { r: n, i: 0 } : { r: p.p, i: p.p.k.indexOf(p) + 1 }; }
        else cur = { r, i: 0 };
      } else if (d === 'left') {
        if (i) { const c = r.k[i - 1]; cur = typeof c === 'string' ? { r, i: i - 1 } : { r: c.s.at(-1), i: c.s.at(-1).k.length }; }
        else if (p) { const n = p.s[p.s.indexOf(r) - 1]; cur = n ? { r: n, i: n.k.length } : { r: p.p, i: p.p.k.indexOf(p) }; }
        else cur = { r, i: r.k.length };
      } else {
        for (let q = r; q.p; q = q.p.p) {
          const n = q.p.s.indexOf(q), t = q.p.t;
          const to = { frac: d === 'up' ? 0 : 1, mixed: d === 'up' ? 1 : 2, root: d === 'up' ? 0 : 1, logb: d === 'up' ? 1 : 0 }[t];
          if (to !== undefined && to !== n) { const s = q.p.s[to]; cur = { r: s, i: s.k.length }; return; }
          if (t === 'pow' && d === 'down') { cur = { r: q.p.p, i: q.p.p.k.indexOf(q.p) + 1 }; return; }
        }
        if (!main.k.length || at < past.length) look(d);
      }
    }
    // ▲ and ▼ step back and forward through earlier calculations
    function look(d) {
      if (mode !== 'Calculate') return;
      const n = at + (d === 'up' ? -1 : 1) - (done && at === past.length && d === 'up' ? 1 : 0);
      if (n < 0 || n >= past.length) return;
      at = n; error = ''; setLine(past[n].line); done = past[n].done;
    }
    function del() {
      if (done) { done = null; cur = { r: main, i: main.k.length }; }
      if (error) { error = ''; return; }
      mark();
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

    // Every way an answer can be shown; S⇔D steps through them
    function forms(v, approx) {
      const list = [];
      const ex = exactText(v.x, st.set.mixed), dec = decimal(v.f, st.set.fmt);
      if (ex) list.push(['exact', ex]);
      const rec = st.set.recur && recurring(v.x);
      if (rec) list.push(['recurring', rec]);
      if (!isInt(v.x) || st.set.fmt[0] !== 'Norm' || !ex) list.push(['decimal', dec]);
      const first = v.s ? -1 : st.set.fmt[0] !== 'Norm' && isInt(v.x) || approx || st.set.dec ? list.length - 1 : 0;
      return { v, list, i: Math.max(0, first), sexa: !!v.s, eng: null, fact: null };
    }
    function answer() {
      if (!main.k.length) return null;
      const v = evaluate(main, st);
      st.ans = val(v.f, v.x); // Ans keeps the number, not the way it was shown
      return v;
    }
    function equals(approx) {
      if (job) return job.next(approx);
      if (error) { error = ''; return; }
      const v = answer();
      if (!v) return;
      done = forms(v, approx);
      if (v.pair) done.pair = v.pair.map(([n, p]) => `<mrow><mi>${n}</mi>${op('=')}${st.set.dec || approx ? decimal(p.f, st.set.fmt) : exactText(p.x) || decimal(p.f, st.set.fmt)}</mrow>`);
      past.push({ line: freeze(main), done }); if (past.length > 40) past.shift();
      at = past.length;
    }
    function keep(name, sign) { // STO and M+
      const v = done ? done.v : answer();
      if (!v) return;
      const plain = val(v.f, v.x);
      st.vars[name] = sign ? (sign > 0 ? add : sub)(st.vars[name] || int(0), plain) : plain;
      if (!done) { done = forms(v); at = past.length; }
      note = sign ? (sign > 0 ? 'M+' : 'M−') : `→${name}`;
    }

    // ---------- the other modes ask for one thing at a time ----------
    function ask(steps, finish) { // steps: [[label, starting value], ...]
      const got = [];
      fresh();
      job = {
        label: steps[0][0],
        next() {
          if (job.show) { ask(steps, finish); return; }
          const [, first, isRule] = steps[got.length];
          if (isRule) { if (main.k.length) evaluate(main, st); got.push(main.k.length ? freeze(main) : null); }
          else got.push(main.k.length ? evaluate(main, st) : int(first));
          fresh();
          if (got.length < steps.length) { job.label = steps[got.length][0]; job.first = steps[got.length][2] ? null : steps[got.length][1]; }
          else job.show = finish(got);
        },
      };
      job.first = steps[0][2] ? null : steps[0][1];
    }
    const line = (n, v) => `<mrow><mi mathvariant="normal">${n}</mi>${op('=')}${exactText(v.x, st.set.mixed) || decimal(v.f, st.set.fmt)}</mrow>`;
    const plain = f => decimal(f, ['Norm', 2]);
    const MODES = {
      Calculate() { job = null; fresh(); },
      Statistics() {
        const data = [];
        fresh();
        const label = () => { job.label = `x${data.length + 1} =`; job.lines = data.length ? [`<mtext>${data.slice(-4).map((v, i) => `x${Math.max(0, data.length - 4) + i + 1} = ${String(Number(v.toPrecision(8))).replace('-', '−')}`).join('   ')}</mtext>`] : ['<mtext>Enter each value, then = on an empty line</mtext>']; };
        job = {
          next() {
            if (job.show) { job.show = null; return; }
            if (main.k.length) { data.push(evaluate(main, st).f); fresh(); return label(); }
            if (!data.length) return;
            const s = [...data].sort((a, b) => a - b), n = s.length, sum = s.reduce((a, b) => a + b, 0), sq = s.reduce((a, b) => a + b * b, 0), mean = sum / n;
            const dev = s.reduce((a, b) => a + (b - mean) ** 2, 0);
            // the calculator's quartiles are the medians of each half, leaving out the middle value
            const med = a => a.length ? (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2 : s[0], half = n >> 1;
            job.show = { lines: [['mean', mean], ['Σx', sum], ['Σx²', sq], ['σx', Math.sqrt(dev / n)], ...(n > 1 ? [['sx', Math.sqrt(dev / (n - 1))]] : []), ['n', n], ['min', s[0]], ['Q1', med(s.slice(0, half))], ['Med', med(s)], ['Q3', med(s.slice(n - half))], ['max', s[n - 1]]].map(([a, b]) => `<mrow><mi mathvariant="normal">${a}</mi>${op('=')}${plain(b)}</mrow>`) };
          },
          empty() { data.pop(); label(); },
        };
        label();
      },
      Table() {
        ask([['f(x) =', 0, true], ['g(x) =', 0, true], ['Start', 1], ['End', 5], ['Step', 1]], ([f, g, a, b, c]) => {
          const n = Math.floor((b.f - a.f) / c.f + 1e-9) + 1;
          if (!f || !(n >= 1) || c.f === 0) fail('Argument ERROR');
          if (n > (g ? 30 : 45)) fail('Range ERROR');
          const rows = [];
          for (let i = 0; i < n; i++) {
            const x = add(a, mul(c, int(i)));
            st.vars.x = x;
            rows.push([plain(x.f), ...[f, g].filter(Boolean).map(r => { try { return plain(evaluate(thaw(r), st).f); } catch { return '<mtext>ERROR</mtext>'; } })]);
          }
          return { head: ['x', 'f(x)', 'g(x)'].slice(0, g ? 3 : 2), rows };
        });
      },
      Ratio() {
        const go = left => () => ask([['A =', 1], ['B =', 1], [left ? 'D =' : 'C =', 1]], ([a, b, c]) => {
          if (!a.f || !b.f || !c.f) fail('Math ERROR');
          return { lines: [line('X', left ? div(mul(a, c), b) : div(mul(b, c), a))] };
        });
        menu = { title: 'Ratio', items: [['A : B = X : D', go(true)], ['A : B = C : X', go(false)]] };
      },
    };
    const setMode = m => { mode = m; menu = null; job = null; fresh(); MODES[m](); };

    const pick = (title, items) => { menu = { title, items }; };
    const choice = (title, key, opts) => () => pick(title, opts.map(([name, v]) => [name, () => { st.set[key] = v; if (done) done = forms(done.v); }, JSON.stringify(st.set[key]) === JSON.stringify(v)]));
    const places = kind => () => { pick(`${kind} 0 to 9`, []); menu.digit = n => { st.set.fmt = [kind, kind === 'Sci' && !n ? 10 : n]; if (done) done = forms(done.v); }; };
    const setup = () => pick('Setup', [
      ['Answers', choice('Answers', 'dec', [['Fractions and roots', false], ['Decimals', true]])],
      ['Angle Unit', choice('Angle Unit', 'angle', [['Degree', 'Degree'], ['Radian', 'Radian'], ['Gradian', 'Gradian']])],
      ['Number Format', () => pick('Number Format', [['Fix', places('Fix')], ['Sci', places('Sci')], ['Norm 1', () => { st.set.fmt = ['Norm', 1]; }, st.set.fmt[0] + st.set.fmt[1] === 'Norm1'], ['Norm 2', () => { st.set.fmt = ['Norm', 2]; }, st.set.fmt[0] + st.set.fmt[1] === 'Norm2']])],
      ['Fraction Result', choice('Fraction Result', 'mixed', [['Mixed', true], ['Improper', false]])],
      ['Recurring Dec', choice('Recurring Dec', 'recur', [['On', true], ['Off', false]])],
    ]);
    const options = () => pick('Options', [
      ['Hyperbolic Func', () => pick('Hyperbolic', ['sinh', 'cosh', 'tanh', 'sinh⁻¹', 'cosh⁻¹', 'tanh⁻¹'].map(f => [f, () => put(f + '(')]))],
      ['Angle Unit', () => pick('Angle Unit', [['°', () => put('deg')], ['ʳ', () => put('rad')], ['ᵍ', () => put('gra')]])],
    ]);
    const recall = () => pick('Recall', VARS.map(v => [`${v} = ${(st.vars[v] ? String(Number(st.vars[v].f.toPrecision(10))) : '0').replace('-', '−')}`, () => put(v)]));
    const reset = () => pick('Reset?', [['Setup', () => { st.set = { ...START }; }], ['Memory', () => { st.vars = {}; st.ans = int(0); }], ['Everything', () => { st.set = { ...START }; st.vars = {}; st.ans = int(0); past = []; at = 0; setMode('Calculate'); }]]);

    const eng = d => {
      if (!done) return;
      const f = done.v.f;
      if (!f) return;
      const e0 = Math.floor(Math.log10(Math.abs(f)) / 3 + 1e-12) * 3;
      if (done.eng === null) done.eng = d > 0 ? e0 : e0 + 3; else done.eng += d > 0 ? -3 : 3;
    };
    // main key, SHIFT, ALPHA
    const t = c => () => tpl(c), p = c => () => put(c);
    const VAR = { neg: 'A', dms: 'B', inv: 'C', sin: 'D', cos: 'E', tan: 'F', mplus: 'M', rb: 'x', sd: 'y' };
    const KEYS = {
      optn: [options], abs: [t('abs')], cube: [p('³')], logb: [t('logb')],
      frac: [t('frac'), t('mixed')], sqrt: [t('sqrt'), t('cbrt')], sq: [p('²'), t('rec')], pow: [t('pow'), t('root')], log: [p('log('), t('ten')], ln: [p('ln('), t('exp')],
      neg: [p('⁻')],
      dms: [() => { if (done) { done.sexa = !done.sexa; done.eng = done.fact = null; } else put('°'); }, () => { if (done) { const f = primes(done.v.f); if (f) done.fact = done.fact ? null : f; } }],
      inv: [p('⁻¹'), p('!')], sin: [p('sin('), p('sin⁻¹(')], cos: [p('cos('), p('cos⁻¹(')], tan: [p('tan('), p('tan⁻¹(')],
      sto: [() => { shift = 'STO'; }, recall], store: [() => pick('Store in', VARS.map(v => [v, () => keep(v)]))], eng: [() => eng(1), () => eng(-1)], lb: [p('(')], rb: [p(')'), p(',')],
      sd: [() => { if (done) { if (done.sexa || done.fact || done.eng !== null) done.sexa = false, done.fact = done.eng = null; else done.i = (done.i + 1) % done.list.length; } },
        () => { if (done) { st.set.mixed = !st.set.mixed; const i = done.i; done = forms(done.v); done.i = Math.min(i, done.list.length - 1); } }],
      mplus: [() => keep('M', 1), () => keep('M', -1)],
      9: [p('9'), reset], 0: [p('0'), p('Rnd(')], dot: [p('.'), p('Ran#'), p('RanInt(')], exp: [t('sci'), p('π'), p('e')], ans: [p('Ans'), p('%')],
      mul: [p('×'), p('P')], div: [p('÷'), p('C ')], add: [p('+'), p('Pol(')], sub: [p('−'), p('Rec(')],
      del: [() => { if (job?.empty && !main.k.length && !job.show) job.empty(); else del(); }, () => { ins = true; }, () => { const u = undo.pop(); if (u) { done = null; error = ''; main = thaw(u[0]); follow(u[1]); } }],
      ac: [() => { menu = null; if (job?.show) job.show = null; fresh(); at = past.length; }],
      on: [() => { menu = null; fresh(); at = past.length; }],
      menu: [() => pick('Menu', Object.keys(MODES).map(m => [m, () => setMode(m), m === mode])), setup],
      eq: [() => equals(false), () => equals(true)],
      left: [() => move('left')], right: [() => move('right')], up: [() => move('up')], down: [() => move('down')],
    };
    for (const d of '12345678') KEYS[d] = [p(d)];

    function press(key) {
      const held = shift;
      if (key === 'shift' || key === 'alpha') { const w = key.toUpperCase(); shift = shift === w ? '' : w; return; }
      shift = '';
      try {
        if (held === 'STO') { if (VAR[key]) keep(VAR[key]); return; }
        if (menu) {
          if (key === 'ac' || key === 'on' || key === 'left' || key === 'menu') { menu = null; return; }
          const n = /^\d$/.test(key) ? +key : null;
          if (menu.digit) { if (n !== null) { const m = menu; menu = null; m.digit(n); } return; }
          if (n && menu.items[n - 1]) choose_(n - 1);
          return;
        }
        if (held === 'ALPHA') {
          if (VAR[key] && !KEYS[key][2]) return put(VAR[key]);
          return KEYS[key][2]?.();
        }
        KEYS[key][held === 'SHIFT' ? 1 : 0]?.();
      } catch (e) {
        if (!e.calc && !(e instanceof RangeError)) throw e;
        done = null; error = e.calc ? e.message : 'Math ERROR';
      }
    }
    function choose_(i) { const m = menu; menu = null; m.items[i][1](); }

    function screen() {
      const flags = [{ SHIFT: 'S', ALPHA: 'A', STO: 'STO' }[shift], st.vars.M?.f ? 'M' : '', { Degree: 'D', Radian: 'R', Gradian: 'G' }[st.set.angle], st.set.fmt[0] === 'Norm' ? '' : st.set.fmt[0].toUpperCase(), ins ? 'INS' : '', mode === 'Calculate' ? '' : mode, note].filter(Boolean);
      if (menu) return { flags, menu: { title: menu.title, items: menu.items.map(m => [m[0], !!m[2]]) } };
      let out = '';
      if (done) out = done.pair ? done.pair.join('<mspace width=".8em"></mspace>') : done.fact ? done.fact : done.eng !== null ? sciText(String(Number((done.v.f / 10 ** done.eng).toPrecision(10))), done.eng) : done.sexa ? sexagesimal(done.v.f) : done.list[done.i][1];
      const show = job?.show;
      return { flags, next: done && !done.pair && done.list.length > 1 ? done.list[done.sexa || done.fact || done.eng !== null ? done.i : (done.i + 1) % done.list.length][0] : '', label: show ? '' : job?.label || '', input: show ? '' : draw(main, done || error ? null : cur), hint: job && !show && !main.k.length && job.first != null ? String(job.first) : '',
        output: error ? '' : out, error, table: show?.rows ? show : null, lines: show?.lines || (show ? null : job?.lines) || null };
    }
    return { press, choose(i) { try { if (menu?.items[i]) choose_(i); } catch (e) { error = e.message; } }, screen, get mode() { return mode; },
      save: () => ({ set: st.set, ans: wrap(st.ans), vars: Object.fromEntries(Object.entries(st.vars).map(([n, v]) => [n, wrap(v)])) }) };
  };
})();

if (typeof module !== 'undefined') module.exports = { makeCalc };
