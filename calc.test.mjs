// Run: node calc.test.mjs   Most examples come from Casio's own fx-83GTX user guide.
import calc from './calc.js';
let bad = 0, n = 0;
const NAME = { '+': 'add', '-': 'sub', '*': 'mul', '/': 'div', '(': 'lb', ')': 'rb', '.': 'dot', '=': 'eq', '~': 'neg', S: 'shift', A: 'alpha' };
const text = m => (m || '').replace(/<msup><mrow>(.*?)<\/mrow>(<mn>|<mrow>)/g, '$1^$2').replace(/<msup>(<mn>\d+<\/mn>|<mi>e<\/mi>)/g, '$1^').replace(/<mfrac>(<mrow>.*?<\/mrow>|<mn>.*?<\/mn>)/g, '[$1/').replace(/<\/mfrac>/g, ']').replace(/<msqrt>/g, '√').replace(/<mover>(.*?)<mo[^>]*>‾<\/mo><\/mover>/g, '($1)').replace(/<[^>]+>/g, '');
// keys: words between spaces, or runs of digits and signs
const run = (keys, c = calc.makeCalc()) => { for (const w of keys.split(' ')) if (/^[a-z]+$/.test(w)) c.press(w); else for (const k of w) c.press(NAME[k] || k); return c; };
const t = (keys, want, c) => { n++; const m = run(keys, c), s = m.screen(), got = s.error || text(s.output); if (got !== want) { bad++; console.log('FAIL', keys, '->', got, ' wanted', want); } return m; };
// arithmetic, order, brackets
t('7*8-4*5=', '36'); t('(2+3)*(4-1=', '15'); t('~2 sq =', '−4'); t('(~2) sq =', '4'); t('6/2(1+2)=', '1'); t('.1+.2-.3=', '0');
t('1/0=', 'Math ERROR'); t('2+*3=', 'Syntax ERROR'); t('2*~3=', '−6');
// fractions
t('frac 2 down 3 right + frac 1 down 2 =', '[7/6]'); t('frac 2 down 3 right + frac 1 down 2 = S sd', '1[1/6]'); t('7 frac 3=', '[7/3]');
t('S frac 3 right 1 down 4 right + S frac 1 right 2 down 3 = ', '[59/12]'); t('4- S frac 3 right 1 down 2=', '[1/2]'); t('1+2 frac 3=', '[5/3]');
// S⇔D
t('1 frac 7= sd', '0.(142857)'); t('1 frac 7= sd sd', '0.1428571429'); t('1 frac 7= sd sd sd', '[1/7]'); t('1/7 S =', '0.1428571429'); t('1/7 S = sd', '[1/7]');
t('S exp /6=', '[π/6]'); t('S exp /6= sd', '0.5235987756'); t('( sqrt 2 right +2)* sqrt 3=', '√6+2√3'); t('( sqrt 2 right +2)* sqrt 3= sd', '5.913591358');
// recurring decimals
t('0. S sq 3 right + 0. S sq 45 = sd', '0.(78)'); t('1. S sq 021 right + 2. S sq 312 = sd', '3.(3)'); t('1. S sq 6 right + 2. S sq 8 = sd', '4.(5)'); t('12345 frac 99999= sd', '0.(12345)');
// roots and powers
t('sqrt 12 =', '2√3'); t('sqrt 50 right / sqrt 2 =', '5'); t('1/( sqrt 2 right +1)=', '−1+√2'); t('S sqrt 27 =', '3'); t('S pow 5 right 32 =', '2'); t('2 pow 10 =', '1024'); t('8 pow 2 frac 3 =', '4'); t('(5 sq ) cube =', '15625'); t('sqrt ~1 =', 'Math ERROR'); t('2 inv =', '[1/2]');
t('S log 3 =', '1000'); t('S ln 1 =', '2.718281828'); t('log 1000)=', '3'); t('logb 2 right 16=', '4'); t('ln 90)=', '4.49980967'); t('log 2 S ) 16)=', '4');
// trig
t('sin 30)=', '[1/2]'); t('cos 45)=', '[√2/2]'); t('tan 60)=', '√3'); t('tan 90)=', 'Math ERROR'); t('S sin 0.5)=', '30'); t('S cos ~1)=', '180'); t('sin 50)=', '0.7660444431'); t('cos 100)=', '−0.1736481777'); t('sin 210)=', '−[1/2]'); t('sin 15)=', '[√6−√2/4]');
// degrees, minutes, seconds
t('2 dms 20 dms 30 dms + 0 dms 39 dms 30 dms =', '3°0′0″'); t('2.255 S = dms', '2°15′18″'); t('2.255 S = dms dms', '2.255');
// percent, permutations, factorials
t('2 S ans S =', '0.02'); t('150*20 S ans =', '30'); t('660/880 S ans =', '75'); t('2500+2500*15 S ans =', '2875'); t('(46-40)/40 S ans =', '15'); t('10 S * 4=', '5040'); t('10 S / 4=', '210'); t('(5+3) S inv =', '40320');
t('abs 2-7=', '5'); t('S 0 10/3)=', '3.333333333');
// memories and Ans
t('3*4=/30=', '[2/5]'); t('123+456=789- ans =', '210'); t('168+98+734=- ans *20 S ans =', '800');
t('9*6+3 sto dms 5*8 sto inv A dms / A inv S =', '1.425'); t('23+9 mplus 53-6 mplus 45*2 S mplus 99/3 mplus S sto 7=', '22'); t('3+5 sto neg A neg =', '8');
// standard form, ENG, prime factors
t('3 exp 5 right *2=', '600000'); t('1/1000= sd', '1×10^−3'); t('123456789*1000=', '1.23456789×10^11'); t('1234= eng', '1.234×10^3'); t('1234= eng eng', '1234×10^0'); t('123= S eng', '0.123×10^3'); t('1014= S dms', '2×3×13^2');
// setup: Fix 3, Sci 3, radians, decimals
t('S menu 31 3 1/6 S =', '0.167'); t('S menu 32 3 1/6 S =', '1.67×10^−1'); t('S menu 22 S cos ~1)=', 'π'); t('S menu 22 sin S exp /2)=', '1'); t('S menu 12 1/4=', '0.25'); t('( S exp /2) optn 22=', '90'); t('optn 11 1)=', '1.175201194');
// Pol and Rec
t('S + sqrt 2 right S ) sqrt 2 right )=', 'r=2θ=45'); t('S - sqrt 2 right S ) 45)=', 'x=1y=1');
// editing: delete, undo, history, wrap, and carrying on after an error
t('12+34 del 5=', '47'); t('123 del A del =', '123'); t('5+5=6+6= up up =', '10'); t('1+234 left left left S del sqrt =', '1+3√26'); t('frac 3 right 4 left del =', '34'); t('1/0= del del 2=', '[1/2]');
// ratio, table, statistics
const lines = (keys, want) => { n++; const s = run(keys).screen(), got = (s.lines || []).map(text).join(' ') || (s.table?.rows || []).map(r => r.map(text).join(',')).join(' ') || s.error; if (got !== want) { bad++; console.log('FAIL', keys, '->', got, ' wanted', want); } };
lines('menu 41 1=2=10=', 'X=5'); lines('menu 42 1=2=10=', 'X=20'); lines('menu 41 3=8=12=', 'X=[9/2]');
lines('menu 3 A ) sq +1 frac 2=A ) sq -1 frac 2=~1=1=.5=', '−1,1.5,0.5 −0.5,0.75,−0.25 0,0.5,−0.5 0.5,0.75,−0.25 1,1.5,0.5');
lines('menu 2 1=2=3=4=5==', 'mean=3 Σx=15 Σx²=55 σx=1.414213562 sx=1.58113883 n=5 min=1 Q1=1.5 Med=3 Q3=4.5 max=5');
console.log(bad ? `${bad} of ${n} FAILED` : `all ${n} passed`);
process.exit(bad ? 1 : 0);
