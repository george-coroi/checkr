// Run: node scripts.test.mjs   The scripts share one page, so no two may use the same top-level name,
// and everything the page loads must also be saved for use offline.
import fs from 'node:fs';
import { stamped, PAGES } from './stamp.mjs';
const page = fs.readFileSync('index.html', 'utf8'), saved = fs.readFileSync('sw.js', 'utf8');
const files = [...page.matchAll(/<script src="([^"]+)"/g)].map(m => m[1].split('?')[0]), seen = {}, bad = [];
for (const f of files) for (const [, name] of fs.readFileSync(f, 'utf8').matchAll(/^(?:async )?(?:function|const|let|class) ([\w$]+)/gm)) {
  if (seen[name]) bad.push(`${name} is in both ${seen[name]} and ${f}`);
  seen[name] = f;
}
for (const f of [...files, 'style.css', 'icon.png', 'manifest.json']) if (!saved.includes(`'${f}'`)) bad.push(`${f} is missing from sw.js`);
for (const p of PAGES) { const html = fs.readFileSync(p, 'utf8'); if (stamped(html) !== html) bad.push(`${p} names old versions of its files. Run: node stamp.mjs`); }
console.log(bad.join('\n') || `${files.length} scripts, no clashes, all saved offline`);
process.exit(bad.length ? 1 : 0);
