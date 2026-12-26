// The calculator panel: draws the keys and the screen, and passes presses to makeCalc()

const calc = makeCalc(recall('-calc', {}));
// [class name, what is on it, spoken name, the presses it sends if they are not just its name]
const FR = '<svg class="fr" viewBox="0 0 14 22"><path d="M1 11h12"/><rect x="3.5" y="1.5" width="7" height="6"/><rect x="3.5" y="14.5" width="7" height="6"/></svg>';
const SETS = {
  Main: [
    ['sq', 'x²', 'Squared'], ['pow', 'x<sup>n</sup>', 'Power'], ['sqrt', '√', 'Square root'], ['root', '<sup>n</sup>√', 'Any root', 'shift pow'], ['frac', FR, 'Fraction'],
    ['sin', 'sin'], ['cos', 'cos'], ['tan', 'tan'], ['lb', '(', 'Open bracket'], ['rb', ')', 'Close bracket'],
    ['pi', 'π', 'Pi', 'shift exp'], ['x', '<i>x</i>', 'x', 'alpha rb'], ['inv', 'x⁻¹', 'One over'], ['exp', '×10<sup>n</sup>', 'Times ten to the power'], ['percent', '%', 'Per cent', 'shift ans'],
  ],
  Functions: [
    ['asin', 'sin⁻¹', 'Inverse sin', 'shift sin'], ['acos', 'cos⁻¹', 'Inverse cos', 'shift cos'], ['atan', 'tan⁻¹', 'Inverse tan', 'shift tan'], ['log', 'log'], ['ln', 'ln'],
    ['logb', 'log<sub>n</sub>', 'Log to a base'], ['ten', '10<sup>n</sup>', 'Ten to the power', 'shift log'], ['etothe', 'e<sup>n</sup>', 'e to the power', 'shift ln'], ['e', 'e', 'e', 'alpha exp'], ['fact', 'x!', 'Factorial', 'shift inv'],
    ['cube', 'x³', 'Cubed'], ['cbrt', '³√', 'Cube root', 'shift sqrt'], ['abs', '|x|', 'Absolute value'], ['npr', 'nPr', 'Permutations', 'shift mul'], ['ncr', 'nCr', 'Combinations', 'shift div'],
  ],
  More: [
    ['mixed', '1' + FR, 'Mixed number', 'shift frac'], ['rec', '0.3̇', 'Recurring decimal', 'shift sq'], ['dms', '°′″', 'Degrees, minutes, seconds'], ['primes', 'Factors', 'Prime factors', 'shift dms'], ['comma', ',', 'Comma', 'shift rb'],
    ['store', 'Store'], ['recall', 'Recall', 'Recall', 'shift sto'], ['mplus', 'M+', 'Add to memory'], ['mminus', 'M−', 'Take from memory', 'shift mplus'], ['up', '↑', 'Earlier calculation'],
    ['round', 'Round', 'Round', 'shift 0'], ['random', 'Rand', 'Random number', 'shift dot'], ['randint', 'RandInt', 'Random whole number', 'alpha dot'], ['reset', 'Reset', 'Reset', 'shift 9'], ['down', '↓', 'Later calculation'],
  ],
};
const PAD = [
  ['7', '7'], ['8', '8'], ['9', '9'], ['del', '⌫', 'Delete'], ['ac', 'AC', 'Clear'],
  ['4', '4'], ['5', '5'], ['6', '6'], ['mul', '×', 'Times'], ['div', '÷', 'Divide'],
  ['1', '1'], ['2', '2'], ['3', '3'], ['add', '+', 'Plus'], ['sub', '−', 'Minus'],
  ['0', '0'], ['dot', '.', 'Point'], ['ans', 'Ans', 'Last answer'], ['eq', '=', 'Equals'],
];

function hit(keys) { keys.split(' ').forEach(k => calc.press(k)); showCalc(); }
function keysIn(box, list) {
  for (const [key, face, name, presses] of list) {
    const b = el('button', '', () => hit(presses || key));
    b.className = `k-${key}`; b.innerHTML = face;
    b.setAttribute('aria-label', name || face);
    box.append(b);
  }
}
for (const [name, list] of Object.entries(SETS)) {
  const box = el('div', ''), tab = el('button', name, () => showSet(name));
  box.className = 'set'; box.dataset.set = name; tab.dataset.tab = name;
  keysIn(box, list); $('sets').append(box); $('tabs').append(tab);
}
keysIn($('keys'), PAD);
function showSet(name) {
  for (const box of $('sets').children) box.hidden = box.dataset.set !== name;
  for (const tab of $('tabs').children) tab.setAttribute('aria-pressed', tab.dataset.tab === name);
}
showSet('Main');
$('calc-left').onclick = () => hit('left'); $('calc-right').onclick = () => hit('right');
$('calc-mode').onclick = () => hit('menu'); $('calc-setup').onclick = () => hit('shift menu');
$('calc-form').onclick = () => hit('sd');
const FORM = { exact: 'Exact', recurring: 'Recurring', decimal: 'Decimal' }, ANGLE = { D: 'Deg', R: 'Rad', G: 'Grad' };

function showCalc() {
  const s = calc.screen(), out = $('calc-out'), math = m => m ? `<math>${m}</math>` : '';
  $('calc-flags').textContent = s.flags.filter(f => f !== calc.mode).map(f => ANGLE[f] || f).join('  ');
  $('calc-mode').firstChild.textContent = calc.mode;
  $('calc-form').hidden = !s.next || !!s.error; $('calc-form').textContent = FORM[s.next] || '';
  $('calc-in').innerHTML = s.menu ? '' : `${s.label ? `<span class="ask"></span>` : ''}${math(s.input)}${s.hint ? `<span class="ask">${s.hint}</span>` : ''}`;
  if (s.label && !s.menu) $('calc-in').firstElementChild.textContent = s.label;
  out.replaceChildren();
  out.className = s.menu?.items.length > 3 ? 'long two' : s.menu || s.table || s.lines ? 'long' : '';
  if (s.menu) {
    out.append(el('strong', s.menu.title));
    s.menu.items.forEach(([name, on], i) => { const b = el('button', name, () => { calc.choose(i); showCalc(); }); if (on) b.setAttribute('aria-current', 'true'); out.append(b); });
  } else if (s.error) out.textContent = s.error;
  else if (s.table) out.innerHTML = `<table><tr>${s.table.head.map(h => `<th>${h}</th>`).join('')}</tr>${s.table.rows.map(r => `<tr>${r.map(c => `<td>${math(c)}</td>`).join('')}</tr>`).join('')}</table>`;
  else if (s.lines) out.innerHTML = s.lines.map(l => `<div>${math(l)}</div>`).join('');
  else out.innerHTML = math(s.output);
  const box = $('calc-in'), cur = box.querySelector('.cur');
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
