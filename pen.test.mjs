// Run: node pen.test.mjs
import assert from 'node:assert';
import { createRequire } from 'node:module';
const { overlap, once } = createRequire(import.meta.url)('./pen.js');
const pts = s => [...s].map(c => [c.charCodeAt(0), 0]), str = l => l.map(p => String.fromCharCode(p[0])).join('');
const pen = batches => { const raw = []; for (const b of batches) { const m = pts(b); raw.push(...m.slice(overlap(raw, m))); } return str(raw); };
assert.equal(pen(['abc', 'abcd', 'defg', 'defg', 'h']), 'abcdefgh'); // batches that grow, and batches that repeat
assert.equal(pen(['abc', 'def']), 'abcdef');
assert.equal(str(once(pts('abcabcddefgdefghi'))), 'abcdefghi');
assert.equal(str(once(pts('abcba'))), 'abcba'); // really going back is kept
assert.deepEqual(once([]), []);
console.log('pen: ok');
