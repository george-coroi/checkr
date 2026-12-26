# checkr

Write out your algebra, press Check, and find the line that went wrong. It nudges you towards a slip; it never gives the answer.

**Open it:** https://george-coroi.github.io/checkr/

- Works with a pen, a finger or a keyboard. Two-finger tap to undo, three-finger tap to redo.
- On an iPad, open it in Safari, then Share, then Add to Home Screen.
- Notes sit in a list you can search and sort into folders, like Apple Notes.
- clicker, a pop-up scientific calculator with the keys of a Casio fx-83GTX. (Not made by or linked to Casio.) Its screen uses the VT323 font, under the SIL Open Font Licence in `fonts/OFL.txt`.
- Your writing stays on your device. There is no account and no server.

Checking is plain maths (`engine.js`), with no AI. Handwriting is read on the device by a small neural network (`model.js`) and some layout rules (`ink.js`).

Tests: `node engine.test.mjs` and `node calc.test.mjs`. Retraining: see `train/README.md`.

The network learnt from UJI Pen Characters v2 and Pen-Based Recognition of Handwritten Digits, both from the UCI Machine Learning Repository under CC BY 4.0.
