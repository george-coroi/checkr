// Run: node page.test.mjs   Reading a page as a whole: the maths may settle a doubt, but must not hide a slip that is clearly written
import page from './page.js';
import engine from './engine.js';
const judge = texts => { const a = engine.across(engine.mark, texts), b = engine.across(engine.review, texts); return a.map((m, i) => b[i].is === 'wrong' || b[i].is === 'note' ? 'wrong' : m.is === 'ok' || m.fact || m.is === 'carried' ? 'ok' : m.is); };
const read = (...lines) => page.readPage(lines.map(l => ({ alts: (Array.isArray(l) ? l : [[l, 1]]).map(([t, p]) => [t, Math.log(p)]) })), judge);
let bad = 0; const is = (name, ok) => { if (!ok) { bad++; console.log('FAILED', name); } };
let r = read([['8x + 8 = 38', .6], ['8x + 8 = 48', .4]], '8x = 40', 'x = 5');
is('line 2 helps to read line 1', r[0].text === '8x + 8 = 48' && r[1].slip < .1 && r[1].ok > .9);
r = read('8x + 8 = 48', [['8x = 38', .97], ['8x = 40', .001]]);
is('a clear slip is still a slip', r[1].text === '8x = 38' && r[1].slip > .9);
r = read('8x + 8 = 48', [['8x = 46', .55], ['8x = 40', .45]]);
is('no accusation when the right reading is as likely', r[1].slip < .5);
r = read('3x + 8y = 68', [['4x − 8y = 16', .7], ['9x − 8y = 16', .3]], '7x = 84', 'x = 12');
is('simultaneous equations', r.every(x => x.slip < .1) && r[0].text === '3x + 8y = 68' && r[1].text === '4x − 8y = 16');
is('nothing written', read().length === 0 && read('')[0].text === '');
console.log(bad ? `${bad} FAILED` : 'page: ok'); process.exit(bad ? 1 : 0);
