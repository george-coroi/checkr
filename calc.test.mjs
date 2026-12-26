// Run: node calc.test.mjs
import calc from './calc.js';
let bad = 0, n = 0;
const NAME = { '+': 'add', '-': 'sub', '*': 'mul', '/': 'div', '(': 'lb', ')': 'rb', '.': 'dot', '=': 'eq', '%': 'percent', '>': 'right', '<': 'left' };
const text = m => (m || '').replace(/<msup>(<mn>\d+<\/mn>)<mrow>/g, '$1^').replace(/<mfrac>(<mrow>.*?<\/mrow>|<mn>.*?<\/mn>)/g, '[$1/').replace(/<\/mfrac>/g, ']').replace(/<msqrt>/g, '√').replace(/<[^>]+>/g, '');
// keys: names between spaces, or runs of digits and signs
const run = (keys, c = calc.makeCalc()) => { for (const w of keys.split(' ')) if (/^[a-z]+$/.test(w)) c.press(w); else for (const k of w) c.press(NAME[k] || k); return c; };
const is = (keys, got, want) => { n++; if (got !== want) { bad++; console.log('FAIL', keys, '->', got, ' wanted', want); } };
const t = (keys, want, c) => { const m = run(keys, c), s = m.screen(); is(keys, s.error || text(s.output), want); return m; };
// arithmetic, order, brackets, minus signs
t('7*8-4*5=', '36'); t('(2+3)*(4-1=', '15'); t('-2 sq =', '−4'); t('(-2) sq =', '4'); t('.1+.2-.3=', '0'); t('2*-3=', '−6'); t('5--3=', '8');
t('1/0=', 'Not possible'); t('2+*3=', 'Check what you typed'); t('=', '');
// fractions, and switching to a decimal and back
t('frac 2>3> + frac 1>2 =', '[7/6]'); t('7 frac 3=', '[7/3]'); t('1+2 frac 3=', '[5/3]'); t('1 frac 7= swap', '0.1428571429'); t('1 frac 7= swap swap', '[1/7]'); t('4= swap', '4');
is('swap label', run('1/4=').screen().swap, 'Decimal'); is('swap label back', run('1/4= swap').screen().swap, 'Exact'); is('no swap on whole numbers', run('4=').screen().swap, '');
t('pi /6=', '[π/6]'); t('pi /6= swap', '0.5235987756'); t('( sqrt 2>+2)* sqrt 3=', '√6+2√3'); t('( sqrt 2>+2)* sqrt 3= swap', '5.913591358');
// roots and powers
t('sqrt 12=', '2√3'); t('sqrt 50>/ sqrt 2=', '5'); t('1/( sqrt 2>+1)=', '−1+√2'); t('cbrt 27=', '3'); t('root 5>32=', '2'); t('2 pow 10=', '1024'); t('8 pow 2 frac 3=', '4'); t('2 pow -1=', '[1/2]'); t('(5 sq ) cube =', '15625'); t('sqrt -1=', 'Not possible'); t('2 inv =', '[1/2]');
t('ten 3=', '1000'); t('exp 1=', '2.718281828'); t('log 1000)=', '3'); t('ln 90)=', '4.49980967'); t('ln e )=', '1'); t('log 0)=', 'Not possible');
// trig, in degrees and radians
t('sin 30)=', '[1/2]'); t('cos 45)=', '[√2/2]'); t('tan 60)=', '√3'); t('tan 90)=', 'Not possible'); t('asin 0.5)=', '30'); t('acos -1)=', '180'); t('sin 50)=', '0.7660444431'); t('cos 100)=', '−0.1736481777'); t('sin 210)=', '−[1/2]'); t('asin 2)=', 'Not possible');
t('angle acos -1)=', 'π'); t('angle sin pi /2)=', '1'); t('sin 30)= angle', '−0.9880316241');
// percent works as on a phone
t('2%=', '[1/50]'); t('150*20%=', '30'); t('80+15%=', '92'); t('80-15%=', '68'); t('200+50%+10=', '310'); t('80+2*15%=', '[803/10]');
t('5 fact =', '120'); t('abs 2-7=', '5');
// Ans and memory
t('3*4=/30=', '[2/5]'); t('123+456=789- ans =', '210'); t('3= sq =', '9'); t('6= frac 4=', '[3/2]');
t('23+9 mplus 53-6 mplus 45*2 mminus mr =', '−11'); t('5 mplus mc mr =', '0'); is('memory light', run('5 mplus').screen().memory, true);
// standard form
t('3 sci 5>*2=', '600000'); t('123456789*1000=', '1.23456789×10^11'); t('1/1000= swap', '0.001');
// editing
t('12+34 del 5=', '47'); t('frac 3>4< del =', '34'); t('1/0= del del 2=', '[1/2]'); t('13<2=', '123');
// saving, including what the older, bigger calculator saved
{ const old = { set: { angle: 'Gradian', fmt: ['Fix', 2], mixed: true }, ans: { f: 5, x: null }, vars: { A: { f: 1, x: null }, M: { f: 7, x: null } } }; t('ans + mr =', '12', calc.makeCalc(old)); t('ans =', '[1/3]', calc.makeCalc(JSON.parse(JSON.stringify(run('1/3=').save())))); is('radians kept', calc.makeCalc(run('angle').save()).screen().angle, 'Radian'); }
// any keys in any order must never crash it
{ const keys = ['mc','mplus','mminus','mr','rand','abs','lb','rb','sq','cube','pow','frac','inv','sqrt','cbrt','root','fact','sci','sin','cos','tan','ln','log','e','asin','acos','atan','exp','ten','pi','del','del','percent','div','mul','sub','add','dot','ans','eq','eq','left','right','angle','swap',...'0123456789']; let c = calc.makeCalc(), seed = 7; n++;
  try { for (let i = 0; i < 200000; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; if (i % 40 === 0) c = calc.makeCalc(); c.press(keys[Math.floor(seed / 4294967296 * keys.length)]); c.screen(); } } catch (e) { bad++; console.log('FAIL random keys', e); } }
console.log(bad ? `${bad} of ${n} FAILED` : `all ${n} passed`);
process.exit(bad ? 1 : 0);
