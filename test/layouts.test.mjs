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
const bad = accused || caught < could * 0.9;
console.log(quiet.length ? 'not found: ' + quiet.join(' ; ') : 'every slip found');
console.log(bad ? `FAILED: ${accused} accused, ${caught} of ${could} slips found` : `layouts: ok, ${RIGHT.length} right layouts left alone, ${caught} of ${could} slips found`); process.exit(bad ? 1 : 0);
