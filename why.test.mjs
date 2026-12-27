// Run: node why.test.mjs   Real mistakes students make: is the right one named, and is the answer ever given away?
import fs from 'node:fs';
const code = ['engine.js', 'why.js'].map(f => fs.readFileSync(new URL(f, import.meta.url), 'utf8').replace(/if \(typeof module[^\n]*/, '')).join('\n');
const { mark, explain, review } = new Function(`${code}\nreturn { mark, explain, review };`)();
let bad = 0, n = 0;
const said = q => { const i = mark(q).findIndex(m => m.is === 'wrong' || m.is === 'note'); return i < 0 ? null : [mark(q)[i].kind, explain(q, i) || '']; };

// [working, kind of slip, what the explanation has to mention]
const SLIPS = [
  [['47^2', '47+2'], 'power', /47 \+ 2/], [['11^2', '22'], 'power', /11 × 2/], [['12^2', '122'], 'power', /on the end/], [['5^-2', '-25'], 'power', /1 over/], [['16^0', '0'], 'power', /power of 0/],
  [['8^(2/3)', '16/3'], 'power', /multiplied by 2\/3/], [['2^3×2^4', '2^12'], 'power', /multiplied the powers/], [['2^3×2^4', '4^7'], 'power', /stays as 2/], [['(2x)^3', '2x^3'], 'power', /whole bracket/], [['a×4', 'a^4'], 'power', /4 lots of a/],
  [['3+6÷2+1', '5.5'], 'order', /left to right/], [['18÷2+2×2', '3'], 'order', /did the \+ first/], [['8-7+10×3', '-29'], 'order', /\+ before the −/],
  [['3×(-5)', '15'], 'negative', /negative/], [['(-8)-(-5)', '-13'], 'negative', /two minuses/], [['(-11)+7', '-18'], 'negative', /kept the minus/], [['5-9', '4'], 'negative', /sign/],
  [['0.32×0.8', '2.56'], 'decimal', /too big/], [['0.8+0.15', '0.23'], 'decimal', /Line up/], [['3.06÷100', '0.036'], 'decimal', /zero/], [['0.2×0.8', '0.28'], 'decimal', /side by side/],
  [['4%', '1/4'], 'percent', /out of 100/], [['0.07', '0.7%'], 'percent', /multiply by 100/], [['23%', '23'], 'percent', /% sign off/], [['15%', '0.15%'], 'percent', /out of 100/],
  [['3/4+1/2', '4/6'], 'fraction', /added the bottoms/], [['1/6÷3', '1/2'], 'fraction', /bigger/], [['2÷1/5', '1/10'], 'fraction', /flipped the wrong one/], [['1/2×3', '3/6'], 'fraction', /same size/], [['4 2/3', '42/3'], 'fraction', /side by side/], [['4/5', '0.45'], 'fraction', /divide/], [['12:18', '2:9'], 'fraction', /same number/], [['2 1/5+1 2/5', '3 3/10'], 'fraction', /bottoms/],
  [['3a+2b', '5ab'], 'terms', /not like terms/], [['d+d+d+d', 'd^4'], 'terms', /being added/], [['4x+3x', '7x^2'], 'terms', /does not change the power/], [['6x-2y+3y', '6x-y'], 'terms', /−2y \+ 3y/],
  [['4(3c+2)', '12c+2'], 'bracket', /not 2/], [['4(3c+2)', '12c+6'], 'bracket', /added 4/], [['(x+3)(x+4)', 'x^2+12'], 'bracket', /four pairs/], [['(x-3)^2', 'x^2+9'], 'square', /middle ones/], [['-(2-3p)', '-2-3p'], 'bracket', /reached 2/],
  [['x^2-5x+6', '(x-1)(x-6)'], 'factor', /add to −7/], [['x^2-9', '(x-3)^2'], 'factor', /middle term/], [['18a-12', '18(a-6)'], 'factor', /−108/], [['x^2+7x+12', '(x-3)(x-4)'], 'factor', /signs/],
  [['(x+6)/(x+3)', '2'], 'cancel', /added on/], [['(x+3)/3', 'x+1'], 'cancel', /whole top/],
  [['√50', '25√2'], 'root', /square root/], [['√(9+16)', '7'], 'root', /cannot be split/], [['x^2=49', 'x=24.5'], 'root', /half/],
  [['3x=12', 'x=9'], 'undo', /divide by 3/], [['x/3=5', 'x=5/3'], 'undo', /multiply by 3/], [['2x+6=14', 'x=10'], 'undo', /take 6 off/], [['5x-3=2x+9', '3x=6'], 'undo', /add 3 to both/], [['5x-3=2x+9', '7x=12'], 'undo', /2x/], [['0.45=0.3p', 'p=2/3'], 'undo', /wrong way round/], [['3-y=5', 'y=2'], 'negative', /−y/],
  [['A=πr^2', 'r=√A/π'], 'undo', /over everything/], [['v=u+at', 'a=(v+u)/t'], 'undo', /take u off/], [['g=2r+3', 'r=g+3÷2'], 'undo', /both sides|Everything/],
  [['(2r-3)/5=2+r', '2r-3=10+r'], 'sides', /not r/], [['(x-2)(x-3)=0', 'x=-2 or x=-3'], 'negative', /makes −4/], [['3x+2y=16', 'x-y=2', 'x=3'], 'system', /should agree/], [['2j-k=-10', 'k=8', 'j=9'], 'system', /minus got lost/],
  [['36≤4(5n-1)', 'n≤2'], 'inequality', /swap/], [['4-2x<10', 'x<-3'], 'inequality', /negative/], [['7×8', '49'], 'sum', /7 × 7/], [['52-38', '26'], 'sum', /borrow/], [['204-36', '178'], 'sum', /exactly 10/],
];
for (const [q, kind, words] of SLIPS) { n++; const got = said(q); if (!got || got[0] !== kind || !words.test(got[1])) { bad++; console.log('WRONG EXPLANATION', q.join(' | '), '=>', got); } }

// Never the answer: solve random equations wrongly in many ways, and look for the right number in what it says
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
for (let i = 0; i < 1500; i++) {
  const x = R(13, 60), a = R(2, 9), b = R(2, 9), c = R(1, a - 1 || 1), k = [x + 1, x - a, x + a, -x, x * a, a * x + 2 * b, x + 2 * b][i % 7], swap = i % 3;
  const q = swap === 0 ? [`${a}x+${b}=${a * x + b}`, `x=${k}`] : swap === 1 ? [`${a}(x-${b})=${a * (x - b)}`, `x=${k}`] : [`${a + c}x-${b}=${c}x+${a * x - b}`, `x=${k}`];
  if (k === x) continue;
  n++;
  const got = said(q);
  if (!got) { bad++; console.log('MISSED', q); } else if (got[1].replace(q[1].replace('=', ' = '), '').includes(`x = ${x}`)) { bad++; console.log('GIVES THE ANSWER AWAY', q, got[1]); }
}
for (let i = 0; i < 300; i++) { // and for pairs of equations
  const x = R(13, 40), y = R(41, 70), q = [`x+y=${x + y}`, `${R(2, 4)}x-y=`, `x=${x + R(1, 6)}`]; q[1] += +q[1][0] * x - y; n++;
  const got = said(q); const words = got ? got[1].replace(/[^.,]* = \d+ makes/g, '') : ''; if (words.includes(`x = ${x}`) || words.includes(`y = ${y}`)) { bad++; console.log('GIVES THE ANSWER AWAY', q, got[1]); }
}
console.log(bad ? `${bad} FAILED` : `all ${n} passed`);
process.exit(bad ? 1 : 0);
