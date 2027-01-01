// Reads lines of handwriting beside the page, so the pen never has to wait for it
importScripts('line.model.js?331c6a17', 'picture.model.js?c45fec5c', 'sense.model.js?25c6398d', 'line.js?9512e772', 'picture.js?1e8b9428', 'sense.js?adbc1b6e', 'page.js?298c1f80', 'engine.js?dcf82530');
const net = loadReader(READER);
net.pic = loadPicture(PICTURE, net.tokens); // the second opinion
const small = loadSense(SENSE, net.tokens); // the small model, which knows how working goes
// Either one line to read, or a page of guesses to choose between
onmessage = ({ data: { id, strokes, known, above, page } }) =>
  postMessage({ id, got: page ? readPage(page, judgePage, { likely: small.likely }) : readLine(net, strokes, known, isMaths, t => (!!above && follows(above, t, true)) || isTrue(t)) });
