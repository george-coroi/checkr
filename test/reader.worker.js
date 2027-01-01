// Reads lines of handwriting beside the page, so the pen never has to wait for it
importScripts('line.model.js?ead51ad9', 'picture.model.js?c45fec5c', 'line.js?f391c244', 'picture.js?61c2ad92', 'engine.js?c70dfa3c');
const net = loadReader(READER);
net.pic = loadPicture(PICTURE, net.tokens); // the second opinion
const isMaths = s => { try { parse(s); return true; } catch { return false; } };
onmessage = ({ data: { id, strokes, known, above } }) =>
  postMessage({ id, got: readLine(net, strokes, known, isMaths, t => (!!above && follows(above, t, true)) || isTrue(t)) });
