// The writing sheet: shows a line of maths, keeps the pen strokes you write it with, and saves them all to one file.
// Nothing is sent anywhere. [what it says, how to show it]
const up = s => s.replace(/\^\((.+?)\)/g, '<sup>$1</sup>'), fr = (a, b) => `<math><mfrac><mrow>${a}</mrow><mrow>${b}</mrow></mfrac></math>`, rt = a => `<math><msqrt><mrow>${a}</mrow></msqrt></math>`, n = s => s.replace(/(\d+)|([a-z])/g, (_, d, l) => d ? `<mn>${d}</mn>` : `<mi>${l}</mi>`).replace(/[+−]/g, '<mo>$&</mo>');
const LINES = [
  ['3x+7=22'], ['x^(2)+5x+6=0'], ['(x+2)(x+3)=0'], ['sin(90)=1'], ['4y-9=15'], ['x=1.75'], ['5(x-4)=20'], ['2x+3y=18'],
  ['((3)/(4))+((1)/(6))=((11)/(12))', `${fr('<mn>3</mn>', '<mn>4</mn>')} + ${fr('<mn>1</mn>', '<mn>6</mn>')} = ${fr('<mn>11</mn>', '<mn>12</mn>')}`],
  ['cos(60)=0.5'], ['x=√(49)', `x = ${rt('<mn>49</mn>')}`], ['8x-3<29'], ['y=x^(2)-4x+1'], ['x=-2'], ['log(100)=2'], ['6(2x+1)=78'],
  ['x=((-b±√(b^(2)-4ac))/(2a))', `x = <math><mfrac><mrow><mo>−</mo><mi>b</mi><mo>±</mo><msqrt><mrow><msup><mi>b</mi><mn>2</mn></msup><mo>−</mo><mn>4</mn><mi>a</mi><mi>c</mi></mrow></msqrt></mrow><mrow><mn>2</mn><mi>a</mi></mrow></mfrac></math>`],
  ['tan(45)=1'], ['7x-3=2x+12'], ['x>-5'], ['(x+3)^(2)-7=0'], ['a^(2)+b^(2)=c^(2)'], ['1048÷8=131'], ['((x+5)/(2))=9', `${fr(n('x+5'), '<mn>2</mn>')} = 9`],
  ['2sin(x)=1'], ['x^(3)-8=0'], ['-3x≤12'], ['A=πr^(2)'], ['y=9x-14'], ['x=18'], ['((dy)/(dx))=6x^(2)-10x', `${fr('<mi>d</mi><mi>y</mi>', '<mi>d</mi><mi>x</mi>')} = 6x^(2) − 10x`],
  ['v=u+at'], ['0.36×25=9'], ['(2x-1)(x+5)=0'], ['∫(4x+3)dx=2x^(2)+3x+c'], ['5√(3)+2√(3)=7√(3)', `5${rt('<mn>3</mn>')} + 2${rt('<mn>3</mn>')} = 7${rt('<mn>3</mn>')}`],
  ['x=±4'], ['4^(3)=64'], ['f(x)=3x-1'], ['10x+49=119'],
];
// write.html?more : a short second sheet, aimed at signs that get mixed up (5 and s, 9 and a, 4, z and 2). Kept and saved apart
const MORE = location.search === '?more';
if (MORE) LINES.splice(0, LINES.length, ['5s+5=20'], ['a+9=4a'], ['4x+4=44'], ['z^(2)-2z=0'], ['9a-s=5'], ['((s+5)/(9))=a', `${fr(n('s+5'), '<mn>9</mn>')} = a`],
  ['∫4x dx=2x^(2)+c'], ['t+1=7t'], ['b=6q-g'], ['5^(4)=625'], ['y=(4-x)(9+x)'], ['√(a+4)=5', `${rt(n('a+4'))} = 5`]);
// write.html?maths : GCSE and A-level lines, heavy on capitals, trig and long lines
const MATHS = location.search === '?maths';
if (MATHS) LINES.splice(0, LINES.length, ['A=((1)/(2))bh', `A = ${fr(n('1'), n('2'))}bh`], ['V=πr^(2)h'], ['sin^(2)(x)+cos^(2)(x)=1'], ['tan(x)=((sin(x))/(cos(x)))', `tan(x) = ${fr('<mi>sin(x)</mi>', '<mi>cos(x)</mi>')}`],
  ['P(A)+P(B)=1'], ['F=ma'], ['E=mc^(2)'], ['ln(x+4)=2'], ['log(AB)=log(A)+log(B)'], ['y=3e^(2x)'], ['((dy)/(dx))=6e^(2x)', `${fr('<mi>d</mi><mi>y</mi>', '<mi>d</mi><mi>x</mi>')} = 6e^(2x)`], ['∫5x^(4)dx=x^(5)+C'],
  ['S=((a(1-r^(n)))/(1-r))', `S = ${fr('<mi>a</mi><mo>(</mo><mn>1</mn><mo>−</mo><msup><mi>r</mi><mi>n</mi></msup><mo>)</mo>', n('1−r'))}`], ['R=√(3^(2)+4^(2))', `R = ${rt('<msup><mn>3</mn><mn>2</mn></msup><mo>+</mo><msup><mn>4</mn><mn>2</mn></msup>')}`],
  ['2cos(2θ)-1=0'], ['|x-3|≤7'], ['v^(2)=u^(2)+2as'], ['s=ut+((1)/(2))at^(2)', `s = ut + ${fr(n('1'), n('2'))}at<sup>2</sup>`], ['3x^(3)-4x^(2)+7x-12=0'], ['(x+1)(x-2)(x+5)=0'],
  ['BC=AC-AB'], ['C=2πr'], ['y-y=m(x-x)'], ['12x+5y-7=3x-2y+40']);
