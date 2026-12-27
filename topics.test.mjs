// Run: node topics.test.mjs   Every kind of question checkr says it can follow, with right working and with one slip.
import engine from './engine.js';
const { mark, review, explain } = engine;
let bad = 0, n = 0;
const kinds = q => mark(q).map(m => m.is);
const fail = (why, q) => { bad++; console.log(why, q.join(' | '), '=>', kinds(q).join(' ')); };
// Right working: never "wrong", at any stage while it is being written
const right = q => { n++; for (let i = 1; i <= q.length; i++) if (review(q.slice(0, i)).some(m => m.is === 'wrong')) return fail('FALSE ALARM', q.slice(0, i)); };
const slip = q => { n++; const m = kinds(q); if (m.findIndex(k => k === 'wrong' || k === 'note') !== q.length - 1) fail('MISSED', q); };

// [name, right working, working whose last line is wrong]
const TOPICS = [
['linear',['3(x+2)=18','3x+6=18','x=4'],['3(x+2)=18','3x+2=18']],
['x both sides',['5x-3=2x+9','3x=12','x=4'],['5x-3=2x+9','3x=6']],
['fractions eq',['x/3+x/2=5','2x+3x=30','x=6'],['x/3+x/2=5','2x+3x=5']],
['expand',['(x+3)(x-5)','x^2-2x-15'],['(x+3)(x-5)','x^2+2x-15']],
['factorise',['x^2+5x+6','(x+2)(x+3)'],['x^2+5x+6','(x+1)(x+6)']],
['quadratic',['x^2+5x+6=0','(x+2)(x+3)=0','x=-2 or x=-3'],['x^2+5x+6=0','(x+2)(x+3)=0','x=2 or x=3']],
['quad formula',['2x^2+3x-1=0','x=(-3±√(9+8))/4','x=(-3±√17)/4'],['2x^2+3x-1=0','x=(-3±√(9-8))/4']],
['complete square',['x^2+6x+2=0','(x+3)^2-7=0','x=-3±√7'],['x^2+6x+2=0','(x+3)^2-9=0']],
['inequality',['-2x<6','x>-3'],['-2x<6','x<-3']],
['double ineq',['-1<2x+3<7','-4<2x<4','-2<x<2'],['-1<2x+3<7','-4<2x<10']],
['quad ineq',['x^2-5x+6<0','(x-2)(x-3)<0','2<x<3'],['x^2-5x+6<0','(x-2)(x-3)<0','x<2']],
['rearrange',['v=u+at','v-u=at','t=(v-u)/a'],['v=u+at','t=v-u/a']],
['surds',['√50+√8','5√2+2√2','7√2'],['√50+√8','√58']],
['rationalise',['6/√3','6√3/3','2√3'],['6/√3','3√3']],
['indices',['x^3*x^4','x^7'],['x^3*x^4','x^12']],
['neg/frac indices',['27^(2/3)','3^2','9'],['27^(2/3)','18']],
['algebraic frac',['(x^2-9)/(x+3)','x-3'],['(x^2-9)/(x+3)','x+3']],
['simultaneous 1-line',['2x+y=7','x-y=2','3x=9','x=3','y=1'],['2x+y=7','x-y=2','3x=5']],
['simultaneous comma',['2x+y=7, x-y=2','3x=9','x=3, y=1'],['2x+y=7, x-y=2','3x=9','x=3, y=2']],
['substitution',['y=2x+1','x+y=7','x+2x+1=7','3x=6','x=2','y=5'],['y=2x+1','x+y=7','x+2x+1=7','3x=8']],
['quad simultaneous',['y=x+1','x^2+y^2=5','x^2+(x+1)^2=5','2x^2+2x-4=0','x=1 or x=-2'],['y=x+1','x^2+y^2=5','x^2+x^2+1=5']],
['arithmetic',['3/4+1/6','9/12+2/12','11/12'],['3/4+1/6','4/10']],
['percent',['20% of 80','16'],['20% of 80','20']],
['trig value',['sin(30)','0.5'],['sin(30)','0.6']],
['trig equation',['sin(x)=0.5','x=30'],['sin(x)=0.5','x=60']],
['right triangle',['x/12=sin(30)','x=12sin(30)','x=6'],['x/12=sin(30)','x=12/sin(30)']],
['angle',['tan(x)=5/7','x=tan^-1(5/7)','x=35.5'],['tan(x)=5/7','x=tan^-1(7/5)']],
['cosine rule',['a^2=5^2+7^2-2*5*7*cos(60)','a^2=39','a=6.24'],['a^2=5^2+7^2-2*5*7*cos(60)','a^2=109']],
['log eq',['2^x=8','x=3'],['2^x=8','x=4']],
['log laws',['log(2)+log(5)','log(10)','1'],['log(2)+log(5)','log(7)']],
['ln eq',['e^x=5','x=ln(5)','x=1.609'],['e^x=5','x=ln(4)']],
['log both sides',['ln(x)=2','x=e^2'],['ln(x)=2','x=2e']],
['differentiate',['y=x^3+2x','dy/dx=3x^2+2'],['y=x^3+2x','dy/dx=3x^2+2x']],
['d/dx op',['d/dx(x^3)','3x^2'],['d/dx(x^3)','3x^3']],
['f prime',["f(x)=x^2-4x","f'(x)=2x-4","2x-4=0","x=2"],["f(x)=x^2-4x","f'(x)=2x+4"]],
['integrate',['∫2x dx','x^2+c'],['∫2x dx','2x^2+c']],
['definite int',['∫_0^3 x^2 dx','[x^3/3]_0^3','9'],['∫_0^3 x^2 dx','27']],
['modulus',['|x-2|=5','x=7 or x=-3'],['|x-2|=5','x=7 or x=3']],
];
for (const [, a, b] of TOPICS) { right(a); slip(b); if (kinds(a).some(k => k === 'unread' || k === 'unsure')) fail('NOT FOLLOWED', a); }
const RIGHT = [
['3x+2y=16','5x-2y=8','8x=24','x=3','9+2y=16','2y=7','y=3.5'],['3x+2y=16 (1)'],['2x+3y=13','4x-y=5','12x-3y=15','14x=28','x=2','y=3'],['y=3x-2','y=x+4','3x-2=x+4','2x=6','x=3','y=7'],['x+y=10','x-y=4','2x=14','x=7','y=3'],
['y=x^2-3x','y=2x-6','x^2-3x=2x-6','x^2-5x+6=0','(x-2)(x-3)=0','x=2 or x=3','y=-2 or y=0'],['x^2+y^2=25','y=x+1','x^2+(x+1)^2=25','2x^2+2x-24=0','x^2+x-12=0','(x+4)(x-3)=0','x=-4 or x=3','x=-4, y=-3 or x=3, y=4'],
['v=u+at','v=5+2*3','v=11'],['v=u+at','u=5','a=2','t=3','v=5+2*3','v=11'],['A=πr^2','A=π*5^2','A=78.5'],['a^2+b^2=c^2','6^2+8^2=c^2','100=c^2','c=10'],['c^2=5^2+12^2','c^2=169','c=13'],['x^2=7^2-3^2','x^2=40','x=√40','x=6.32'],
['y=3x+2','y=3*4+2','y=14'],['s=d/t','60=d/2','d=120'],['x/sin(40)=8/sin(75)','x=8sin(40)/sin(75)','x=5.32'],['sin(x)/8=sin(75)/12','sin(x)=8sin(75)/12','sin(x)=0.644','x=40.1'],
['cos(A)=(5^2+6^2-7^2)/(2*5*6)','cos(A)=12/60','cos(A)=0.2','A=78.5'],['cos(x)=0.8','x=36.9'],['tan(x)=1','x=45 or x=225'],['2sin(x)=1','sin(x)=1/2','x=30, 150'],['sin(2x)=0.5','2x=30','x=15'],['2cos^2(x)-1=0','cos^2(x)=1/2','cos(x)=±1/√2','x=45'],
['sin^2(x)+cos^2(x)','1'],['y=x^3-6x^2+9x+2','dy/dx=3x^2-12x+9','3x^2-12x+9=0','x^2-4x+3=0','(x-1)(x-3)=0','x=1 or x=3','y=6 or y=2'],['y=x^2-4x','dy/dx=2x-4','dy/dx=0','2x-4=0','x=2','y=-4'],['y=x^2-4x','dy/dx=2x-4','x=5','dy/dx=2*5-4=6'],['y=2x^3-5x','dy/dx=6x^2-5','d²y/dx²=12x'],
['y=(x+1)(x-2)','y=x^2-x-2','dy/dx=2x-1'],['y=1/x','y=x^-1','dy/dx=-x^-2','dy/dx=-1/x^2'],['y=√x','dy/dx=1/(2√x)'],['y=sin(x)','dy/dx=cos(x)'],['y=e^(2x)','dy/dx=2e^(2x)'],['y=ln(x)','dy/dx=1/x'],['y=x e^x','dy/dx=e^x+x e^x','dy/dx=e^x(1+x)'],
['∫(3x^2+2)dx','x^3+2x+c'],['∫_1^2 (2x+1)dx','[x^2+x]_1^2','(4+2)-(1+1)','4'],['dy/dx=6x','y=3x^2+c'],['∫cos(x)dx','sin(x)+c'],['∫1/x dx','ln(x)+c'],
['f(x)=3x-1','f(4)=3*4-1=11'],['f(x)=2x+3','f(5)','13'],['f(x)=2x+1','g(x)=x^2','f(g(x))','2x^2+1'],['f(x)=x^2+1','f(3)=10'],
['12:18','2:3'],['3:4=x:12','4x=36','x=9'],['15% of 60','0.15*60','9'],['80*1.15','92'],['0.3*0.2=0.06'],['3.2*10^4*2*10^3','6.4*10^7'],['√(16/25)','4/5'],['(2+√3)(2-√3)','4-3','1'],['16^(-1/2)','1/4'],['1/√2','√2/2'],
['2^(x+1)=16','x+1=4','x=3'],['log(x)=2','x=100'],['3ln(x)=6','ln(x)=2','x=e^2','x=7.39'],['log_2(8)','3'],['5^x=20','x=ln(20)/ln(5)','x=1.86'],['ln(6)-ln(2)','ln(3)'],
['|2x+1|=7','2x+1=7 or 2x+1=-7','x=3 or x=-4'],['3x-1>8','3x>9','x>3'],['x^2-4>=0','x<=-2 or x>=2'],['5-2x≤11','-2x≤6','x≥-3'],['(3x+1)/2=5','3x+1=10','x=3'],['2/x=5','x=2/5'],['x=0.777','9x=7'],
['x²-4x+1=0','x=(4±√(16-4))/2','x=(4±√12)/2','x=2±√3','x=3.73 or x=0.27'],['P=2(l+w)','P/2=l+w','w=P/2-l'],['y=(x+1)/(x-2)','y(x-2)=x+1','xy-2y=x+1','xy-x=1+2y','x(y-1)=1+2y','x=(1+2y)/(y-1)'],['V=4/3πr^3','r^3=3V/(4π)','r=(3V/(4π))^(1/3)'],
['2x+y=7','y=7-2x'],['3x+4y=12','y=(12-3x)/4'],['a=5, b=2','a+b=7'],['x+x+20+2x=180','4x+20=180','4x=160','x=40'],['n^2+n','n(n+1)'],['T=3n+2','T=3*10+2','T=32'],['m=(7-3)/(4-2)','m=2'],['0.5*8*5*sin(30)','10'],['1/2*8*5*sin(30)=10'],['x+3y+z=10','2x-y+z=3','x+y-z=0'],
];
RIGHT.forEach(right);
const SLIPS = [['3x+2y=16','5x-2y=8','8x=8'],['2x+3y=13','4x-y=5','12x-3y=15','14x=28','x=2','y=2'],['y=3x-2','y=x+4','3x-2=x+4','4x=6'],['y=x^2-3x','y=2x-6','x^2-3x=2x-6','x^2-5x-6=0'],['c^2=5^2+12^2','c^2=169','c=12'],['x^2=7^2-3^2','x^2=58'],
['cos(A)=(5^2+6^2-7^2)/(2*5*6)','cos(A)=12/60','A=11.5'],['cos(x)=0.8','x=53.1'],['sin(2x)=0.5','2x=30','x=60'],['y=x^3-6x^2+9x+2','dy/dx=3x^2-6x+9'],['y=x^2-4x','dy/dx=2x-4','2x-4=0','x=-2'],['y=x^2-4x','dy/dx=2x-4','2x+4=0'],['y=x^2-4x','dy/dx=2x-4','2x-4=0','x=2','y=4'],['y=e^(2x)','dy/dx=e^(2x)'],['y=1/x','dy/dx=1/x^2'],
['∫(3x^2+2)dx','x^3+2+c'],['∫(3x^2+2)dx','x^3+2x'],['∫_1^2 (2x+1)dx','[x^2+x]_1^2','(4+2)-(1+1)','5'],['dy/dx=6x','y=6x^2+c'],['f(x)=3x-1','f(4)=3*4-1=13'],['f(x)=2x+1','g(x)=x^2','f(g(x))','(2x+1)^2'],['12:18','3:4'],['3:4=x:12','4x=36','x=12'],['log(x)=2','x=20'],['ln(6)-ln(2)','ln(4)'],['3ln(x)=6','ln(x)=2','x=2e'],['|2x+1|=7','2x+1=7 or 2x+1=-7','x=3 or x=-3'],['v=u+at','v=5+2*3','v=21'],['2^(x+1)=16','x+1=8'],['x/sin(40)=8/sin(75)','x=8sin(75)/sin(40)'],['(2+√3)(2-√3)','4+3'],['15% of 60','0.15*60','90'],['x²-4x+1=0','x=(4±√(16+4))/2'],['P=2(l+w)','P/2=l+w','w=P/2+l'],['3x+4y=12','y=(12+3x)/4'],['a=5, b=2','a+b=8']];
SLIPS.forEach(slip);

