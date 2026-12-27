// Run: node ink.test.mjs   Any scribble must be read without breaking, and teaching must help, not harm.
import ink from './ink.js';
import model from './model.js';
import engine from './engine.js';
import fs from 'node:fs';
const net = ink.unpack(model.MODEL);
let seed = 9, bad = 0;
const R = (a = 1) => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296 * a;
const curl = (x, y, w, h, turns) => Array.from({ length: 24 }, (_, i) => [x + w * (0.5 + 0.5 * Math.cos(i / 23 * turns)), y + h * (0.5 + 0.5 * Math.sin(i / 23 * turns * 1.3))]);
const at = performance.now();
for (let i = 0; i < 400; i++) {
  const strokes = Array.from({ length: 1 + Math.floor(R(9)) }, (_, n) => R() < 0.15 ? [[n * 40 + R(9), R(90)]] : curl(n * 40 + R(30), R(40), 5 + R(60), 5 + R(90), R(9)));
  try { const got = ink.read(strokes, { net, letters: 'xy', mine: [] }, () => R() < 0.3); if (typeof got.text !== 'string') throw Error('no text'); } catch (e) { bad++; console.log('BROKE', e.message); }
}
// Whole lines from eight people (UJI Pen Characters, CC BY 4.0), before and after they teach it their writing,
// clean and with the wobble of a real Pencil
const people = JSON.parse(fs.readFileSync('ink.samples.json', 'utf8')), { tidyLine, ok } = { tidyLine: s => s.replace(/\^\((\d)\)/g, '^$1'), ok: s => { try { engine.mark([s]); return engine.mark([s])[0].is !== 'unread'; } catch { return false; } } };
const shake = (st, by) => by ? st.map(s => s.flatMap((p, i) => { if (!i) return [p]; const [a, b] = s[i - 1], n = Math.max(1, Math.round(Math.hypot(p[0] - a, p[1] - b) / 1.3)); return Array.from({ length: n }, (_, k) => [a + (p[0] - a) * (k + 1) / n + (R() - .5) * by, b + (p[1] - b) * (k + 1) / n + (R() - .5) * by]); })) : st;
for (const by of [0, 1.6]) {
  let before = 0, after = 0, all = 0;
  for (const who of people) {
    const mine = who.lesson.flatMap(([c, st]) => (c.length > 1 ? ink.lettersOf(c, shake(st, by), { net, mine: [] }) : [[c, shake(st, by)]]).map(([l, q]) => ink.learn(l, q, net)));
    for (const [want, st] of who.lines) { const q = shake(st, by), get = m => tidyLine(ink.read(q, { net, letters: 'xy', mine: m }, ok).text) === want; all++; before += get([]); after += get(mine); }
  }
  console.log(`wobble ${by}: ${before}/${all} lines right, ${after}/${all} after teaching`);
  if (before < 0.8 * all || after < 0.85 * all || after < before) { bad++; console.log('READING GOT WORSE'); }
}
console.log(bad ? `${bad} FAILED` : `all passed, ${((performance.now() - at) / 400).toFixed(1)} ms a line`);
process.exit(bad ? 1 : 0);
