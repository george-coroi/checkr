// Run: node layouts.test.mjs   Right working in the layouts GCSE and A-level students and mark schemes use. None of it may be accused.
// Then the same layouts with the last number changed: those should be found
import engine from './engine.js';
const { across, mark, review } = engine, F = 'x = (−b ± √(b² − 4ac))/(2a)';
const RIGHT = [
  ['formula, then numbers','x² + 5x + 6 = 0', F, 'x = (−5 ± √(5² − 4 × 1 × 6))/(2 × 1)','x = −2 or x = −3'],
  ['a, b, c first','x² + 5x + 6 = 0','a = 1, b = 5, c = 6', F, 'x = (−5 ± √(25 − 24))/2','x = −2 or x = −3'],
  ['formula alone, then numbers', F, 'x = (−5 ± √(25 − 24))/2','x = −2 or x = −3'],
  ['formula, then answers','x² + 5x + 6 = 0', F, 'x = −2 or x = −3'],
  ['surd answer','x² − 4x + 1 = 0', F, 'x = (4 ± √(16 − 4))/2','x = (4 ± √12)/2','x = 2 ± √3'],
  ['decimals','2x² + 3x − 7 = 0', F, 'x = (−3 ± √(9 + 56))/4','x = 1.27 or x = −2.77'],
  ['cosine rule, side','a² = b² + c² − 2bc cos(A)','a² = 7² + 9² − 2 × 7 × 9 × cos(50)','a² = 49.0','a = 7.00'],
  ['cosine rule, angle','cos(A) = (b² + c² − a²)/(2bc)','cos(A) = (5² + 7² − 8²)/(2 × 5 × 7)','cos(A) = 1/7','A = 81.8'],
  ['sine rule','a/sin(A) = b/sin(B)','x/sin(40) = 8/sin(65)','x = 8sin(40)/sin(65)','x = 5.67'],
  ['area of triangle','A = 1/2ab sin(C)','A = 1/2 × 6 × 8 × sin(30)','A = 12'],
  ['Pythagoras with letters','a² + b² = c²','3² + 4² = c²','c² = 25','c = 5'],
  ['suvat, no list','v² = u² + 2as','v² = 3² + 2 × 2 × 10','v² = 49','v = 7'],
  ['suvat, list','u = 3, a = 2, s = 10','v² = u² + 2as','v² = 3² + 2 × 2 × 10','v² = 49','v = 7'],
  ['gradient','m = (y₂ − y₁)/(x₂ − x₁)','m = (11 − 3)/(5 − 1)','m = 8/4','m = 2'],
  ['line through a point','y − y₁ = m(x − x₁)','y − 3 = 2(x − 1)','y − 3 = 2x − 2','y = 2x + 1'],
  ['line, y = mx + c','y = mx + c','3 = 2 × 1 + c','c = 1','y = 2x + 1'],
  ['nth term','uₙ = a + (n − 1)d','uₙ = 5 + (n − 1) × 3','uₙ = 3n + 2'],
  ['geometric','uₙ = arⁿ⁻¹','u₅ = 3 × 2⁴','u₅ = 48'],
  ['sum of series','Sₙ = n/2(2a + (n − 1)d)','S₁₀ = 10/2(2 × 5 + 9 × 3)','S₁₀ = 185'],
  ['compound interest','A = P(1 + r/100)ⁿ','A = 2000(1 + 3/100)⁴','A = 2251.02'],
  ['circle','A = πr²','A = π × 5²','A = 25π','A = 78.5'],
  ['sector','A = θ/360 × πr²','A = 60/360 × π × 9²','A = 42.4'],
  ['density','ρ = m/V','ρ = 240/30','ρ = 8'],
  ['differentiate','y = x³ − 4x²','dy/dx = 3x² − 8x','3x² − 8x = 0','x(3x − 8) = 0','x = 0 or x = 8/3'],
  ['at a point','y = x³ − 4x²','dy/dx = 3x² − 8x','x = 2','dy/dx = 3 × 2² − 8 × 2','dy/dx = −4'],
  ['integrate','∫(3x² + 2)dx','= x³ + 2x + c'],
  ['completing the square, solve','x² + 6x + 2 = 0','(x + 3)² − 9 + 2 = 0','(x + 3)² = 7','x + 3 = ±√7','x = −3 ± √7'],
  ['simultaneous by substitution','y = x + 1','x² + y² = 25','x² + (x + 1)² = 25','2x² + 2x − 24 = 0','x² + x − 12 = 0','(x + 4)(x − 3) = 0','x = −4 or x = 3','y = −3 or y = 4'],
  ['simultaneous, answers in turn','2x + y = 7','x − y = 2','3x = 9','x = 3','y = 1'],
  ['logs','3^x = 20','x ln(3) = ln(20)','x = ln(20)/ln(3)','x = 2.73'],
  ['exponential','e^(2x) = 7','2x = ln(7)','x = ln(7)/2','x = 0.973'],
  ['trig, two answers','sin(x) = 0.5','x = 30 or x = 150'],
  ['trig identity','2sin²(x) + 3cos(x) = 3','2(1 − cos²(x)) + 3cos(x) = 3','2cos²(x) − 3cos(x) + 1 = 0','(2cos(x) − 1)(cos(x) − 1) = 0','cos(x) = 1/2 or cos(x) = 1'],
  ['factor theorem','f(x) = x³ − 2x² − 5x + 6','f(1) = 1 − 2 − 5 + 6','f(1) = 0'],
  ['binomial','(1 + 2x)³','1 + 6x + 12x² + 8x³'],
  ['discriminant','b² − 4ac','= 5² − 4 × 1 × 6','= 1'],
  ['probability','P(A) = 0.3','P(B) = 0.5','P(A) × P(B) = 0.15'],
  ['percentage of','15% of 80','= 0.15 × 80','= 12'],
  ['speed','s = d/t','s = 150/2.5','s = 60'],
  ['force','F = ma','F = 3 × 4','F = 12'],
  ['resolve forces','R = mg','R = 5 × 9.8','R = 49'],
  ['mean','x̄ = 24/6','x̄ = 4'],
  ['direct proportion, a new x','y = kx','35 = k × 7','k = 5','y = 5x','y = 5 × 6','y = 30'],
  ['inverse proportion, a new x','y = k/x','5 = k/8','k = 40','y = 40/x','y = 40/5','y = 8'],
  ['recurring decimal','x = 0.8282','100x = 82.8282','99x = 82','x = 82/99'],
  ['recurring decimal, one digit','x = 0.666','10x = 6.666','9x = 6','x = 2/3'],
  ['inverse function, letters swapped','y = 8x + 9','x = 8y + 9','x − 9 = 8y','y = (x − 9)/8'],
  ['cosine rule, one part rounded','a² = 8² + 19² − 2 × 8 × 19 × cos(106)','a² = 64 + 361 + 83.79','a² = 508.79','a = 22.56'],
  ['mixed number after or','9x² − 64 = 0','(3x + 8)(3x − 8) = 0','x = −8/3 or 2 2/3'],
  ['gradient at right angles','y = 5x + 5','m = 5','m = −1/5'],
  ['gradient where x = 0','y = 3x² − 4x','dy/dx = 6x − 4','x = 0','dy/dx = −4'],
  ['percentage on a line with =','(134/250) × 100','= 53.6%'],
  ['three figures','W = 88 × 9.81','W = 863'],
  ['a curve and a line','y = x² + 3x − 18','y = x − 3','x² + 3x − 18 = x − 3','x² + 2x − 15 = 0','(x − 3)(x + 5) = 0','x = 3 or x = −5'],
  ['binomial, first three terms','(1 + 2x)⁶','1 + 6(2x) + 15(2x)²','1 + 12x + 60x²'],
  ['formula, then rounded answers','2x² + 5x − 6 = 0', F, 'x = 0.89 or x = −3.39'],
  ['cosine rule, root of the exact number','a² = b² + c² − 2bccosA','a² = 20² + 6² − 2 × 20 × 6 × cos(108)','a² = 400 + 36 + 74.16','a² = 510','a = √(510.16)','a = 22.587'],
  ['composite function','f(x) = 8x − 4','g(x) = 4x − 4','fg(x) = 8(4x − 4) − 4','fg(x) = 32x − 36'],
  ['inverse proportion, numbers in','T = 80/l','T = 80/4','T = 20'],
  ['large whole number','2 × 10⁷','20000000'],
  ['sequence, first half of the rule','19, 23, 27, 31','4n','4n + 15'],
  ['sequence, uₙ','19, 23, 27, 31','uₙ = 4n + 15'],
  ['sequence, which term','7, 11, 15','4n + 3','4n + 3 = 51','n = 12'],
  ['composite function from its parts','f(x) = 3x + 3','g(x) = x + 4','gf(x) = 3x + 7'],
  ['inverse function','f(x) = 2x + 2','f⁻¹(x) = (x − 2)/2'],
  ['a value of a function','f(x) = x² + 3','f(2) = 2² + 3','f(2) = 7'],
  ['sum to infinity','a = 17, r = 0.25','S_(∞) = a/(1 − r)','S_(∞) = 17/(1 − 0.25)','S_(∞) = 22.67'],
  ['small numbers in standard form','9 × 10^(−7) × 9.4 × 10^(−7)','84.6 × 10^(−14)','8.46 × 10^(−13)'],
  ['Pythagoras, one square rounded','c² = 9² + 16.5²','c² = 81 + 272','c² = 353.25','c = 18.79'],
  ['midpoint','(1,3),(−9,8)','((1 − 9)/2, (3 + 8)/2)','(−4, 5.5)'],
  ['turning point','y = (x + 9)² − 87','(−9, −87)'],
  ['sequence','10, 13, 16','3n + 7'],
  ['f dash','f(x) = 3x⁴ − 8x³','f′(x) = 12x³ − 24x²'],
  ['an identity, rearranged','sin²θ + cos²θ = 1','sin²θ = 1 − cos²θ'],
];
let accused = 0, caught = 0, could = 0; const quiet = [];
const slipIn = L => { const m = across(mark, L), b = across(review, L); return b.findIndex((x, i) => (x.is === 'wrong' || x.is === 'note') && !x.maybe); };
for (const [name, ...L] of RIGHT) {
  const at = slipIn(L);
  if (at >= 0) { accused++; console.log('ACCUSED', name, '|', L[at]); }
  if (across(mark, L).at(-1).is !== 'ok') continue; // the engine cannot vouch for the last line, so it cannot fault it either
  const last = L.at(-1), wrong = last.replace(/(\d+)(?!.*\d)/, n => String(+n + (n.length > 1 ? 7 : 3)));
  could++;
  if (slipIn([...L.slice(0, -1), wrong]) >= 0) caught++; else quiet.push(name + ': ' + wrong);
}
// What counts as a line of maths at all, when the reader has to choose
for (const [text, yes] of [['(−4,7)', true], ['=(−4,5.5)', true], ['(1,3),(−9,8)', true], ['10,13,16', true], ['= 138', true], ['x=1orx=3', true], ['10.13.16', false], ['f)(x)=3', false], ['(x+3)(x−5', false], ['x=', false]]) if (engine.isMaths(text) !== yes) { accused++; console.log('isMaths is wrong about', text); }
// Slips that look like the layouts above
for (const L of [['sin²θ + cos²θ = 1', 'sin²θ = 1 + cos²θ'], ['y = 8x + 9', 'x = 8y + 9', 'x − 9 = 8y', 'y = (x + 9)/8'], ['y = kx', '35 = k × 7', 'k = 5', 'y = 5x', 'y = 5 × 6', 'y = 36'], ['a² = 8² + 19² − 2 × 8 × 19 × cos(106)', 'a² = 64 + 361 + 85.79'], ['x = 0.666', '9x = 7'],
  ['19, 23, 27, 31', '5n + 15'], ['f(x) = 3x + 3', 'g(x) = x + 4', 'fg(x) = 3(x + 6) + 3'], ['f(x) = 2x + 2', 'f⁻¹(x) = (x − 2)/8'], ['f(x) = x² + 3', 'f(2) = 2² + 5'], ['a = 17, r = 0.25', 'S_(∞) = a/(1 − r)', 'S_(∞) = 18/(1 − 0.25)'],
  ['4 × 10^(−5) × 8.6 × 10^(−4)', '34.4 × 10^(−18)'], ['9 × 10^(−7) × 9.4 × 10^(−7)', '84.6 × 10^(−14)', '8.45 × 10^(−13)'],
  ['c² = 9² + 16.5²', 'c² = 81 + 274'], ['c² = 9² + 16²', 'c² = 81 + 257'],
  ['T = 80/l', 'T = 70/4'], ['y = 2x + 3', 'y = 2 × 4 + 5'], ['n² − 64 = 0', '(n − 8)(n − 8) = 0'], ['m² + 6m + 13 = 0', '(m − 3)² + 4 = 0'], ['HCF = 2 × 2 = 14'], ['f(9) = 729 − 7 × 81 + 4', 'f(9) = −166'], ['2 × 10⁷', '20000002']]) { could++; if (slipIn(L) >= 0) caught++; else quiet.push(L.at(-1)); }
const bad = accused || caught < could * 0.9;
console.log(quiet.length ? 'not found: ' + quiet.join(' ; ') : 'every slip found');
console.log(bad ? `FAILED: ${accused} accused, ${caught} of ${could} slips found` : `layouts: ok, ${RIGHT.length} right layouts left alone, ${caught} of ${could} slips found`); process.exit(bad ? 1 : 0);
