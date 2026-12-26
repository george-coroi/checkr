# checkr

Write out your algebra. If a line does not follow from the one above, a quiet ? appears next to it. It nudges you towards a slip; it never gives the answer.

**Open it:** https://george-coroi.github.io/checkr/

- Works with a pen, a finger or a keyboard. Two-finger tap to undo, three-finger tap to redo.
- On an iPad, open it in Safari, then Share, then Add to Home Screen.
- Notes sit in a list you can search and sort into folders, like Apple Notes.
- clicker, a pop-up scientific calculator with exact fractions, roots and π.
- The live ? only speaks up about handwriting it is sure it read. Check, at the end, looks at every line.
- Your writing stays on your device. There is no account and no server.

Checking is plain maths (`engine.js`), with no AI. Handwriting is read on the device by a small neural network (`model.js`) and some layout rules (`ink.js`).

Topics it follows are listed, with examples, in `topics.test.mjs`.

Tests: `node engine.test.mjs`, `node topics.test.mjs`, `node ink.test.mjs`, `node calc.test.mjs` and `node scripts.test.mjs`. Retraining: see `train/README.md`.

The network learnt from UJI Pen Characters v2 and Pen-Based Recognition of Handwritten Digits, both from the UCI Machine Learning Repository under CC BY 4.0.
