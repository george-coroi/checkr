// Run: node line.test.mjs   Reads whole lines written by people it was never taught, neat, wobbly and messy.
import line from './line.js';
import model from './line.model.js';
import engine from './engine.js';
import fs from 'node:fs';
const net = line.loadReader(model.READER), valid = s => engine.mark([s])[0].is !== 'unread', flat = s => s.replace(/\^\((\d)\)/g, '^$1');
let seed = 9, bad = 0;
const R = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
for (let i = 0; i < 150; i++) { // any scribble must be survived
  const strokes = Array.from({ length: 1 + Math.floor(R() * 9) }, (_, n) => R() < 0.2 ? [[n * 40, R() * 90]] : Array.from({ length: 24 }, (_, k) => [n * 40 + 30 * Math.cos(k * R()), 60 * Math.sin(k / 4 * R())]));
  try { if (typeof line.readLine(net, strokes, 'xy', valid).text !== 'string') throw Error('no text'); } catch (e) { bad++; console.log('BROKE', e.message); }
}
const people = JSON.parse(fs.readFileSync('ink.samples.json', 'utf8'));
const shake = (st, by) => st.map(s => s.flatMap((p, i) => { if (!i) return [p]; const [a, b] = s[i - 1], n = Math.max(1, Math.round(Math.hypot(p[0] - a, p[1] - b) / 1.3)); return Array.from({ length: n }, (_, k) => [a + (p[0] - a) * (k + 1) / n + (R() - .5) * by, b + (p[1] - b) * (k + 1) / n + (R() - .5) * by]); }));
const sloppy = st => st.map(s => { const a = (R() - .5) * .3, k = 1 + (R() - .5) * .35, dy = (R() - .5) * 9, x0 = s[0][0], y0 = s[0][1]; return s.map(([x, y]) => [x0 + (x - x0) * k - (y - y0) * a, y0 + (y - y0) * k + (x - x0) * a + dy]); });
for (const [name, how, need] of [['neat', s => s, .85], ['wobbly', s => shake(s, 1.6), .85], ['messy', s => sloppy(shake(s, 1)), .75]]) {
  let ok = 0, all = 0;
  for (const who of people) for (const [want, st] of who.lines) { all++; ok += flat(line.readLine(net, how(st), 'xy', valid).text) === want; }
  console.log(`${name}: ${ok}/${all} lines right`);
  if (ok < need * all) { bad++; console.log('READING GOT WORSE'); }
}
// Only maths: a scribble is left alone
let left = 0;
for (let k = 0; k < 20; k++) if (line.readLine(net, Array.from({ length: 3 }, (_, n) => Array.from({ length: 40 }, (_, i) => [60 + n * 90 + 40 * Math.cos(i * (.4 + R())), 60 + 40 * Math.sin(i * (.4 + R()))])), 'xy', valid).aside) left++;
console.log(`scribbles left alone: ${left}/20`);
if (left < 15) { bad++; console.log('GUESSING AT SCRIBBLES'); }
console.log(bad ? `${bad} FAILED` : 'all passed');
process.exit(bad ? 1 : 0);
