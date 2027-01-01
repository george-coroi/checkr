// Run: node names.test.mjs   Scripts on one page share their names: two of them using the same one stops everything, and no other test sees it.
// So each page's scripts are put together here and read as one
import fs from 'node:fs';
import vm from 'node:vm';
const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const pages = {
  'index.html': [...read('index.html').matchAll(/<script src="([\w.]+)/g)].map(m => m[1]),
  'reader.worker.js': [...[...read('reader.worker.js').match(/importScripts\((.*)\)/)[1].matchAll(/'([\w.]+\.js)/g)].map(m => m[1]), 'reader.worker.js'],
};
let bad = 0;
for (const [page, files] of Object.entries(pages)) {
  try { new vm.Script(files.map(read).join('\n;')); } catch (e) { bad++; console.log('FAILED', page, e.message); }
  if (files.length < 3) { bad++; console.log('FAILED to find the scripts of', page); }
}
console.log(bad ? `${bad} FAILED` : 'names: ok'); process.exit(bad ? 1 : 0);
