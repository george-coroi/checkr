// Reads lines of handwriting beside the page, so the pen never has to wait for it
importScripts('line.model.js?ead51ad9', 'picture.model.js?c45fec5c', 'line.js?054e403b', 'picture.js?61c2ad92', 'engine.js?b1e4620a');
const net = loadReader(READER);
net.pic = loadPicture(PICTURE, net.tokens); // the second opinion
const isMaths = s => { try { parse(s.replace(/^=(?=.)/, '')); return true; } catch { return false; } }; // = 3x + 6 carries on from the line above
onmessage = ({ data: { id, strokes, known, above } }) =>
  postMessage({ id, got: readLine(net, strokes, known, isMaths, t => (!!above && follows(above, t, true)) || isTrue(t)) });
