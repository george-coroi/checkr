// The iPad hands over some pen points twice: a, b, c and then a, b, c, d. Kept as they come, the ink runs back over itself.
// How many points at the start of `more` are already at the end of `have`
function overlap(have, more) {
  for (let k = Math.min(have.length, more.length); k > 0; k--) if (more.slice(0, k).every((p, i) => { const q = have[have.length - k + i]; return p[0] === q[0] && p[1] === q[1]; })) return k;
  return 0;
}
// A stroke saved before this was known, with its repeats taken out
function once(s) {
  const out = [];
  for (let i = 0; i < s.length;) { const k = overlap(out, s.slice(i, i + 12)); if (k) i += k; else out.push(s[i++]); }
  return out;
}
if (typeof module !== 'undefined') module.exports = { overlap, once };
