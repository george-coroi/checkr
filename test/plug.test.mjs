// Run: node plug.test.mjs   Known numbers put into a formula, in the order questions really come: numbers, formula, sum, answer
import engine from './engine.js';
const { mark, review, explain } = engine, says = L => mark(L).map(m => m.is).join(' ');
let bad = 0; const is = (name, got, want) => { if (got !== want) { bad++; console.log('FAILED', name, '| got', got, '| wanted', want); } };
is('sequence', says(['u₁ = 2', 'u₂ = 8u₁ + 8', 'u₂ = 8 × 2 + 8', 'u₂ = 24']), 'start start ok ok');
is('sequence, slip putting in', says(['u₁ = 2', 'u₂ = 8u₁ + 8', 'u₂ = 8 × 2 + 18']), 'start start wrong');
is('sequence, straight to the answer', says(['u₁ = 2', 'u₂ = 8u₁ + 8', 'u₂ = 24']), 'start start ok');
is('sequence, two steps on', says(['u₁ = 3', 'u₂ = 2u₁ + 1', 'u₂ = 7', 'u₃ = 2u₂ + 1', 'u₃ = 15']), 'start start ok start ok');
is('suvat', says(['u = 5, a = 3, t = 4', 'v = u + at', 'v = 5 + 3 × 4', 'v = 17']), 'start start ok ok');
is('suvat, slip', says(['u = 5, a = 3, t = 4', 'v = u + at', 'v = 5 + 3 × 5']), 'start start wrong');
is('on separate lines', says(['m = 4', 'a = 2.5', 'F = ma', 'F = 10']), 'start start start ok');
is('on separate lines, slip', says(['m = 4', 'a = 2.5', 'F = ma', 'F = 12']), 'start start start wrong');
is('rounded to one place', says(['r = 5', 'A = πr²', 'A = 78.5']), 'start start ok');
is('rounded to two figures', says(['r = 5', 'A = πr²', 'A = 79']), 'start start ok');
is('not that round', says(['r = 5', 'A = πr²', 'A = 70']), 'start start wrong');
is('a letter with two values is not one number', says(['x = 2 or x = 3', 'y = 4x + 1', 'y = 9']).includes('wrong'), false);
is('numbers not given: nothing to check', says(['F = ma', 'F = 2 × 3', 'F = 6']), 'start start ok');
is('the hint does not give the answer', /24/.test(explain(['u₁ = 2', 'u₂ = 8u₁ + 8', 'u₂ = 26'], 2) || '24'), false);
is('the hint says which way', explain(['u₁ = 2', 'u₂ = 8u₁ + 8', 'u₂ = 26'], 2), 'Put u₁ = 2 into u₂ = 8u₁ + 8. This line comes to 26, which is too big.');
// Rounding a long answer to a whole number is fair; a short one does not need it
for (const [a, b, want] of [['V = π × 3² × 11', 'V = 311', 'ok'], ['V = π × 3² × 11', 'V = 312', 'wrong'], ['A = π × 5²', 'A = 79', 'ok'], ['A = π × 5²', 'A = 78', 'wrong'], ['x = √150', 'x = 12', 'ok'], ['x = √150', 'x = 13', 'wrong'], ['x = 125/4', 'x = 31.25', 'ok'], ['x = 125/4', 'x = 31', 'wrong'], ['x = 1000/7', 'x = 143', 'ok'], ['x = 1000/7', 'x = 142', 'wrong'], ['x = 64/4', 'x = 15', 'wrong']]) is(`rounding ${a} to ${b}`, says([a, b]).split(' ').at(-1), want);
// Hundreds of formula questions with random numbers: right working is never accused and gets its ticks; one wrong number is found
let z = 7; const r = (a, b) => { z = (Math.imul(z, 48271) >>> 0) % 2147483647; return a + z % (b - a + 1); };
const F = [[['u', 'a', 't'], 'v = u + at', p => p.u + p.a * p.t, p => `${p.u} + ${p.a} × ${p.t}`], [['u', 't', 'a'], 's = ut + 1/2at²', p => p.u * p.t + p.a * p.t ** 2 / 2, p => `${p.u} × ${p.t} + 1/2 × ${p.a} × ${p.t}²`], [['m', 'v'], 'E = 1/2mv²', p => p.m * p.v ** 2 / 2, p => `1/2 × ${p.m} × ${p.v}²`],
  [['a', 'b', 'h'], 'A = 1/2(a + b)h', p => (p.a + p.b) * p.h / 2, p => `1/2(${p.a} + ${p.b}) × ${p.h}`], [['m', 'V'], 'd = m/V', p => p.m / p.V, p => `${p.m}/${p.V}`], [['r', 'h'], 'V = πr²h', p => Math.PI * p.r ** 2 * p.h, p => `π × ${p.r}² × ${p.h}`], [['x'], 'y = 3x² − 5x + 2', p => 3 * p.x ** 2 - 5 * p.x + 2, p => `3 × ${p.x}² − 5 × ${p.x} + 2`], [['a', 'd', 'n'], 'T = a + (n − 1)d', p => p.a + (p.n - 1) * p.d, p => `${p.a} + (${p.n} − 1) × ${p.d}`]];
let accused = 0, ticks = 0, missed = 0, n = 0;
for (let i = 0; i < 400; i++) {
  const [vs, rule, f, sum] = F[i % F.length], p = Object.fromEntries(vs.map(v => [v, r(2, 15)])), ans = f(p), name = rule[0], shown = Number.isInteger(ans * 100) ? +ans.toFixed(2) : +ans.toFixed(1);
  const given = i % 3 ? [vs.map(v => `${v} = ${p[v]}`).join(', ')] : vs.map(v => `${v} = ${p[v]}`), right = [...given, rule, `${name} = ${sum(p)}`, `${name} = ${shown}`], m = review(right).map(x => x.is), k = mark(right).map(x => x.is);
  n++; if (m.includes('wrong') || m.includes('note')) { accused++; if (accused < 4) console.log('accused', right.join(' ; '), m.join(' ')); }
  ticks += k.slice(-2).filter(x => x === 'ok').length;
  const off = shown + Math.max(1, Math.round(Math.abs(shown) * 0.2)), slip = [...given, rule, `${name} = ${off}`];
  if (mark(slip).at(-1).is !== 'wrong') { missed++; if (missed < 4) console.log('missed', slip.join(' ; '), says(slip)); }
}
is('right working accused', accused, 0); is('slips missed', missed, 0); if (ticks < 2 * n * 0.98) { bad++; console.log('FAILED ticks', ticks, 'of', 2 * n); }
console.log(bad ? `${bad} FAILED` : `plug: ok, ${n} formula questions`); process.exit(bad ? 1 : 0);
