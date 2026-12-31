// Run: node split.test.mjs   Two tight lines, then a fraction, then a line under it
import split from './split.js';
const bit = (x, y, w = 16, h = 30) => [[x, y], [x + w, y + h / 2], [x, y + h]], dash = (x, y, w) => [[x, y], [x + w, y + 1]];
const page = [bit(0, 0), bit(30, 2), dash(60, 12, 18), dash(60, 20, 18), bit(90, 0), /* 5 */ bit(2, 38), dash(40, 50, 18), dash(40, 58, 18), bit(70, 40), /* 9 */ bit(20, 84), dash(5, 124, 50), bit(20, 130), /* 12 */ bit(0, 178), bit(30, 180), /* 14: a stray mark, far below */ dash(5, 330, 12), /* 15: further down and to the right of it */ bit(60, 420), bit(90, 420)];
const got = JSON.stringify(split.splitLines(page)), want = '[[0,1,2,3,4],[5,6,7,8],[9,10,11],[12,13],[14],[15,16]]';
console.log(got === want ? 'split: ok' : 'FAILED ' + got); process.exit(got === want ? 0 : 1);
