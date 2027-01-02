// Reads lines of handwriting beside the page, so the pen never has to wait for it
importScripts('line.model.js?bd6e3dc6', 'picture.model.js?a53efaa8', 'sense.model.js?25c6398d', 'line.js?e257d1bd', 'picture.js?1e8b9428', 'sense.js?31f357d2', 'page.js?f198745d', 'engine.js?6fafd57d');
const net = loadReader(READER);
net.pic = loadPicture(PICTURE, net.tokens); // the second opinion
const small = loadSense(SENSE, net.tokens); // the small model, which knows how working goes
READER.data = PICTURE.data = SENSE.data = ''; // 40 MB of text that is not needed any more
// Either one line to read, or a page of guesses to choose between
onmessage = ({ data: { id, strokes, known, above, page } }) =>
  postMessage({ id, got: page ? readPage(page, judgePage, { likely: small.likely }) : readLine(net, strokes, known, isMaths, t => (!!above && follows(above, t, true)) || isTrue(t)) });
