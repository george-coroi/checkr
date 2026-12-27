# Training the handwriting network

You only need this to retrain; the app itself just uses `model.js`.

1. Make a `data/` folder here with `ujipenchars2.txt`, `pendigits-orig.tra` and `pendigits-orig.tes` (unpacked) from the UCI Machine Learning Repository.
2. `node train.cjs 160 70 11 1 a.json` (about two minutes; repeat with other seeds in place of 11).
3. `node merge.cjs all.json a.json b.json c.json`, then `node export.cjs all.json ../model.js`.

Data: UJI Pen Characters v2, and Pen-Based Recognition of Handwritten Digits. Both are CC BY 4.0, from the UCI Machine Learning Repository.
