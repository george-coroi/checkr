# Training the line reader

Only needed to retrain. The app just uses `line.model.js`.

1. Python 3.12 with PyTorch. Get `mathwriting-2024.tgz` from Google Research and make `uji_train.json` from UJI Pen Characters v2.
2. `prep.py` turns the ink into pieces, `gen.py 160000 7 gcse2.npz` makes GCSE-style lines, `unpack.py` lays them out on disk.
3. `train.py --bs 256 --steps 26000 --out m.pt` (add `--gpu` for a graphics card), then `export.py m.pt line.model.js ""`.

`guard.py` matters: it caps memory and stops the program if the PC runs short. Without it, training once took the whole PC down.
`k.wat` is the source of the WebAssembly in `line.js`.
