// Run: node notation.test.mjs   Handwriting as the reader spells it (no spaces, fractions as ((a)/(b))), and what it has to mean on the page.
// The reader can be right and the meaning still be lost on the way: x=2orx=3 was once taken for one long multiplication
import fs from 'node:fs';
import engine from './engine.js';
const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8').replace(/if \(typeof module[^\n]*/g, '');
const { parse, under } = new Function(`${read('./engine.js')}\nreturn { parse, under };`)(), { signs_, apart } = new Function(`${read('./line.js')}\nreturn { signs_, apart };`)();
const app = read('./app.js'), cut = (a, b) => app.slice(app.indexOf(a), app.indexOf(b));
const asShown = new Function('under', `${cut('const neat = s', 'const rows =')}${cut('const asShown = s', '// Nothing on the page may move')}\nreturn asShown;`)(under);
const shown = s => asShown(apart(signs_(s))), tree = s => { try { const p = parse(s); return JSON.stringify(p.expr || p.alts); } catch { return 'unreadable'; } };
let bad = 0; const fail = (...a) => { bad++; console.log('FAILED', ...a); };
const SAME = { // what the reader says: what a person would type
  'x=2orx=3': 'x = 2 or x = 3', 'x=-2orx=-3': 'x = −2 or x = −3', 'x=2or3': 'x = 2 or 3', 'x=((1)/(2))orx=-3': 'x = 1/2 or x = −3', 'x+3=0orx-2=0': 'x + 3 = 0 or x − 2 = 0', 'x<-1orx>4': 'x < −1 or x > 4', 'x=2andy=3': 'x = 2 and y = 3', 'x=30rx=4': 'x = 3 or x = 4', 'x=-30rx=-4': 'x = −3 or x = −4', 'x=00rx=5': 'x = 0 or x = 5', 'x+3=00rx-2=0': 'x + 3 = 0 or x − 2 = 0', 'x<20rx>5': 'x < 2 or x > 5', 'A=30rh': 'A = 30rh', 'V=20r=60': 'V = 20r = 60', 'x=3,y=1': 'x = 3, y = 1',
  '2((1)/(3))': '2 1/3', '1((1)/(2))+2((1)/(3))': '1 1/2 + 2 1/3', 'x=1((3)/(4))': 'x = 1 3/4', '-2((1)/(3))': '−2 1/3', '2((7)/(3))': '2(7/3)', '0.5((1)/(3))': '0.5(1/3)',
  '5+(-3)': '5 + (−3)', 'x=5+(-3)': 'x = 5 + (−3)', 'y=4×(-2)': 'y = 4 × (−2)', 'x=-5-(-2)': 'x = −5 − (−2)', '15%of80=12': '15% of 80 = 12', '20%of150': '20% of 150', 'x^(3)√(2)': 'x^3 × √2', '(a)3x=6': '(a) 3x = 6', 'a)3x=6': 'a) 3x = 6', 'x=30^(0)': 'x = 30°', 'tan(d)=1': 'tan(d) = 1', 'A=12cm^(2)': 'A = 12 cm^2', 'v=12m/s': 'v = 12 m/s',
};
for (const [r, t] of Object.entries(SAME)) if (tree(shown(r)) !== tree(t) || tree(t) === 'unreadable') fail(r, '| shown', shown(r), '| should mean', t);
const ok = (...L) => { const t = L.map(shown), at = engine.review(t).findIndex(m => (m.is === 'wrong' || m.is === 'note') && !m.maybe), last = engine.mark(t).at(-1).is; if (at >= 0) fail('accused', t.join(' ; '), '|', t[at]); else if (last !== 'ok') fail('no tick at the end', t.join(' ; '), last); };
const slip = (...L) => { const t = L.map(shown); if (!engine.review(t).some(m => m.is === 'wrong' || m.is === 'note')) fail('missed', t.join(' ; ')); };
ok('x^(2)-5x+6=0', '(x-2)(x-3)=0', 'x=2orx=3'); ok('x^(2)-5x+6=0', '(x-2)(x-3)=0', 'x-2=0orx-3=0', 'x=2orx=3'); slip('x^(2)-5x+6=0', '(x-2)(x-3)=0', 'x=2orx=-3'); slip('x^(2)-5x+6=0', 'x=1orx=6');
ok('x^(2)+x-12>0', '(x+4)(x-3)>0', 'x<-4orx>3'); slip('x^(2)+x-12>0', '(x+4)(x-3)>0', 'x<-3orx>4');
ok('1((1)/(2))+2((1)/(3))', '((3)/(2))+((7)/(3))', '((9)/(6))+((14)/(6))', '((23)/(6))', '3((5)/(6))'); slip('1((1)/(2))+2((1)/(3))', '((3)/(2))+((7)/(3))', '((9)/(6))+((14)/(6))', '((23)/(6))', '3((1)/(6))'); ok('2((1)/(4))×1((1)/(3))', '((9)/(4))×((4)/(3))', '3');
ok('15%of80', '0.15×80', '12'); slip('15%of80', '0.15×80', '1.2'); ok('x=5+(-3)', 'x=2'); slip('x=5+(-3)', 'x=8'); ok('y=3×(-2)+1', 'y=-5');
ok('F=ma', 'F=3×4', 'F=12N'); slip('F=ma', 'F=3×4', 'F=14N'); ok('t=((60)/(12))', 't=5s'); ok('A=((1)/(2))×6×4', 'A=12cm^(2)'); ok('P=4s', 'P=4×3', 'P=12');
ok('(a)3x+2=14', '3x=12', 'x=4'); ok('√(50)+x^(3)√(2)', '5√(2)+x^(3)√(2)'); ok('x^(2)=16', 'x=4orx=-4'); ok('sinx=0.5', 'x=30orx=150');
console.log(bad ? `${bad} FAILED` : 'notation: ok'); process.exit(bad ? 1 : 0);
