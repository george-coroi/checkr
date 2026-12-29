// Run before publishing: node stamp.mjs   Puts a fingerprint of each file in the pages that load it (app.js?1a2b3c4d),
// so a page can only ever run with the code it was published with. scripts.test.mjs fails if this was forgotten.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const here = f => new URL(f, import.meta.url);
const print = f => createHash('sha256').update(fs.readFileSync(here(f), 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 8);
export const stamped = text => text.replace(/(src|href)="([\w.]+\.(?:js|css))(?:\?\w+)?"/g, (_, a, f) => `${a}="${f}?${print(f)}"`)
  .replace(/'([\w.]+\.js)\?\w+'/g, (_, f) => `'${f}?${print(f)}'`); // and files that one script loads from another
export const PAGES = ['reader.worker.js', 'app.js', 'index.html', 'write.html']; // in this order: each names the ones before
if (process.argv[1]?.endsWith('stamp.mjs')) for (const p of PAGES) fs.writeFileSync(here(p), stamped(fs.readFileSync(here(p), 'utf8')));