// Mistakes are explained in the student's own numbers, and never with nonsense
let told = 0;
const slipsAll = [...TOPICS.map(([, , b]) => b), ...SLIPS];
for (const q of slipsAll) { const why = explain(q, q.length - 1); if (why) told++; if (why !== null && (typeof why !== 'string' || /NaN|undefined|Infinity|null|\[object/.test(why))) fail(`BAD EXPLANATION "${why}"`, q); }
if (told < 68) { bad++; console.log('ONLY', told, 'EXPLAINED'); }
for (const [q, want] of [
  [['3(x+2)=18', '3x+2=18'], /3 outside the bracket.*not on 2/], [['2x+3=7', '2x=10'], /took 3 off the left side, but added 3 to the right/],
  [['3x=12', 'x=36'], /divided the left side by 3, but multiplied the right side by 3/], [['x^2+5x+6=0', '(x+2)(x+4)=0'], /multiply out to x² \+ 6x \+ 8/],
  [['(x+3)^2', 'x^2+9'], /yours has none/], [['y=x^3-6x^2', 'dy/dx=3x^2-6x'], /did not multiply by the 2/], [['x^2-5x+6=0', 'x=2 or x=4'], /Put x = 4 into/],
]) if (!want.test(explain(q, q.length - 1) || '')) fail(`WRONG EXPLANATION "${explain(q, q.length - 1)}"`, q);

// Nothing here has earned a tick
for (const q of [['1', '1'], ['m', 'm'], ['5', '5'], ['3x=12', '3x=12'], ['3x = 12', '3x=12'], ['0=0'], ['3=3'], ['x=5'], ['2x+1'], ['x=5', 'x=5'], ['7', '7', '7'], ['', '']]) if (mark(q).some(m => m.is === 'ok' || m.fact) || review(q).some(m => m.is === 'ok')) fail('TICK FOR NOTHING', q);
for (const q of [['sin(90)=1'], ['2+2=4'], ['3x=12', 'x=4'], ['3/4+1/6', '11/12'], ['√50', '5√2']]) if (review(q).at(-1).is !== 'ok') fail('NO TICK', q);

// Made-up questions, right every time, then the same with the last line spoilt
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), nz = (m = 9) => R(1, m) * (Math.random() < .5 ? -1 : 1), s = k => k < 0 ? `-${-k}` : `+${k}`;
for (let i = 0; i < 300; i++) {
  const x = nz(), y = nz(), a = R(2, 6), b = R(1, 6), c = R(2, 6), d = R(1, 6), k = nz(5), m = nz(5), p = R(2, 4);
  if (a * d + b * c) {
    const e = a * x + b * y, f = c * x - d * y, q = [`${a}x+${b}y=${e}`, `${c}x-${d}y=${f}`, `${a * d}x+${b * d}y=${e * d}`, `${b * c}x-${b * d}y=${f * b}`, `${a * d + b * c}x=${e * d + f * b}`, `x=${x}`];
    right([...q, `y=${y}`]); slip([...q, `y=${y + 1}`]);
  }
  { const q = [`y=${k}x^3${s(m)}x^2${s(x)}x`]; right([...q, `dy/dx=${3 * k}x^2${s(2 * m)}x${s(x)}`]); slip([...q, `dy/dx=${3 * k}x^2${s(2 * m)}x${s(x + 1 || 2)}`]); }
  { const q = [`y=x^2${s(2 * x)}x${s(m)}`, `dy/dx=2x${s(2 * x)}`, `2x${s(2 * x)}=0`, `x=${-x}`]; right([...q, `y=${m - x * x}`]); slip([...q, `y=${m - x * x + 2}`]); }
  { const q = [`∫(${3 * k}x^2${s(2 * m)}x)dx`]; right([...q, `${k}x^3${s(m)}x^2+c`]); slip([...q, `${3 * k}x^3${s(m)}x^2+c`]); }
  { const g = R(20, 70), h = R(3, 15), v = h * Math.sin(g * Math.PI / 180); right([`x/${h}=sin(${g})`, `x=${h}sin(${g})`, `x=${v.toFixed(2)}`]); slip([`x/${h}=sin(${g})`, `x=${(v + 0.03).toFixed(2)}`]); }
  { const v = Math.asin(b / 8) * 180 / Math.PI; right([`sin(x)=${b}/8`, `x=${v.toFixed(1)}`]); slip([`sin(x)=${b}/8`, `x=${(v + 1.2).toFixed(1)}`]); }
  right([`${p}^(x${s(k)})=${p ** 5}`, `x${s(k)}=5`, `x=${5 - k}`]);
}
// Nothing may hold up the page
let worst = 0;
for (const q of [...RIGHT, ...SLIPS, ['x+y+z=6', 'xy=z^2', 'x=y^z'], ['|x|=|y|', 'x=√y', '|||'], ['∫', '∫x', '[x]_', 'd/dx', "f'", 'sin^', '_', '%', ':', 'f(x)=', 'dy/dx']]) { const at = performance.now(); mark(q); worst = Math.max(worst, performance.now() - at); }
if (worst > 500) { bad++; console.log('SLOW', worst); }
console.log(bad ? `${bad} FAILED` : `all ${n} passed, slowest ${worst.toFixed(0)} ms`);
process.exit(bad ? 1 : 0);
