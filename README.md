# checkr

Write out your algebra. If a line does not follow from the one above, a quiet ? appears next to it. It nudges you towards a slip; it never gives the answer.

**Open it:** https://george-coroi.github.io/checkr/

- Works with a pen, a finger or a keyboard. Two-finger tap to undo, three-finger tap to redo.
- On an iPad, open it in Safari, then Share, then Add to Home Screen.
- Notes sit in a list you can search and sort into folders, like Apple Notes.
- clicker, a pop-up scientific calculator with exact fractions, roots and π.
- The live ? only speaks up about handwriting it is sure it read. Check, at the end, looks at every line.
- Your writing stays on your device. There is no account and no server.

Checking is plain maths (`engine.js`), with no AI. When a line is wrong, `why.js` tries mistakes students really make on the line above until one gives exactly what was written, so it names the mistake instead of guessing. Handwriting is read on the device by a small transformer (`line.js`, weights in `line.model.js`) that looks at a whole line at once, in the order it was written and again in reading order. Nothing you write is sent anywhere.

Topics it follows are listed, with examples, in `topics.test.mjs`.

Before publishing, run `node stamp.mjs`: it makes each page name the exact version of its files, so an iPad can never run an old page with new code.

Tests: `node engine.test.mjs`, `node topics.test.mjs`, `node school.test.mjs` (right working must never be questioned), `node why.test.mjs` (the right mistake is named and the answer is never given away), `node line.test.mjs`, `node calc.test.mjs` and `node scripts.test.mjs`. Retraining: see `train/line/README.md`.

## Handwriting data

The reader learnt from [MathWriting](https://arxiv.org/abs/2404.10690) by Google Research (CC BY-NC-SA 4.0), the training half of [CROHME 2023](https://zenodo.org/records/8428035) (Nantes Université, RIT, ISICAL, TUAT and Luleå, CC BY-NC-SA 3.0) and UJI Pen Characters v2 from the UCI Machine Learning Repository (CC BY 4.0). Because of the first two, `line.model.js` is shared under CC BY-NC-SA 4.0 and may not be used commercially.

It also learnt from the [write-math symbol data](https://www.martin-thoma.de/write-math/data/) by Martin Thoma, under the [Open Database Licence (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
