# Training the line reader

Only needed to retrain. The app just uses `line.model.js`.

1. Python 3.12 with PyTorch. Get `mathwriting-2024.tgz` from Google Research, `CROHME23.zip` from Zenodo, and make `uji_train.json` from UJI Pen Characters v2.
2. `prep2.py` turns Google's ink into pieces and `unpack.py` lays them out on disk.
3. `conv7.py` reads the CROHME training half: whole lines, and which strokes make which symbol. 13% of its writers are kept back for practice tests (`devset7.py`).
4. `gen7.py real 4 real7`, `gen7.py big 0 big7` and `gen7.py made 170000 made7` make training lines with what people really do on paper: going back to add a sign, crossing out, going over a symbol twice, not lifting the pen, boxes, "a)", units, % and ratios.
5. `train7.py --gpu ...` trains. `keep.sh` runs it, and carries on from the last save if it had to stop.
6. `lm.py` learns which symbols usually follow which. `LM=lm7.json export.py m.pt line.model.js ""` writes the file the app uses.

`guard.py` matters: it caps memory and stops the program if the PC runs short. Without it, training once took the whole PC down.
`order.py` is the same rule as `readingOrder()` in `line.js`. If one changes, so must the other.
`k.wat` is the source of the WebAssembly in `line.js`.
`mine.py` teaches it one person's writing from a `my-writing.json` made on `write.html`. Never commit that file.

The exam is the official CROHME 2016, 2019 and 2023 tests. Never train on them or tune with them.
Tried and dropped: a decoder that re-judges the likely readings, two networks together, blending networks, and reading the line on several slants.
