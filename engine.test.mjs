// Run: node follow-through/engine.test.mjs
import engine from './engine.js';
const { mark, review } = engine;
let bad = 0;
const t = (lines, want, fix) => {
  const m = mark(lines), got = m.map(x => x.is).join(' ');
  const f = m.find(x => x.fix)?.fix;
  const ok = got === want && (fix === undefined || (f ?? null) === fix);
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', lines.join(' | '), '->', got, f ? `[${f}]` : '', m.map(x => x.kind).filter(Boolean).join(' / '));
  if (!ok) console.log('     wanted', want, fix ?? '');
};
// linear
t(['2x+3=7', '2x=4', 'x=2'], 'start ok ok');
t(['2x + 3 = 7', '2x = 10', 'x = 5'], 'start wrong carried', '2x = 4');
t(['2x + 3 = 7', '2x = 10', 'x = 2'], 'start wrong ok');
t(['5x-2=3x+8', '2x=6'], 'start wrong', '2x=10');
t(['3(x+2)=12', '3x+2=12'], 'start wrong', '3x+6=12');
t(['x/3=4', 'x=4/3'], 'start wrong', 'x=4×3');
t(['3x=10', 'x=3.33'], 'start ok');
t(['3x=10', 'x=3.34'], 'start wrong');
t(['3x=10', 'x=10/3'], 'start ok');
t(['4 - x = 9', 'x = 5'], 'start wrong', 'x = -5');
// expressions
t(['3(x+2)+x', '3x+6+x', '= 4x+6'], 'start ok ok');
t(['3(x-2)', '3x+6'], 'start wrong', '3x-6');
t(['(x+3)²', 'x²+9'], 'start wrong', 'x^2 + 6x + 9');
t(['(x+3)^2', 'x^2+6x+9'], 'start ok');
t(['2x³ × 3x²', '6x⁶'], 'start wrong', '6x⁵');
t(['√12', '2√3'], 'start ok');
t(['√50', '2√5'], 'start wrong');
t(['3/4 + 1/6 = 11/12'], 'start');
t(['3/4 + 1/6 = 4/10'], 'wrong');
t(['3/4+1/6', '= 9/12+2/12', '= 11/12'], 'start ok ok');
t(['sin(30)', '0.5'], 'start ok');
// quadratics
t(['x²-5x+6=0', '(x-2)(x+3)=0'], 'start wrong', '(x-2)(x-3)=0');
t(['x²-5x+6=0', '(x-2)(x-3)=0', 'x=2 or x=3'], 'start ok ok');
t(['x²-5x+6=0', '(x-2)(x-3)=0', 'x-2=0', 'x=2', 'x-3=0', 'x=3'], 'start ok note note note note');
t(['x²-5x+6=0', 'x = -2 or -3'], 'start wrong', 'x = 2 or x = 3');
t(['x²-5x+6=0', 'x = 2 and x = 3'], 'start ok');
t(['x²<9', 'x > -3 and x < 3'], 'start ok');
t(['2x − 3 = 7', '2x = 4'], 'start wrong', '2x = 10');
t(['2x+y=7', 'x-y=2'], 'start start');
t(['Solve the equation', '2x = 4', 'x = 2'], 'unread start ok');
t(['x²=9', 'x=3'], 'start note');
t(['x²=9', 'x=±3'], 'start ok');
t(['x²=5x', 'x=5'], 'start note');
t(['x²+6x+9=0', '(x+3)²=0', 'x=-3'], 'start ok ok');
t(['x²+4x-1=0', '(x+2)²-5=0', 'x=-2±√5'], 'start ok ok');
t(['2x²+3x-1=0', 'x=(-3±√(9+8))/4', 'x=0.28 or x=-1.78'], 'start ok ok');
t(['√(x+3)=x-3', 'x+3=x²-6x+9', 'x=1 or x=6', 'x=6'], 'start ok note ok'); // squaring is fine; keeping the extra answer is not
t(['x³-6x²+11x-6=0', 'x=1 or x=2 or x=3'], 'start ok');
t(['1/x + 1/(x+1) = 1', 'x+1+x=x(x+1)', 'x²-x-1=0'], 'start ok ok');
// inequalities
t(['-2x<6', 'x<-3'], 'start wrong', 'x>-3');
t(['2x+3<=7', 'x<=2'], 'start ok');
t(['1<2x+1<5', '0<2x<4', '0<x<2'], 'start ok ok');
t(['x²<9', '-3<x<3'], 'start ok');
t(['x²>9', 'x<-3 or x>3'], 'start ok');
t(['2x<6', 'x≤3'], 'start wrong', 'x<3');
// formulae
t(['A=πr²', 'A/π=r²', 'r=√(A/π)'], 'start ok ok');
t(['v=u+at', 'v-u=at', 't=(v-u)/a'], 'start ok ok');
t(['v=u+at', 't=(v+u)/a'], 'start wrong', 't=(v-u)/a');
t(['v²=u²+2as', 'v=√(u²+2as)'], 'start ok');
t(['y=2x+3', 'x=(y-3)/2'], 'start ok');
t(['y=2x+3', 'x=y/2-3'], 'start wrong');
// housekeeping
t(['2x+3=7', '', '5x=10'], 'start blank start');
t(['2x+3=7', '2x='], 'start unread');
t(['2x+3=7', '2x=4', '$$'], 'start ok unread');
t([''], 'blank');
t(['x+1=x', '1=0'], 'start wrong');
t(['sin(x)=0.5', 'x=30'], 'start ok');
// After a question: one nudge on the first slip, or one tick on the answer
const v = (lines, want) => {
  const got = review(lines).map(x => x.is + (x.kind ? ':' + x.kind : '')).join(' ');
  if (got !== want) { bad++; console.log('FAIL review', lines.join(' | '), '->', got, ' wanted', want); }
};
v(['2x+3=7', '2x=4', 'x=2'], 'start start ok');
v(['2x+3=7', '2x=10', 'x=5'], 'start wrong:sign start');
v(['3(x+2)=18', '3x+2=18', '3x=16'], 'start wrong:bracket start');
v(['5-2(x-3)=1', '5-2x-6=1'], 'start wrong:bracket');
v(['(x+4)²-3', 'x²+16-3', 'x²+13'], 'start wrong:square start');
v(['x²-x-6=0', '(x+3)(x-2)=0'], 'start wrong:factor');
v(['3-2x>9', '-2x>6', 'x>-3'], 'start start wrong:inequality');
v(['4x=2', 'x=2'], 'start wrong:sides');
v(['x/2+3=7', 'x+3=14'], 'start wrong:sides');
v(['x/3+x/4=7', '2x/7=7'], 'start wrong:fraction');
v(['3x²×2x³', '6x⁶'], 'start wrong:power');
v(['4x+4+2x-6', '6x+2'], 'start wrong:sign');
v(['x²=9', 'x=3'], 'start note:lost');
v(['x²-5x+6=0', '(x-2)(x-3)=0', 'x-2=0', 'x=2', 'x-3=0', 'x=3'], 'start start start start start ok');
v(['2x+3=7', '2x=4', '', '3x=9', '3x=8'], 'start ok blank start wrong:sides');
v(['2x+y=7', 'x-y=2'], 'start start');
v(['2x=4'], 'start');

