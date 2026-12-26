// The calculator panel: draws the keys and the screen, and passes presses to makeCalc()

const calc = makeCalc(recall('-calc', {}));
// [key, what is on it, SHIFT label, ALPHA label, spoken name]
const FR = '<svg class="fr" viewBox="0 0 14 22"><path d="M1 11h12"/><rect x="3.5" y="1.5" width="7" height="6"/><rect x="3.5" y="14.5" width="7" height="6"/></svg>';
const PAD = [
  ['shift', 'Shift'], ['alpha', 'Alpha'], ['pad'], ['menu', 'Menu', 'Setup'], ['on', 'On'],
  ['optn', 'Optn', '', '', 'Options'], ['abs', '|□|', '', '', 'Absolute value'], ['cube', 'x³', '', '', 'Cubed'], ['logb', 'log<sub>□</sub>□', '', '', 'Log to a base'],
  ['frac', FR, '□' + FR, '', 'Fraction'], ['sqrt', '√□', '³√□', '', 'Square root'], ['sq', 'x²', '0.□̇', '', 'Squared'], ['pow', 'x<sup>□</sup>', '<sup>□</sup>√□', '', 'Power'], ['log', 'log', '10<sup>□</sup>'], ['ln', 'ln', 'e<sup>□</sup>'],
  ['neg', '(−)', '', 'A', 'Negative'], ['dms', '°′″', 'Fact', 'B', 'Degrees, minutes, seconds'], ['inv', 'x⁻¹', 'x!', 'C', 'One over'], ['sin', 'sin', 'sin⁻¹', 'D'], ['cos', 'cos', 'cos⁻¹', 'E'], ['tan', 'tan', 'tan⁻¹', 'F'],
  ['sto', 'Sto', 'Recall', '', 'Store'], ['eng', 'Eng', '←', '', 'Engineering form'], ['lb', '(', '', '', 'Open bracket'], ['rb', ')', ',', 'x', 'Close bracket'], ['sd', 'S⇔D', '<i>a</i> b⁄c', 'y', 'Switch between fraction and decimal'], ['mplus', 'M+', 'M−', 'M', 'Add to memory'],
  ['7', '7'], ['8', '8'], ['9', '9', 'Reset'], ['del', 'Del', 'Ins', 'Undo', 'Delete'], ['ac', 'AC', '', '', 'Clear'],
  ['4', '4'], ['5', '5'], ['6', '6'], ['mul', '×', 'nPr', '', 'Times'], ['div', '÷', 'nCr', '', 'Divide'],
  ['1', '1'], ['2', '2'], ['3', '3'], ['add', '+', 'Pol', '', 'Plus'], ['sub', '−', 'Rec', '', 'Minus'],
  ['0', '0', 'Rnd'], ['dot', '.', 'Ran#', 'RanInt', 'Point'], ['exp', '×10<sup>x</sup>', 'π', 'e', 'Times ten to the power'], ['ans', 'Ans', '%', '', 'Answer'], ['eq', '=', '≈', '', 'Equals'],
];
const ARROWS = [['up', 'M7 14l5-5 5 5'], ['left', 'M14 7l-5 5 5 5'], ['right', 'M10 7l5 5-5 5'], ['down', 'M7 10l5 5 5-5']];

function hit(key) { calc.press(key); showCalc(); }
PAD.forEach(([key, face, up, alpha, name], n) => {
  if (key === 'pad') {
    const d = el('div', ''); d.className = 'arrows';
    for (const [k, path] of ARROWS) {
      const b = el('button', '', () => hit(k));
      b.className = k; b.setAttribute('aria-label', k[0].toUpperCase() + k.slice(1));
      b.innerHTML = `<svg viewBox="0 0 24 24"><path d="${path}"/></svg>`;
      d.append(b);
    }
    return $('keys').append(d);
  }
  const box = el('div', ''), b = el('button', '', () => hit(key));
  box.className = `key${up ? ' has-up' : ''}${alpha ? ' has-alpha' : ''} ${n < 5 ? 'top' : n < 27 ? 'fn' : 'num'} k-${key}`;
  b.innerHTML = face;
  b.setAttribute('aria-label', name || b.textContent);
  // SHIFT and ALPHA swap what is printed on the keys, so each key only ever shows one thing
  b.innerHTML = `<span class="plain">${face}</span>${up ? `<span class="up">${up}</span>` : ''}${alpha ? `<span class="alpha">${alpha}</span>` : ''}`;
  box.append(b); $('keys').append(box);
});

function showCalc() {
  const s = calc.screen(), out = $('calc-out'), math = m => m ? `<math>${m}</math>` : '';
  $('calc-flags').textContent = s.flags.join('  ');
  $('calc-in').innerHTML = s.menu ? '' : `${s.label ? `<span class="ask"></span>` : ''}${math(s.input)}${s.hint ? `<span class="ask">${s.hint}</span>` : ''}`;
  if (s.label && !s.menu) $('calc-in').firstElementChild.textContent = s.label;
  out.replaceChildren();
  out.className = s.menu?.items.length > 3 ? 'long two' : s.menu || s.table || s.lines ? 'long' : '';
  if (s.menu) {
    out.append(el('strong', s.menu.title));
    s.menu.items.forEach(([name, on], i) => { const b = el('button', `${i + 1}  ${name}`, () => { calc.choose(i); showCalc(); }); if (on) b.setAttribute('aria-current', 'true'); out.append(b); });
  } else if (s.error) out.textContent = s.error;
  else if (s.table) out.innerHTML = `<table><tr>${s.table.head.map(h => `<th>${h}</th>`).join('')}</tr>${s.table.rows.map(r => `<tr>${r.map(c => `<td>${math(c)}</td>`).join('')}</tr>`).join('')}</table>`;
  else if (s.lines) out.innerHTML = s.lines.map(l => `<div>${math(l)}</div>`).join('');
  else out.innerHTML = math(s.output);
  $('calc').dataset.held = calc.shift;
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
