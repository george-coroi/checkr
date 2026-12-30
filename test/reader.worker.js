// Reads lines of handwriting beside the page, so the pen never has to wait for it
importScripts('../line.model.js?6a778fa7', 'line.js?1e8e68b7', 'engine.js?1f535055');
const net = loadReader(READER);
const isMaths = s => { try { parse(s); return true; } catch { return false; } };
onmessage = ({ data: { id, strokes, known, above } }) =>
  postMessage({ id, got: readLine(net, strokes, known, isMaths, t => (!!above && follows(above, t, true)) || isTrue(t)) });