// Correct working must never be marked wrong: 2,000 made-up questions
let falseAlarms = 0;
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), nz = () => R(1, 12) * (Math.random() < .5 ? -1 : 1);
const p = n => n < 0 ? `-${-n}` : `+${n}`;
for (let i = 0; i < 1000; i++) {
  const a = nz(), b = nz(), c = nz(), x = R(-12, 12), r = nz(), s = nz();
  for (const q of [
    [`${a}(x${p(b)})${p(c)}=${a * (x + b) + c}`, `${a}x${p(a * b)}${p(c)}=${a * (x + b) + c}`, `${a}x=${a * x}`, `x=${x}`],
    [`x²${p(-(r + s))}x${p(r * s)}=0`, `(x${p(-r)})(x${p(-s)})=0`, `x=${r} or x=${s}`],
  ]) if (mark(q).some(m => !['start', 'ok'].includes(m.is))) { falseAlarms++; console.log('FALSE ALARM', q, mark(q)); }
}
if (falseAlarms) bad++;
// nothing hangs or throws on junk
for (const s of ['(((', '^', 'or', '=', '= =', 'x^x=2', '1/0', '√-1', '9^9^9^9', 'x'.repeat(300), 'x^99=1', '±', ',']) {
  const at = Date.now(); mark([s, s]); mark(['2x=4', s]); mark(['x+1', s]);
  if (Date.now() - at > 1000) { bad++; console.log('SLOW', s.slice(0, 20), Date.now() - at); }
}
// a wrong line must not freeze the page while it looks for a hint (these took 2 to 10 seconds)
for (const q of [['1=0.02x', 'x^2-y^2-x^3=0'], ['(1+x)(1-x)=1', 'x^3=y^3=1'], ['x=11^2', 'y^2=3((x-1)1×7^1)'], ['xy+x+y=71', 'x3+122=6x^2+35']]) {
  const at = Date.now(), m = mark(q);
  if (Date.now() - at > 400) { bad++; console.log('SLOW', q, Date.now() - at, m[1]); }
}
console.log(bad ? `${bad} FAILED` : 'all passed');
process.exit(bad ? 1 : 0);
