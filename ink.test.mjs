// Run: node ink.test.mjs   Any scribble must be read without breaking, and a taught word must be known again.
import ink from './ink.js';
import model from './model.js';
const net = ink.unpack(model.MODEL);
let seed = 9, bad = 0;
const R = (a = 1) => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296 * a;
const curl = (x, y, w, h, turns) => Array.from({ length: 24 }, (_, i) => [x + w * (0.5 + 0.5 * Math.cos(i / 23 * turns)), y + h * (0.5 + 0.5 * Math.sin(i / 23 * turns * 1.3))]);
const at = performance.now();
for (let i = 0; i < 400; i++) {
  const strokes = Array.from({ length: 1 + Math.floor(R(9)) }, (_, n) => R() < 0.15 ? [[n * 40 + R(9), R(90)]] : curl(n * 40 + R(30), R(40), 5 + R(60), 5 + R(90), R(9)));
  try { const got = ink.read(strokes, { net, letters: 'xy', mine: [] }, () => R() < 0.3); if (typeof got.text !== 'string') throw Error('no text'); } catch (e) { bad++; console.log('BROKE', e.message); }
}
const word = (dx = 0) => [curl(dx, 20, 22, 40, 5), curl(dx + 34, 18, 4, 42, 3), curl(dx + 48, 24, 26, 36, 6)];
const brain = { net, letters: 'xy', mine: [ink.learn('sin', word(), net)] };
if (ink.read(word(3), brain, () => true).text !== 'sin') { bad++; console.log('FORGOT', ink.read(word(3), brain, () => true).text); }
console.log(bad ? `${bad} FAILED` : `all passed, ${((performance.now() - at) / 400).toFixed(1)} ms a line`);
process.exit(bad ? 1 : 0);
