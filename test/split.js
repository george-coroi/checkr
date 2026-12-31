// Works out which strokes belong to which line of working, from a page of ink. No boxes: writing may be tall, drift or be tight.
const boxOf = s => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of s) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return [a, b, c, d]; };
const shared = (a, b, c, d) => Math.min(b, d) - Math.max(a, c); // how much two stretches share; below 0 is the gap between them
// strokes: in the order they were written. Returns lists of stroke numbers, top line first
// In digit heights, tuned on made pages and stacked real lines
const BELOW = .95;  // how far the bottom of a fraction may sit from its line
const LEFT = .7;    // a new line starts at least this far back to the left
const UNDER = -.5;  // and its middle is at least this far below the foot of the last one (-.7 joins lines that are written tight)
const MEET = .25;   // a cut-off bit this level with a line belongs to it
const CLEAR = .8;
const FAR = 1.2;     // but not from further away than this
const SMALL = .5;   // anything smaller than this is never a line of its own
function splitLines(strokes) {
  if (!strokes.length) return [];
  const B = strokes.map(boxOf), tall = B.map(([a, b, c, d]) => Math.max(d - b, c - a > 3 * (d - b) ? 0 : (c - a) / 2)).sort((x, y) => x - y);
  const H = Math.max(8, tall[Math.floor(tall.length * .7)]); // about the height of a digit
  const flat = B.map(([a, b, c, d]) => d - b < .35 * H && c - a > .7 * H && c - a > 3 * (d - b));
  // An = is two flat strokes, one above the other: neither is a fraction line
  const twin = (i, j) => flat[i] && flat[j] && shared(B[i][0], B[i][2], B[j][0], B[j][2]) > .5 * Math.min(B[i][2] - B[i][0], B[j][2] - B[j][0]) && Math.abs(B[i][1] - B[j][1]) < .65 * H;
  const bar = B.map((b, i) => flat[i] && !B.some((c, j) => Math.abs(i - j) < 3 && i !== j && twin(i, j)));
  const lines = []; // {ids, box}
  const join = (l, i) => { l.ids.push(i); const b = B[i]; l.box = [Math.min(l.box[0], b[0]), Math.min(l.box[1], b[1]), Math.max(l.box[2], b[2]), Math.max(l.box[3], b[3])]; };
  let now = null;
  // Part of a fraction in this line: the bottom or a late top against its bar, or the bar itself under what is there
  const fraction = (l, i) => l.ids.some(j => {
    const b = B[i], c = B[j], across = shared(b[0], b[2], c[0], c[2]), gap = Math.max(b[1] - c[3], c[1] - b[3]);
    return (bar[j] && across > .5 * Math.max(b[2] - b[0], .1 * H) && gap < BELOW * H && !(b[1] > c[3] && l.ids.some(k => k !== j && k < i - 6 && B[k][1] > c[3] - .1 * H && shared(B[k][0], B[k][2], c[0], c[2]) > 0 && b[1] > B[k][3])))
      || (flat[i] && across > .5 * (c[2] - c[0]) && gap < .7 * H && b[2] - b[0] > .8 * H);
  });
  const level = (l, i) => { const [, y0, , y1] = B[i], h = Math.max(y1 - y0, .3 * H), m = (y0 + y1) / 2; return shared(m - h / 2, m + h / 2, l.box[1], l.box[3]) / h; };
  // How low the line has got near here: writing often drifts, so a line is judged where the pen is
  const near = (l, i) => { const at = l.ids.filter(j => B[j][2] > B[i][0] - 3 * H && B[j][0] < B[i][2] + 3 * H); return at.length ? Math.max(...at.map(j => B[j][3])) : l.box[3]; };
  B.forEach((b, i) => {
    if (!now) { now = { ids: [], box: [...b] }; lines.push(now); return join(now, i); }
    const left = b[0] < now.box[2] - LEFT * H || now.box[2] - now.box[0] < 1.5 * H && b[0] < now.box[2];
    const mid = (b[1] + b[3]) / 2, under = mid > near(now, i) - UNDER * H && b[3] > near(now, i) + .1 * H;
    const clear = b[1] > now.box[3] + CLEAR * H; // well below everything in the line, wherever it starts
    if ((left && under || clear) && !fraction(now, i)) { // a fresh start lower down, unless it belongs to a line that is there already
      const there = lines.filter(l => l !== now && level(l, i) > .6)[0];
      if (there) return join(now = there, i);
      now = { ids: [], box: [...b] }; lines.push(now); return join(now, i);
    }
    // going back to add something to an earlier line
    if (level(now, i) < .2 && !fraction(now, i)) { const back = lines.filter(l => l !== now).sort((p, q) => level(q, i) - level(p, i))[0]; if (back && level(back, i) > .6) return join(back, i); }
    join(now, i);
  });
  // Bits that were cut off a line: level with it, or too small to be a line of their own
  for (let again = true; again;) {
    again = false;
    for (const p of [...lines].sort((p, q) => p.ids.length - q.ids.length)) {
      const ph = Math.max(p.box[3] - p.box[1], .3 * H), size = Math.max(p.box[3] - p.box[1], p.box[2] - p.box[0]);
      const fit = q => { const s = shared(p.box[1], p.box[3], q.box[1], q.box[3]); return s > 0 || size > SMALL * H ? s / Math.min(ph, q.box[3] - q.box[1] || 1) : s > -FAR * H ? MEET + 1 + s / H : -1; };
      const q = lines.filter(q => q !== p).sort((x, y) => fit(y) - fit(x))[0];
      if (!q || fit(q) < MEET) continue;
      for (const i of p.ids) join(q, i);
      lines.splice(lines.indexOf(p), 1); again = true; break;
    }
  }
  return lines.sort((p, q) => (p.box[1] + p.box[3]) - (q.box[1] + q.box[3])).map(l => l.ids);
}
if (typeof module !== 'undefined') module.exports = { splitLines };
