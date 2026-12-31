// Reads lines of handwriting beside the page, so the pen never has to wait for it
importScripts('line.model.js?9edb1080', 'picture.model.js?c45fec5c', 'line.js?df608249', 'picture.js?61c2ad92', 'engine.js?5c1f5b0c');
const net = loadReader(READER);
net.pic = loadPicture(PICTURE, net.tokens); // the second opinion
const isMaths = s => { try { parse(s); return true; } catch { return false; } };
onmessage = ({ data: { id, strokes, known, above } }) =>
  postMessage({ id, got: readLine(net, strokes, known, isMaths, t => (!!above && follows(above, t, true)) || isTrue(t)) });
