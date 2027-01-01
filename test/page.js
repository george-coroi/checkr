// Reads a page as a whole. Each line comes with its few likeliest readings; here the maths helps to choose between them.
// A reading that follows from the lines above is likelier than one that does not, because most working is right. But only a little
// help is allowed: a slip that is clearly written must still be found.
// (The numbers were tuned on 500 made pages in real people's signs, half of them with a slip: train/line/pagetune.cjs)
const FOLLOWS = 4;    // how much likelier a reading is if it follows (as a log)
const OPINION = 0.3;   // how much the small model's opinion counts (sense.js), and
const FOLLOWS_TOO = 4; // what following is worth when it has given one. People slip on numbers, hardly ever on letters, so
const NUMBERS_TOO = 2; // it is worth less when the line would need other numbers or signs than the ink shows
const CLASHES = 0;    // and how much less likely if it does not
const TRIES = 32;     // how many ways to read the page are tried. Twice as many hardly ever gave another answer
const guessesOf = lines => lines.map(l => l.alts.length ? l.alts : [['', 0]]);
// lines: [{ alts: [[text, log chance], ...] }], top to bottom. judge(texts) marks a page (engine.js). Returns the likely ways to read the page
function waysToRead(lines, judge, tries = TRIES) {
  const A = guessesOf(lines), first = { at: A.map(() => 0), ink: A.reduce((n, a) => n + a[0][1], 0) };
  // The likeliest combinations first
  const heap = [first], seen = new Set([first.at.join()]), ways = [];
  while (heap.length && ways.length < tries) {
    let k = 0;
    for (let i = 1; i < heap.length; i++) if (heap[i].ink > heap[k].ink) k = i;
    const way = heap.splice(k, 1)[0];
    if (way.ink < first.ink - 9) break;
    ways.push(way);
    way.at.forEach((n, i) => {
      if (n + 1 >= A[i].length) return;
      const at = way.at.with(i, n + 1), key = at.join();
      if (!seen.has(key)) { seen.add(key); heap.push({ at, ink: way.ink - A[i][n][1] + A[i][n + 1][1] }); }
    });
  }
  for (const way of ways) { way.texts = way.at.map((n, i) => A[i][n][0]); way.marks = judge(way.texts); }
  return ways;
}
// Picks one. said: the small model's opinion of each way, if it has one. Returns the best readings, and for each line the chance that this
// reading is right, that the line is a slip, and that it follows (ink: its chance before the maths had a say)
const lettersAside = text => text.replace(/\p{L}/gu, 'x');
function pickWay(lines, ways, said, { follows = said ? FOLLOWS_TOO : FOLLOWS, numbers = said ? NUMBERS_TOO : FOLLOWS, clashes = CLASHES, sense = OPINION } = {}) {
  const A = guessesOf(lines), plain = A.map(a => a.map(([t]) => lettersAside(t) === lettersAside(a[0][0])));
  let top = -Infinity;
  ways.forEach((way, k) => {
    way.score = way.ink + way.marks.reduce((n, m, i) => n + (m === 'ok' ? (plain[i][way.at[i]] ? follows : numbers) : m === 'wrong' ? -clashes : 0), 0) + (said ? sense * said[k] : 0);
    top = Math.max(top, way.score);
  });
  const all = ways.reduce((n, w) => n + (w.p = Math.exp(w.score - top)), 0), best = ways.find(w => w.score === top), share = f => ways.reduce((n, w) => n + (f(w) ? w.p : 0), 0) / all;
  return A.map((a, i) => ({ text: a[best.at[i]][0], ink: Math.exp(a[best.at[i]][1]), mark: best.marks[i], right: share(w => w.at[i] === best.at[i]), slip: share(w => w.marks[i] === 'wrong'), ok: share(w => w.marks[i] === 'ok') }));
}
// A page of texts marked by the engine: 'wrong', 'ok' or something else for each line
const judgePage = texts => { const a = across(mark, texts), b = across(review, texts); return a.map((m, i) => (b[i].is === 'wrong' || b[i].is === 'note') && !b[i].maybe ? 'wrong' : m.is === 'ok' || m.fact || m.is === 'carried' ? 'ok' : m.is); };
// Both at once. likely(texts) is the small model
function readPage(lines, judge, { likely, tries, ...how } = {}) {
  const ways = waysToRead(lines, judge, tries);
  return pickWay(lines, ways, likely && ways.map(w => likely(w.texts)), how);
}
if (typeof module !== 'undefined') module.exports = { waysToRead, pickWay, readPage };