const show = ([want, html]) => up(html || want.replace(/([=<>≤+×÷]|(?<=[\d)a-z])-)/g, ' $1 ')).replace(/-/g, '−');
const $ = id => document.getElementById(id), canvas = document.querySelector('canvas'), g = canvas.getContext('2d'), KEY = MATHS ? 'follow-through-sheet-maths' : MORE ? 'follow-through-sheet-more' : 'follow-through-sheet';
let all; try { all = JSON.parse(localStorage.getItem(KEY)); } catch { /* start fresh */ }
if (!Array.isArray(all) || all.length !== LINES.length) all = LINES.map(() => []);
let at = Math.max(0, all.findIndex(s => !s.length)), live = null, pen = false;
if (all.every(s => s.length)) at = LINES.length;

const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { $('count').textContent = 'This iPad is full, so this is not being saved'; } };
function dot(s, i) {
  g.lineWidth = 1.2 + 3.4 * (s[i][2] ?? 0.4);
  g.beginPath();
  if (i) { g.moveTo(s[i - 1][0], s[i - 1][1]); g.lineTo(s[i][0], s[i][1]); g.stroke(); } else { g.arc(s[0][0], s[0][1], g.lineWidth / 2, 0, 7); g.fill(); }
}
function draw() {
  const done = at >= LINES.length;
  $('work').hidden = done; $('work').style.display = done ? 'none' : 'contents'; $('end').hidden = !done;
  $('progress').max = LINES.length; $('progress').value = at;
  $('count').textContent = done ? '' : `${at + 1} of ${LINES.length}`;
  $('later').hidden = done;
  if (done) { try { localStorage.setItem('follow-through-written', 'true'); } catch { /* it will ask again */ } return; }
  $('ask').innerHTML = `${show(LINES[at])}<small>${at ? '' : `${MATHS ? 'Twenty-four' : MORE ? 'Twelve' : 'Forty'} short lines, so checkr can be taught your writing. `}Write it the way you normally would, at your normal speed.</small>`;
  const r = $('sheet').getBoundingClientRect(), k = devicePixelRatio || 1;
  canvas.width = r.width * k; canvas.height = r.height * k; canvas.style.width = `${r.width}px`; canvas.style.height = `${r.height}px`;
  g.scale(k, k); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = getComputedStyle(document.body).color;
  for (const s of all[at]) s.forEach((_, i) => dot(s, i));
  $('next').disabled = $('undo').disabled = $('clear').disabled = !all[at].length; $('back').disabled = !at;
}
const point = e => { const r = canvas.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * 10) / 10, Math.round((e.clientY - r.top) * 10) / 10, Math.round((e.pointerType === 'pen' ? e.pressure : 0.4) * 100) / 100]; };
canvas.onpointerdown = e => {
  if (e.pointerType === 'pen') { if (live && live.type !== 'pen') { all[at].pop(); live = null; draw(); } pen = true; }
  if (live || (pen && e.pointerType === 'touch')) return; // a palm, once the Pencil has been used
  live = { id: e.pointerId, type: e.pointerType, s: [point(e)] };
  try { canvas.setPointerCapture(e.pointerId); } catch { /* fine without */ }
  live.raw = [...live.s]; all[at].push(live.s); dot(live.s, 0);
};
canvas.onpointermove = e => {
  if (e.pointerId !== live?.id) return;
  const got = (e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]).map(point), more = got.slice(overlap(live.raw, got));
  live.raw.push(...more);
  for (const q of more) { const l = live.s.at(-1); if (q[0] !== l[0] || q[1] !== l[1]) { live.s.push(q); dot(live.s, live.s.length - 1); } }
};
canvas.onpointerup = canvas.onpointercancel = e => { if (e.pointerId !== live?.id) return; live = null; keep(); draw(); };
for (const t of ['touchstart', 'touchmove']) canvas.addEventListener(t, e => e.preventDefault(), { passive: false }); // no scrolling, no Scribble
const go = to => { at = to; draw(); };
$('next').onclick = () => go(at + 1); $('back').onclick = () => go(at - 1); $('again').onclick = () => go(LINES.length - 1);
const leave = () => { location.href = 'index.html'; };
$('later').onclick = () => { try { sessionStorage.setItem('follow-through-later', '1'); } catch { /* fine without */ } leave(); };
$('open').onclick = leave;
$('undo').onclick = () => { all[at].pop(); keep(); draw(); };
$('clear').onclick = () => { all[at] = []; keep(); draw(); };
$('share').onclick = async () => {
  const data = JSON.stringify(LINES.map(([want], i) => ({ want, strokes: all[i] }))), file = new File([data], MATHS ? 'my-writing-3.json' : MORE ? 'my-writing-2.json' : 'my-writing.json', { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) { try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; } }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
addEventListener('resize', draw);
draw();
