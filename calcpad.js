// The calculator panel: draws the keys and the screen, and passes presses to makeCalc()

const calc = makeCalc(recall('-calc', {}));
// [key, what is on it, spoken name]
const FR = '<svg class="fr" viewBox="0 0 14 22"><path d="M1 11h12"/><rect x="3.5" y="1.5" width="7" height="6"/><rect x="3.5" y="14.5" width="7" height="6"/></svg>';
const FUNCTIONS = [
  ['lb', '(', 'Open bracket'], ['rb', ')', 'Close bracket'], ['mc', 'mc', 'Clear memory'], ['mplus', 'm+', 'Add to memory'], ['mminus', 'm−', 'Take from memory'], ['mr', 'mr', 'Recall memory'],
  ['sq', 'x²', 'Squared'], ['cube', 'x³', 'Cubed'], ['pow', 'x<sup>y</sup>', 'Power'], ['exp', 'e<sup>x</sup>', 'e to the power'], ['ten', '10<sup>x</sup>', 'Ten to the power'], ['frac', FR, 'Fraction'],
  ['inv', '1/x', 'One over'], ['sqrt', '√', 'Square root'], ['cbrt', '³√', 'Cube root'], ['root', '<sup>y</sup>√', 'Any root'], ['ln', 'ln'], ['log', 'log'],
  ['fact', 'x!', 'Factorial'], ['sin', 'sin'], ['cos', 'cos'], ['tan', 'tan'], ['e', 'e'], ['sci', 'EE', 'Times ten to the power'],
  ['abs', '|x|', 'Absolute value'], ['asin', 'sin⁻¹', 'Inverse sin'], ['acos', 'cos⁻¹', 'Inverse cos'], ['atan', 'tan⁻¹', 'Inverse tan'], ['pi', 'π', 'Pi'], ['rand', 'Rand', 'Random number'],
];
const PAD = [
  ['ac', 'AC', 'Clear'], ['del', '⌫', 'Delete'], ['percent', '%', 'Per cent'], ['div', '÷', 'Divide'],
  ['7', '7'], ['8', '8'], ['9', '9'], ['mul', '×', 'Times'],
  ['4', '4'], ['5', '5'], ['6', '6'], ['sub', '−', 'Minus'],
  ['1', '1'], ['2', '2'], ['3', '3'], ['add', '+', 'Plus'],
  ['0', '0'], ['dot', '.', 'Point'], ['ans', 'Ans', 'Last answer'], ['eq', '=', 'Equals'],
];
function hit(key) { calc.press(key); showCalc(); }
for (const [box, list] of [['functions', FUNCTIONS], ['keys', PAD]]) for (const [key, face, name] of list) {
  const b = el('button', '', () => hit(key));
  b.className = `k-${key}`; b.innerHTML = face;
  b.setAttribute('aria-label', name || face);
  $(box).append(b);
}
for (const key of ['left', 'right', 'angle', 'swap']) $(`calc-${key}`).onclick = () => hit(key);

function showCalc() {
  const s = calc.screen(), box = $('calc-in'), math = m => m ? `<math>${m}</math>` : '';
  $('calc-angle').textContent = s.angle === 'Degree' ? 'Deg' : 'Rad';
  $('calc-swap').hidden = !s.swap; $('calc-swap').textContent = s.swap;
  document.querySelector('.k-mr').classList.toggle('on', s.memory);
  box.innerHTML = math(s.input);
  if (s.error) $('calc-out').textContent = s.error; else $('calc-out').innerHTML = math(s.output || (s.empty ? '<mn>0</mn>' : ''));
  $('calc-out').classList.toggle('error', !!s.error); $('calc-out').classList.toggle('nothing', s.empty);
  const cur = box.querySelector('.cur');
  if (cur) { const c = cur.getBoundingClientRect(), r = box.getBoundingClientRect(); if (c.right > r.right - 8) box.scrollLeft += c.right - r.right + 24; else if (c.left < r.left + 8) box.scrollLeft -= r.left - c.left + 24; }
  store('-calc', calc.save());
}

function calculator(open) {
  document.body.classList.toggle('calc', open);
  $('calc-toggle').setAttribute('aria-expanded', open);
  store('-calc-open', open);
  if (open) { showCalc(); place(); }
}
$('calc-toggle').onclick = () => calculator(!document.body.classList.contains('calc'));
$('calc-close').onclick = () => calculator(false);

// It floats, so it can be dragged off whatever it is covering, and stays where it was left
let spot = recall('-calc-spot', null);
function place() {
  document.body.classList.toggle('calc-moved', !!spot); // while it is where it opened, the page makes room for it
  if (!spot) return;
  const c = $('calc'), fit = (v, size, room) => Math.max(8, Math.min(v, room - size - 8));
  c.style.left = `${fit(spot[0], c.offsetWidth, innerWidth)}px`; c.style.top = `${fit(spot[1], c.offsetHeight, innerHeight)}px`; c.style.right = 'auto';
}
addEventListener('resize', place);
$('plate').onpointerdown = e => {
  if (e.target.closest('button')) return;
  const r = $('calc').getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
  $('plate').setPointerCapture(e.pointerId);
  $('plate').onpointermove = m => { spot = [m.clientX - dx, m.clientY - dy]; place(); };
  $('plate').onpointerup = $('plate').onpointercancel = () => { $('plate').onpointermove = null; if (spot) store('-calc-spot', spot); };
};
