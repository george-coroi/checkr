// Names the mistake. Each rule below is something students really do. It is tried on the line above, and when it gives exactly
// what was written, that is what happened. So nothing is guessed, and it stops short of the right line.
// Uses the reading and comparing in engine.js.

const mistake = (() => {
  const plain_ = n => !varsOf(n).size, val = n => value(n, {}), N1 = ['num', 1];
  const times = (a, b) => ['*', a, b], minus = n => ['*', ['num', -1], n];
  const isMinus = n => (n[0] === '*' && n[1][0] === 'num' && n[1][1] === -1) || (n[0] === 'num' && n[1] < 0);
  const size = n => n[0] === 'num' ? ['num', Math.abs(n[1]), n[2]] : isMinus(n) ? n[2] : n;
  const isSum = n => n[0] === '+' || n[0] === '-', isFrac = n => n[0] === '/';
  const int = n => n[0] === 'num' && Number.isInteger(n[1]);

  // ---------- writing maths out ----------
  const digits_ = n => n[2] ? n[1].toFixed(n[2]) : near(n[1], Math.PI) ? 'π' : String(+n[1].toPrecision(10));
  function show(n, tight = 0) { // tight: 0 anywhere, 1 after a sign, 2 inside a product, 3 under a power
    const wrap = (s, level) => level < tight ? `(${s})` : s;
    if (n[0] === 'num') return n[1] < 0 ? wrap(`−${digits_(size(n))}`, 0) : digits_(n);
    if (n[0] === 'var') return words.get(n[1]) || n[1];
    if (n[0] === 'fn') return n[1] === 'sqrt' ? `√${show(n[2], 3)}` : n[1] === 'cbrt' ? `∛${show(n[2], 3)}` : `${n[1]}(${show(n[2])})`;
    if (n[0] === '^') return show(n[1], 4) + (int(n[2]) || (isMinus(n[2]) && int(size(n[2]))) ? [...String(val(n[2]))].map(c => c === '-' ? '⁻' : SUP[c]).join('') : `^(${show(n[2])})`);
    if (isSum(n)) return wrap(`${show(n[1])} ${n[0] === '+' ? '+' : '−'} ${show(n[2], 1)}`, 0);
    if (isMinus(n)) return wrap(`−${show(n[2], 2)}`, 0);
    if (n[0] === '*') {
      const signed = /^[\d.]/.test(show(n[2], 2)) || (n[2][0] === '/' && plain_(n));
      return wrap(show(n[1], 1.5) + (signed ? ' × ' : '') + show(n[2], signed ? 1.5 : 2), 2);
    }
    if (n[0] === '/') {
      const small = t => t[0] === 'num' && !t[2] || t[0] === 'var';
      return small(n[1]) && small(n[2]) ? wrap(`${show(n[1])}/${show(n[2])}`, 2.5) : isFrac(n[1]) || isFrac(n[2]) || (plain_(n) && !isSum(n[1]) && !isSum(n[2])) ? wrap(`${show(n[1], 2)} ÷ ${show(n[2], 2.6)}`, 1.7) : wrap(`(${show(n[1])})/(${show(n[2])})`, 2.5);
    }
    return '';
  }
  const list = xs => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`;

  // ---------- mistakes with one part of a sum ----------
  // Each gives [what they did instead, how likely, the kind of slip, what to say]
  function* atNode(n, top) {
    const [op, A, B] = n;
    if (op === 'fn' && A === 'sqrt') {
      const a = B;
      yield [['/', a, ['num', 2]], 7, 'root', `That is half of ${show(a)}. A square root asks what multiplied by itself makes ${show(a)}.`];
      if (isSum(a)) yield [[a[0], ['fn', 'sqrt', a[1]], ['fn', 'sqrt', a[2]]], 7, 'root', `You took the root of each part. A root cannot be split over a + or −: work out ${show(a)} first.`];
      yield [a, 4, 'root', `The square root of ${show(a)} still needs working out.`];
      return;
    }
    if (!B || !Array.isArray(A)) return;
    const a = show(A, 1), b = show(B, 1), fA = isFrac(A), fB = isFrac(B), nums = plain_(n);
    if (op === '+' || op === '-') {
      const adding = op === '+', did = adding ? 'added' : 'took away', other = adding ? '-' : '+';
      if (isMinus(B)) {
        yield [[op, A, size(B)], 9, 'negative', adding ? `Adding a negative is the same as taking away. You added ${show(size(B))} instead.` : `There are two minuses together there. Taking away a negative is adding, but you took ${show(size(B))} away.`];
      } else yield [[other, A, B], 8, isMinus(A) ? 'negative' : 'sum', adding ? `It looks as if you took ${b} away. It should be added.` : `It looks as if you added ${b}. It should be taken away.`];
      if (isMinus(A)) {
        yield [[op, size(A), B], 7, 'negative', `The minus in front of ${show(size(A))} got lost.`];
        if (!isMinus(B)) yield [minus(['+', size(A), size(B)]), adding ? 8.5 : 6, 'negative', `You put ${show(size(A))} and ${show(size(B))} together and kept the minus. Start at ${show(A)} on a number line: which way do you move?`];
      }
      if (!adding) yield [['-', B, A], 6, 'negative', `That is ${b} − ${a}. The order matters when you take away: it is ${a} − ${b}.`];
      if (!adding && isSum(B)) yield [[B[0] === '+' ? '+' : '-', ['-', A, B[1]], B[2]], 9, 'bracket', `The minus in front of the bracket changes the sign of everything inside. It reached ${show(B[1])} but not ${show(B[2])}.`];
      if (nums) yield* columns(op, A, B);
      if (nums && adding && !fA && !fB && !isMinus(B)) yield [times(A, B), 5, 'sum', `It looks as if you multiplied ${a} and ${b}. They should be added.`];
      const mA = mixedOf(A), mB = mixedOf(B);
      if (mA && mB) yield [['+', [op, mA.w, mB.w], ['/', [op, mA.f[1], mB.f[1]], [op, mA.f[2], mB.f[2]]]], 10, 'fraction', `The whole numbers are fine, but in the fractions you ${did} the bottoms as well as the tops. Bottoms are never ${adding ? 'added' : 'taken away'}.`];
      if (mA && mB && !adding) yield [['+', ['-', mA.w, mB.w], ['-', mB.f, mA.f]], 10, 'fraction', `${show(mA.f)} is smaller than ${show(mB.f)}, and you took them away the other way round. Borrow 1 from the ${show(mA.w)}, or make both into top-heavy fractions.`];
      if (adding && int(A) && fB && int(B[1]) && int(B[2])) { // 4⅔ into 14/3, or 3 7/21 made simpler
        const [w, t, u] = [A[1], B[1][1], B[2][1]];
        yield [A, 8, 'fraction', `That is only the ${w}. The ${t}/${u} has to go on as well.`];
        yield [B, 8, 'fraction', `The ${w} ${w === 1 ? 'whole one has' : 'whole ones have'} gone missing.`];
        if (w > 1) yield [['/', ['num', w * t], ['num', u]], 8, 'fraction', `You multiplied ${w} by ${t}. Each whole one is ${u}/${u}, so how many of those do ${w} whole ones make?`];
        yield [['/', ['num', +`${w}${t}`], ['num', u]], 9, 'fraction', `You put ${w} and ${t} side by side. Each whole one is ${u}/${u}, so how many of those do ${w} whole ones make?`];
        yield [['/', ['num', w * t + u], ['num', u]], 9, 'fraction', `You multiplied by the top and added the bottom. It is the other way round.`];
        for (let k = 2; k <= 12; k++) if (w % k === 0) yield [['+', ['num', w / k], B], 7, 'fraction', `Only the fraction part gets simpler. The ${w} whole ones stay as ${w}.`];
      }
      if (fA && fB) {
        const [p, q, r, s] = [A[1], A[2], B[1], B[2]], tops = [op, p, r], tt = times(p, r);
        yield [['/', tt, times(q, s)], 8, 'fraction', `You multiplied the fractions. These are being ${adding ? 'added' : 'taken away'}.`];
        if (sameExpr(q, s)) yield [['/', tt, q], 7, 'fraction', `You multiplied the tops. They should be ${adding ? 'added' : 'taken away'}.`];
        yield [['/', [other, p, r], [other, q, s]], 6, 'fraction', `You ${adding ? 'took away' : 'added'} the tops and the bottoms. Make the bottoms the same first, then only the tops change.`];
        yield [['/', tops, [op, q, s]], 10, 'fraction', `You ${did} the tops and ${did} the bottoms. Bottoms are never ${adding ? 'added' : 'taken away'}: make them the same first, then only the tops change.`];
        if (!sameExpr(q, s)) {
          yield [['/', tops, s], 8, 'fraction', `You ${did} the tops as they were and kept ${show(s)} on the bottom. ${show(A)} has to be changed to have ${show(s)} on the bottom too, and that changes its top.`];
          yield [['/', tops, q], 8, 'fraction', `You ${did} the tops as they were and kept ${show(q)} on the bottom. ${show(B)} has to be changed to have ${show(q)} on the bottom too, and that changes its top.`];
          yield [['/', tops, times(q, s)], 8, 'fraction', `The new bottom is fine, but the tops have to change with it. You ${did} ${show(p)} and ${show(r)} as they were.`];
        } else yield [['/', tops, times(q, s)], 7, 'fraction', `The bottoms were already the same, so they stay as they are. You multiplied them.`];
      } else if (nums && (fA || fB) && int(fA ? B : A)) {
        const f = fA ? A : B, k = fA ? B : A;
        yield [['/', fA ? [op, f[1], k] : [op, k, f[1]], f[2]], 8, 'fraction', `You ${adding ? 'added' : 'used'} ${show(k)} on the top only. ${show(k)} is ${show(k)}/1, so it needs the same bottom as ${show(f)} first.`];
      }
      if (!nums && adding) { // d + d + d is not d³
        const all = addends(n).map(alone), groups = new Map();
        if (all.every(Boolean)) {
          all.forEach(t => groups.set(t.key, [...groups.get(t.key) || [], t]));
          const sets = [...groups], same = sets.filter(([k, g]) => k && g.length > 1 && g.every(t => near(t.k, 1)));
          if (same.length && all.length < 9) {
            const powered = ([k, g], on) => on ? ['^', g[0].tree, ['num', g.length]] : times(['num', g.length], g[0].tree), rest = sets.filter(g => !same.includes(g)).map(([, g]) => times(['num', g.reduce((s, t) => s + t.k, 0)], g[0].tree)), [, g] = same[0], l = show(g[0].tree);
            for (const which of [same, ...same.map(x => [x])]) yield [[...same.map(x => powered(x, which.includes(x))), ...rest].reduce((s, t) => ['+', s, t]), 10, 'terms', `${l}${raisedTo(g.length)} means ${Array(Math.min(g.length, 5)).fill(l).join(' × ')}. Here they are being added.`];
          }
        }
      }
      if (!nums && top) { // 6x − 2y + 3y: every sign taken as +
        const all = addends(n).map(alone);
        if (all.every(Boolean) && all.some(t => t.k < 0)) { const sum = new Map(); all.forEach(t => sum.set(t.key, [(sum.get(t.key)?.[0] || 0) + Math.abs(t.k), t.tree])); yield [[...sum.values()].map(([k, t]) => times(['num', k], t)).reduce((s, t) => ['+', s, t]), 8, 'sign', 'You added everything up. The sign in front of each term belongs to it, and some of these are being taken away.']; }
      }
      { // 3 × 10⁴ − 2 × 10⁵
        const p = powerOf(A), q = powerOf(B);
        if (p && q && p.of[0] === 'num' && sameExpr(p.of, q.of) && !near(p.e, q.e)) yield [times([op, p.c, q.c], ['^', p.of, ['num', adding ? p.e + q.e : p.e - q.e]]), 10, 'power', `You ${did} the powers as well as the numbers in front. The powers have to match before you can ${adding ? 'add' : 'take away'}, and then they stay as they are.`];
      }
      if (!nums) { // 3x + 2 is not 5x
        const p = alone(A), q = alone(B), k = p && q && (adding ? p.k + q.k : p.k - q.k);
        if (p && q) {
          const letters = [...p.key ? [p.tree] : [], ...q.key ? [q.tree] : []];
          if (p.key !== q.key) {
            const why = `${a} and ${b} are not like terms, so they cannot be put together.`;
            yield [letters.reduce(times, ['num', k]), 9, 'terms', why];
            for (const t of letters) yield [times(['num', k]  , t), 8, 'terms', why];
            yield [letters.reduce(times, ['num', p.k * q.k]), 5, 'terms', `You multiplied ${a} and ${b}. The sign between them is ${adding ? '+' : '−'}.`];
          } else if (p.key) { yield [['num', k], 8, 'terms', `The ${show(p.tree)} has gone missing. ${a} ${adding ? '+' : '−'} ${b} is still some number of ${show(p.tree)}s.`]; yield [times(['num', k], times(p.tree, p.tree)), 9, 'terms', `${adding ? 'Adding' : 'Taking away'} like terms does not change the power. ${a} ${adding ? '+' : '−'} ${b} is still in ${show(p.tree)}.`]; }
        }
      }
      return;
    }
    if (op === '*') {
      if (isMinus(n)) {
        yield [B, 7, 'negative', isSum(B) ? 'The minus in front of the bracket has got lost. It changes the sign of everything inside.' : 'The minus in front has got lost.'];
        if (!isSum(B)) return;
      } else if (isMinus(A) && isMinus(B)) yield [minus(times(size(A), size(B))), 9, 'negative', `${show(A)} and ${show(B)} are both negative. Two negatives multiply to make a positive.`];
      else if (isMinus(A) || isMinus(B)) yield [times(size(A), size(B)), 9, 'negative', signs(A, B)];
      for (const [k, p] of [[A, B], [B, A]]) if (p[0] === '^' && plain_(p[2]) && val(p[2]) > 0 && k[0] !== '^') yield [['^', times(k, p[1]), p[2]], 9, 'order', `You multiplied by ${show(k)} before using the power. The ${raisedTo(val(p[2]))} belongs to the ${show(p[1], 4)} only, so do that first.`];
      if (nums && !fA && !fB && !isMinus(A) && !isMinus(B)) for (const [t] of columns('+', A, B)) yield [t, 7, 'sum', 'It looks as if you added. This one is ×.'];
      if (fA && fB || nums) {
        if (fA && fB) {
          const [p, q, r, s] = [A[1], A[2], B[1], B[2]];
          yield [['/', ['+', times(p, s), times(q, r)], times(q, s)], 8, 'fraction', 'That is what you do to add fractions. To multiply, go straight across: top × top and bottom × bottom.'];
          yield [['/', times(p, r), ['+', q, s]], 9, 'fraction', 'The tops are multiplied, but you added the bottoms. They are multiplied too.'];
          yield [['/', ['+', p, r], times(q, s)], 9, 'fraction', 'The bottoms are multiplied, but you added the tops. They are multiplied too.'];
          yield [['/', times(p, s), times(q, r)], 9, 'fraction', 'You flipped a fraction, which is for dividing. To multiply, go straight across: top × top and bottom × bottom.'];
          if (sameExpr(q, s)) yield [['/', times(p, r), q], 8, 'fraction', 'When fractions are multiplied, the bottoms are multiplied as well, even when they are the same.'];
          yield [['/', ['+', p, r], ['+', q, s]], 5, 'fraction', 'You added across. These are being multiplied: top × top and bottom × bottom.'];
        } else if (fA || fB) {
          const f = fA ? A : B, k = fA ? B : A;
          yield [f, 9, 'fraction', `You multiplied the top and the bottom by ${show(k)}, and that leaves a fraction the same size. Only the top is multiplied.`];
          if (int(f[1]) && f[1][1] > 1) yield [['/', k, f[2]], 9, 'fraction', `That is 1/${show(f[2])} of ${show(k)}. You want ${show(f[1])} of those.`];
          yield [times(k, f[1]), 7, 'fraction', `You multiplied by the top, but did not divide by the ${show(f[2])}.`]; yield [['/', k, f[1]], 6, 'fraction', `You divided by the top. The bottom, ${show(f[2])}, says how many equal parts to split it into.`];
          yield [['/', f[1], times(f[2], k)], 8, 'fraction', `You multiplied the bottom by ${show(k)}, which makes it smaller. It is the top that gets multiplied.`];
          yield [['+', A, B], 5, 'fraction', `It looks as if you added ${show(k)}. This is ${show(k)} lots of ${show(f)}.`];
        } else yield [['+', A, B], 8, 'sum', `That is ${a} + ${b}. This one is ×.`];
        if (nums) yield [['/', A, B], 5, 'sum', `It looks as if you divided. This one is ×.`];
        const all = factors(n);
        if (all.length > 2) yield [all.reduce((s, t) => ['+', s, t]), 8, 'sum', `You added ${list(all.map(t => show(t)))}. They are multiplied.`];
      }
      for (const [k, s] of [[A, B], [B, A]]) if (mixedOf(s) && !isSum(k)) { // 1⅔ × 2
        const { w, f } = mixedOf(s), whole_ = `${show(w)} ${show(f)}`;
        yield [['+', times(k, w), f], 10, 'fraction', `The ${show(k)} multiplies all of ${whole_}. It reached the ${show(w)}, but not the ${show(f)}.`];
        yield [['+', w, times(k, f)], 9, 'fraction', `The ${show(k)} multiplies all of ${whole_}. It reached the ${show(f)}, but not the ${show(w)}.`];
      } else if (isSum(s) && !isSum(k)) { // a bracket
        const [, x, y] = s, K = isMinus(n) ? 'minus' : show(k), inside = `${show(x)}`, last = `${s[0] === '-' ? '−' : ''}${show(y, 1)}`;
        yield [[s[0], times(k, x), y], 10, 'bracket', `The ${K} outside multiplies everything in the bracket. It reached ${inside}, but not ${last}.`];
        yield [[s[0], x, times(k, y)], 8, 'bracket', `The ${K} outside multiplies everything in the bracket. It reached ${last}, but not ${inside}.`];
        yield [[s[0] === '+' ? '-' : '+', times(k, x), times(k, y)], 8, 'negative', `The sizes are right, but not the sign of the last part. It comes from ${K} × ${s[0] === '-' ? `(${last})` : last}.`];
        const added = `You multiplied ${K} by ${inside}, but then added ${K} to ${last}. It multiplies both.`;
        yield [['+', times(k, x), ['+', k, s[0] === '-' ? minus(y) : y]], 9, 'bracket', added]; yield [[s[0], times(k, x), ['+', k, y]], 8, 'bracket', added]; yield [[s[0], times(k, x), ['-', k, y]], 7, 'bracket', added]; yield [['-', times(k, x), k], 5, 'bracket', added];
        yield [[s[0], ['+', k, x], times(k, y)], 9, 'bracket', `You multiplied ${K} by ${last}, but added it to ${inside}. It multiplies both.`];
        yield [[s[0], ['+', k, x], y], 8, 'bracket', `You added ${K} to ${inside}. The ${K} outside multiplies everything in the bracket.`];
        if (!plain_(k)) for (const [t, score, kind, say] of atNode(times(k, x), false)) { yield [[s[0], t, times(k, y)], score - 1, kind, say]; yield [[s[0], t, y], score - 2, kind, say]; }
      }
      if (isSum(A) && isSum(B)) {
        const s = p => p[0] === '-' ? minus(p[2]) : p[2];
        yield [['+', times(A[1], B[1]), times(s(A), s(B))], 10, 'bracket', 'You multiplied the first terms together and the last terms together. Every term in one bracket multiplies every term in the other, so there are four pairs.'];
        yield [['+', times(A[1], B[1]), ['+', s(A), s(B)]], 5, 'bracket', `The last terms are multiplied together as well, not added.`];
        yield [['+', ['+', times(A[1], B[1]), ['+', times(A[1], s(B)), times(s(A), B[1])]], ['+', s(A), s(B)]], 9, 'bracket', `The first three parts are right, but ${show(s(A))} and ${show(s(B))} are multiplied, not added.`];
        yield [['+', times(A[1], B[1]), ['+', ['+', times(A[1], size(s(B))), times(size(s(A)), B[1])], times(size(s(A)), size(s(B)))]], 8, 'negative', 'The sizes are right, but the minus signs have been left out.'];
        yield [['+', times(A[1], B[1]), ['-', ['+', times(A[1], s(B)), times(s(A), B[1])], times(s(A), s(B))]], 8, 'negative', `Three of the four parts are right. Look at the sign of ${show(s(A))} × ${show(s(B))}.`];
      }
      // powers of the same thing
      const p = powerOf(A), q = powerOf(B);
      if (p && q && sameExpr(p.of, q.of) && !near(p.k * q.k, 0)) {
        const c = times(p.c, q.c), pw = e => times(c, ['^', p.of, ['num', e]]), o = show(p.of);
        if (!near(p.e, 1) || !near(q.e, 1)) yield [pw(p.e * q.e), 10, 'power', `You multiplied the powers. ${o}${raisedTo(p.e)} × ${o}${raisedTo(q.e)} means more ${o}s multiplied together, so the powers are added.`];
        if (plain_(p.of)) yield [times(c, ['^', times(p.of, p.of), ['num', p.e + q.e]]), 9, 'power', `Adding the powers is right, but the ${o} stays as ${o}. You multiplied those too.`];
        yield [times(['+', p.c, q.c], ['^', p.of, ['num', p.e + q.e]]), 7, 'terms', `The powers are fine, but the numbers in front are multiplied, not added.`];
        if (!plain_(p.of)) yield [times(c, p.of), 7, 'power', `${o} × ${o} is ${o}², not ${o}.`];
        if (!plain_(p.of)) {
          const e = p.e + q.e, one1 = near(p.e, 1) && near(q.e, 1);
          yield [times(c, times(['num', e]  , p.of)), one1 ? 8 : 9, 'power', one1 ? `2${o} is ${o} + ${o}. This is ${o} × ${o}.` : `${say_(e)}${o} means ${say_(e)} lots of ${o}. These are ${o}s multiplied together, so how is that written?`];
          yield [times(c, times(['num', p.e * q.e]  , p.of)), 8, 'power', `You multiplied by the powers. ${o}${raisedTo(p.e)} means ${o}s multiplied together, not lots of ${o}.`];
          yield [['+', A, B], 8, 'terms', `You added them. ${show(A)} and ${show(B)} are being multiplied.`];
        }
      }
      if (!nums) {
        const f = factors(n), k = f.filter(plain_), v = f.filter(t => !plain_(t));
        if (k.length === 1 && v.length === 1 && int(k[0]) && k[0][1] > 1) yield [['^', v[0], k[0]], 9, 'power', `${show(v[0])}${raisedTo(k[0][1])} means ${Array(Math.min(k[0][1], 5)).fill(show(v[0])).join(' × ')}. This is ${show(k[0])} lots of ${show(v[0])}.`];
        if (k.length > 1 && v.length) {
          const c = k.reduce(times), l = v.reduce(times);
          yield [['+', c, l], 8, 'terms', 'Everything here is multiplied together, so there should be no + in the answer.'];
          if (k.every(int)) yield [times(['num', +k.map(t => show(t)).join('')], l), 9, 'terms', `You wrote ${list(k.map(t => show(t)))} side by side. They are multiplied.`];
          yield [times(k.reduce((s, t) => ['+', s, t]), l), 8, 'terms', `You added the numbers in front. ${list(k.map(t => show(t)))} are multiplied.`];
          for (const t of v) yield [times(times(c, l), t), 6, 'power', `${show(l)} is each letter once. A ² would mean ${show(t)} × ${show(t)}, and there is only one ${show(t)}.`];
        }
      }
      return;
    }
    if (op === '/') {
      if (!nums && !isSum(A) && !isSum(B) && !fA && !fB) {
        yield [['/', B, A], 9, 'undo', `That is ${b} ÷ ${a}. The one being divided goes on top.`];
        yield [times(A, B), 7, 'undo', `That is ${a} × ${b}. This is a division.`];
      }
      if (fA && fB) {
        yield [['/', B, A], 9, 'fraction', 'You flipped the first fraction. It is the second one, the one you are dividing by, that gets flipped.'];
        yield [times(A, B), 9, 'fraction', 'You multiplied without flipping the second fraction first.'];
      } else if (nums && fA) {
        yield [times(A, B), 9, 'fraction', `That is ${b} times bigger than ${show(A)}. Dividing by ${b} should make it smaller. A smaller bottom makes a fraction bigger, not smaller.`];
        yield [['/', B, A], 7, 'fraction', `You flipped ${show(A)}. It is what you are dividing by, ${b}, that gets flipped.`];
        yield [A, 9, 'fraction', `You did the same to the top and the bottom, and that leaves a fraction the same size. Dividing by ${b} should make it smaller.`];
        yield [['/', A, times(B, B)], 6, 'fraction', `You divided by ${b} twice: once on the top and once on the bottom.`];
      } else if (nums && fB) {
        yield [['/', B, A], 9, 'fraction', `You flipped the wrong one. ${a} stays as it is, and ${show(B)} gets flipped.`];
        yield [['/', ['/', N1, A], B], 9, 'fraction', `You flipped both. ${a} stays as it is, and only ${show(B)} gets flipped.`];
        yield [times(A, B), 8, 'fraction', `You multiplied by ${show(B)} without flipping it. How many ${show(B)}s fit into ${a}?`];
      } else if (nums) {
        yield [['/', B, A], top ? 9 : 5, 'sum', `That is ${b} ÷ ${a}. It is the other way round.`];
        if (!isMinus(A) || !isMinus(B)) yield [times(A, B), 6, 'sum', 'It looks as if you multiplied. This is a division.'];
        yield [['-', A, B], 6, 'sum', `That is ${a} − ${b}. The line above divides.`]; yield [['-', B, A], 6, 'sum', `That is ${b} − ${a}. The line above divides.`];
      }
      if (isMinus(A) !== isMinus(B)) yield [['/', size(A), size(B)], 9, 'negative', signs(A, B)];
      if (isMinus(A) && isMinus(B)) yield [minus(['/', size(A), size(B)]), 9, 'negative', 'A negative divided by a negative is positive.'];
      const p = powerOf(A), q = powerOf(B);
      if (p && q && sameExpr(p.of, q.of)) {
        const c = ['/', p.c, q.c], o = show(p.of);
        if (q.e) yield [times(c, ['^', p.of, ['num', p.e / q.e]]), 10, 'power', `You divided the powers. When you divide, ${o}s cancel one for one, so the powers are taken away.`];
        yield [times(c, ['^', p.of, ['num', p.e + q.e]]), 7, 'power', 'You added the powers. That is for multiplying. For dividing, take them away.'];
        yield [times(c, ['^', p.of, ['num', q.e - p.e]]), 7, 'power', 'You took the powers away the wrong way round. It is top power − bottom power.'];
        if (plain_(p.of)) yield [['^', N1, ['num', p.e - q.e]], 7, 'power', `The ${o}s do not cancel to 1. The base stays as ${o} and only the powers change.`];
      }
      if (mixedOf(A)) {
        const { w, f } = mixedOf(A), all_ = `${show(w)} ${show(f)}`;
        yield [['+', ['/', w, B], f], 10, 'fraction', `Only the ${show(w)} was divided. All of ${all_} has to be, so the ${show(f)} is divided by ${show(B)} as well.`];
        yield [['+', w, ['/', f, B]], 10, 'fraction', `Only the ${show(f)} was divided. All of ${all_} has to be, so the ${show(w)} is divided by ${show(B)} as well.`];
      } else if (isSum(A)) { // only part of the top was divided
        const [, x, y] = A;
        yield [[A[0], ['/', x, B], y], 9, 'cancel', `Only ${show(x)} was divided by ${show(B)}. The whole top is over ${show(B)}, so ${show(y)} is divided as well.`];
        yield [[A[0], x, ['/', y, B]], 9, 'cancel', `Only ${show(y)} was divided by ${show(B)}. The whole top is over ${show(B)}, so ${show(x)} is divided as well.`];
      }
      if (isSum(A) || isSum(B)) { // (x + 6)/(x + 3) is not 6/3
        const ps = addends(A), qs = addends(B);
        for (let i = 0; i < ps.length; i++) for (let j = 0; j < qs.length; j++) if (sameExpr(ps[i], qs[j]) && (ps.length > 1 || qs.length > 1)) {
          const rest = (xs, k, gone) => xs.length > 1 ? xs.filter((_, m) => m !== k).reduce((s, t) => ['+', s, t]) : gone, say = `You cancelled ${show(ps[i])} from the top and the bottom, but it is added on, not multiplied. Only something that multiplies the whole top and the whole bottom can cancel.`;
          yield [['/', rest(ps, i, N1), rest(qs, j, N1)], 9, 'cancel', say];
          if (ps.length > 1) yield [rest(ps, i, N1), 6, 'cancel', say];
        }
        const f = isSum(B) && !isSum(A) ? [A, B] : null;
        if (f) for (const [i, t] of qs.entries()) for (const k of [2, 3, 4, 5, 6, 7, 8, 9]) { // cut down part of the bottom
          const cut = qs.map((x, j) => j === i ? ['/', x, ['num', k]] : x).reduce((s, x) => ['+', s, x]);
          yield [['/', ['/', A, ['num', k]], cut], 6, 'cancel', `You divided the top and only ${show(t)} on the bottom by ${k}. Every term has to be divided, or it does not cancel.`];
        }
      }
      return;
    }
    if (op === '^') {
      const a4 = show(A, 4), k = plain_(B) ? val(B) : null;
      if (k === 0) { for (const t of [['num', 0], A]) yield [t, 10, 'power', `A power of 0 does not mean 0 or ${a4}. Look at the pattern: 2³, 2², 2¹ are 8, 4, 2, halving each time. What comes next?`]; return; }
      if (k !== null && k < 0) {
        const up = ['^', A, ['num', -k]], say = 'A negative power does not make a number negative. It means “1 over”.';
        yield [minus(up), 10, 'power', say]; yield [up, 7, 'power', `The minus in the power got lost. ${say}`]; yield [times(A, B), 8, 'power', `You multiplied by the power. ${say}`]; yield [minus(['/', N1, up]), 8, 'power', `The “1 over” is right, but it should not be negative.`];
        return;
      }
      if (isFrac(B) && plain_(B)) {
        const [p, q] = [B[1], B[2]], say = `The bottom of the power, ${show(q)}, is a root, and the top, ${show(p)}, is an ordinary power.`;
        yield [times(A, B), 9, 'power', `You multiplied by ${show(B)}. ${say}`]; yield [['^', A, ['/', q, p]], 10, 'power', `You used them the other way round. ${say}`]; yield [times(A, p), 8, 'power', `You multiplied by ${show(p)}. ${say}`]; yield [['/', ['^', A, p], q], 8, 'power', `You divided by ${show(q)}. ${say}`]; yield [['/', A, q], 8, 'power', `You divided by ${show(q)}. ${say}`]; yield [['^', A, p], 7, 'power', `You used the ${show(p)} but not the ${show(q)}. ${say}`]; yield [['^', A, ['/', N1, q]], 7, 'power', `You found the root, but did not use the ${show(p)}. ${say}`]; yield [times(['^', A, ['/', N1, q]], p), 9, 'power', `You found the root, then multiplied by ${show(p)}. ${say}`];
        return;
      }
      if (isMinus(A) && k % 2 === 0) yield [minus(['^', size(A), B]), 10, 'negative', `(${show(A)})${raisedTo(k)} is ${Array(Math.min(k, 4)).fill(show(A)).join(' × ')}, and two negatives multiply to make a positive.`];
      if (k !== null) {
        yield [times(A, B), 9, 'power', `That is ${a4} × ${k}. ${a4}${raisedTo(k)} means ${Array(Math.min(k, 5)).fill(a4).join(' × ')}.`];
        yield [['+', A, B], 8, 'power', `That is ${a4} + ${k}. ${a4}${raisedTo(k)} means ${Array(Math.min(k, 5)).fill(a4).join(' × ')}.`];
        yield [['^', B, A], 5, 'power', `That is ${k} to the power ${a4}. It is the other way round.`];
        const means = `${a4}${raisedTo(k)} means ${Array(Math.min(k, 5)).fill(a4).join(' × ')}.`;
        yield [['/', A, B], 8, 'power', `You divided by the power. ${means}`];
        if (int(A) && Number.isInteger(k)) { yield [['num', +`${A[1]}${k}`], 10, 'power', `You wrote the ${k} on the end of ${a4}. ${means}`]; if (k < 5) yield [['num', +String(A[1]).repeat(k)], 9, 'power', `You wrote ${a4} down ${k === 2 ? 'twice' : `${k} times`}. ${means}`]; }
        yield [A, 6, 'power', `The power has not been used. ${a4}${raisedTo(k)} means ${Array(Math.min(k, 5)).fill(a4).join(' × ')}.`];
      }
      if (isSum(A) && k > 2 && k < 6) for (const o of ['+', '-']) yield [[o, ['^', A[1], B], ['^', A[2], B]], 10, 'square', `You put the power on each part. (${show(A)})${raisedTo(k)} is ${k} brackets multiplied together, so there are middle terms as well. Do two of them first.`];
      if (isSum(A) && k === 2) {
        const [, x, y] = A;
        yield [['+', ['^', x, B], ['^', y, B]], 10, 'square', `You squared each part. (${show(A)})² is (${show(A)})(${show(A)}), so there are four parts to multiply, and the two middle ones are missing.`];
        yield [['-', ['^', x, B], ['^', y, B]], 9, 'square', `You squared each part. (${show(A)})² is (${show(A)})(${show(A)}), so there are four parts to multiply, and the two middle ones are missing.`];
        yield [[A[0], ['+', ['^', x, B], ['^', y, B]], times(x, y)], 8, 'square', `There are two middle terms in (${show(A)})(${show(A)}), and you have counted one.`];
      }
      const inner = A[0] === '^' ? A : null;
      if (inner && k !== null && plain_(inner[2])) yield [['^', inner[1], ['+', inner[2], B]], 10, 'power', `You added the powers. ${show(A)} is being multiplied by itself ${k === 2 ? 'twice over' : `${k} times over`}, so the powers multiply.`];
      const fs = factors(A);
      if (fs.length > 1 && k !== null) for (const f of fs) yield [fs.map(t => t === f ? t : ['^', t, B]).reduce(times), 9, 'power', `The power is on the whole bracket, so the ${show(f)} needs it too.`];
      if (isFrac(A) && k !== null) { yield [['/', ['^', A[1], B], A[2]], 8, 'power', 'The power is on the bottom of the fraction as well as the top.']; yield [['/', A[1], ['^', A[2], B]], 8, 'power', 'The power is on the top of the fraction as well as the bottom.']; }
    }
  }
  const signs = (A, B) => `${show(isMinus(A) ? A : B)} is negative and ${show(isMinus(A) ? B : A)} is positive. What sign does that make?`;
  // 4⅔ is 4 + ⅔
  const mixedOf = n => n[0] === '+' && int(n[1]) && n[2][0] === '/' && int(n[2][1]) && int(n[2][2]) ? { w: n[1], f: n[2] } : null;
  // Adding and taking away in columns
  function* columns(op, A, B) {
    if (A[0] !== 'num' && !Number.isInteger(+val(A).toFixed(9))) return;
    const x = val(A), y = val(B), dp = A[2] || 0, dq = B[2] || 0, f = (u, v) => op === '+' ? u + v : u - v, num = v => ['num', +v.toFixed(9)];
    if (x < 0 || y < 0 || B[0] !== 'num') return;
    const line = 'Line up the decimal points, not the last digits. It helps to write zeros on the end, so both have the same number of places.';
    if (dp !== dq) for (const v of [f(x, y * 10 ** (dq - dp)), f(x * 10 ** (dp - dq), y), Math.abs(f(x * 10 ** (dp - dq), y)), f(x, Math.floor(y) + (y % 1) * 10 ** (dq - dp)), f(x, y * 10 ** -dp)]) yield [num(v), 9.2, 'decimal', line];
    const D = Math.max(dp, dq), P = String(Math.round(x * 10 ** D)), Q = String(Math.round(y * 10 ** D)), n = Math.max(P.length, Q.length), c = (s, i) => +(s.padStart(n, '0')[i]);
    const each = fn => num(Number(Array.from({ length: n }, (_, i) => fn(c(P, i), c(Q, i))).join('')) / 10 ** D);
    if (op === '+' && dp && dp === dq) { const f_ = v => Math.round((v % 1) * 10 ** dp), t = f_(x) + f_(y); if (t >= 10 ** dp) yield [num(+`${Math.floor(x) + Math.floor(y)}.${t}`), 9.5, 'decimal', `You added the parts after the point as if they were whole numbers. ${f_(x)} + ${f_(y)} goes past ${10 ** dp}, so 1 has to carry over the point.`]; }
    if (!D && P.length > Q.length) yield [num(f(x, y * 10 ** (P.length - Q.length))), 9, 'sum', `The numbers were not lined up from the right. The last digit of ${Q} goes under the last digit of ${P}.`];
    if (op === '-') { if (x > y) yield [each((u, v) => Math.abs(u - v)), 9, 'sum', 'In one column the top digit is smaller, and you took it away from the bottom one instead. You need to borrow from the next column.']; } else yield [each((u, v) => (u + v) % 10), 9, 'sum', 'A column added up to 10 or more, and the extra 1 was not carried.'];
  }
  const raisedTo = k => Number.isInteger(k) ? k === 1 ? '' : [...String(k)].map(c => c === '-' ? '⁻' : SUP[c]).join('') : `^(${say_(k)})`;
  const factors = n => n[0] === '*' ? [...factors(n[1]), ...factors(n[2])] : [n];
  const addends = n => isSum(n) ? [...addends(n[1]), ...(n[0] === '-' ? addends(n[2]).map(minus) : addends(n[2]))] : [n];
  // c × of^e
  function powerOf(n) {
    const f = factors(n), k = f.filter(t => plain_(t) && t[0] !== '^'), p = f.filter(t => !k.includes(t));
    if (p.length > 1 || (!p.length && k.length !== 1)) return null;
    const t = p[0] || k[0], c = p.length && k.length ? k.reduce(times) : N1;
    let of = t, e = 1;
    while (of[0] === '^') { if (!plain_(of[2])) return null; e *= val(of[2]); of = of[1]; } // (5⁶)⁴ is 5²⁴
    return { c, of, e };
  }
  // k times some letters, like 3x²y: { k, key: 'xxy', tree }
  function alone(n) {
    let k = 1; const ls = [];
    for (const f of factors(n)) {
      if (plain_(f)) k *= val(f);
      else if (f[0] === 'var') ls.push(f);
      else if (f[0] === '^' && f[1][0] === 'var' && int(f[2]) && f[2][1] > 0 && f[2][1] < 7) for (let i = 0; i < f[2][1]; i++) ls.push(f[1]);
      else return null;
    }
    ls.sort((a, b) => a[1] < b[1] ? -1 : 1);
    return { k, key: ls.map(l => l[1]).join(''), tree: ls.length ? ls.reduce(times) : N1 };
  }
  // Every way of making one of those mistakes somewhere in the tree
  function* slips(n, top = true) {
    if (!Array.isArray(n) || n[0] === 'num' || n[0] === 'var') return;
    yield* atNode(n, top);
    for (let i = 1; i < n.length; i++) if (Array.isArray(n[i])) for (const [t, score, ...rest] of slips(n[i], false)) { const c = n.slice(); c[i] = t; yield [c, score - 0.6, ...rest]; } // the main step is likelier than one inside it
  }

  // ---------- the order of operations ----------
  function inOrder(text, rank) { // works the sum out with its own idea of what comes first
    const k = text.replace(/\s/g, '').match(/\d+\.?\d*|[-+*/^()]/g) || [];
    let i = 0;
    const apply = (o, a, b) => o === '+' ? a + b : o === '-' ? a - b : o === '*' ? a * b : o === '/' ? a / b : a ** b;
    const atom = () => { const t = k[i++]; if (t === '(') { const v = run(0); i++; return v; } if (t === '-') return -atom(); return +t; };
    const run = least => { let a = atom(); while (i < k.length && k[i] !== ')' && rank[k[i]] >= least) { const o = k[i++]; a = apply(o, a, run(rank[o] + 1)); } return a; };
    const v = run(0);
    return i >= k.length ? v : NaN;
  }
  function orderSlip(text, y, wrote = '') {
    if (!/^[\d.\s()+*/^-]+$/.test(text) || (text.match(/(?<=[\d)]\s*)[-+*/]/g) || []).length < 2) return null;
    const said = { '+': '+', '-': '−', '*': '×', '/': '÷' }, ops = [...new Set((text.match(/(?<=[\d)]\s*)[-+*/]/g) || []))], low = ops.filter(o => '+-'.includes(o)), over = /÷/.test(wrote) || !/[\d)]\s*\/\s*[\d(]/.test(wrote), high = ops.filter(o => o === '*' || (o === '/' && over)); // the line in a fraction is not a ÷
    const is = (rank, t = text) => near(inOrder(t, rank), y), P = { '^': 9 };
    if (low.length && high.length) {
      if (is({ ...P, '+': 1, '-': 1, '*': 1, '/': 1 })) return `You worked from left to right. ${high.map(o => said[o]).join(' and ')} ${high.length > 1 ? 'come' : 'comes'} before ${low.map(o => said[o]).join(' and ')}.`;
      if ([{ '+': 3, '-': 3, '*': 1, '/': 1 }, { '+': 3, '-': 1, '*': 2, '/': 2 }, { '*': 4, '+': 3, '-': 3, '/': 1 }, { '/': 4, '+': 3, '-': 3, '*': 1 }, { '+': 4, '-': 3, '*': 1, '/': 1 }].some(q => is({ ...P, ...q }))) return `You did the ${low.map(o => said[o]).join(' and ')} first. ${high.map(o => said[o]).join(' and ')} ${high.length > 1 ? 'come' : 'comes'} before ${low.map(o => said[o]).join(' and ')}, unless there are brackets.`;
    }
    if (is({ ...P, '+': 2, '-': 1, '*': 4, '/': 4 })) return 'You did the + before the −. They are as important as each other, so go from left to right.';
    if (is({ ...P, '+': 1, '-': 1, '*': 4, '/': 3 }) || is({ ...P, '+': 1, '-': 1, '*': 3, '/': 4 })) return '× and ÷ are as important as each other, so go from left to right.';
    // brackets the student can see, not the ones that hold a fraction or a mixed number together
    const real = /\(/.test(wrote.replace(/\(\([^()]*\)\/\([^()]*\)\)/g, '').replace(/\(\d+\/\d+\)|\(-?\d+\.?\d*\)/g, ''));
    if (real && [{ '+': 1, '-': 1, '*': 2, '/': 2 }, { '+': 1, '-': 1, '*': 1, '/': 1 }].some(q => is({ ...P, ...q }, text.replace(/[()]/g, ' ')))) return 'The brackets have been left out. Work out what is inside them first.';
    return null;
  }

  // ---------- digits and decimal points ----------
  function mixedSlip(a, b) {
    const m = mixedOf(b), n = mixedOf(a);
    if (m && a[0] === '/' && int(a[1]) && int(a[2]) && a[1][1] > a[2][1]) return ['fraction', `How many ${a[2][1]}s go into ${a[1][1]}? That is the whole number, and what is left over goes on top of the ${a[2][1]}.`];
    if (n && b[0] === '/' && int(b[1]) && int(b[2]) && b[2][1] === n.f[2][1]) return ['fraction', `Each whole one is ${b[2][1]}/${b[2][1]}. Turn the ${n.w[1]} into those first, then add the ${n.f[1][1]}.`];
    return null;
  }
  function digitSlip(a, b, base, text) {
    const x = val(a), y = val(b), t = text.replace(/[\s()]/g, '').replace('/100', ''), k = Math.log10(Math.abs(y / x));
    const flat = n => n[0] === 'num' ? n : isMinus(n) && n[2][0] === 'num' ? ['num', -n[2][1], n[2][2]] : null, L = Array.isArray(a[1]) && a[0] !== 'fn' && !isMinus(a) && flat(a[1]), R = L && flat(a[2]), two = R ? [a[0], L, R] : null;
    const pc = /%/.test(base.said), pcNow = /%/.test(text);
    if (a[0] === '/' && two && int(two[1]) && int(two[2]) && !pc) { // a fraction into a decimal, by copying its digits
      const [p, q] = [digits_(two[1]), digits_(two[2])];
      if ([`0.${p}${q}`, `${p}.${q}`, `0.${q}`, `0.${p}`, `0.0${p}`, `0.0${q}`].some(d => near(+d, +t)) && !pcNow) return ['fraction', `You used the digits ${p} and ${q}, but the line in a fraction means divide. Work out ${p} ÷ ${q}.`];
      if (pcNow && [p, q, p + q].includes(t.replace('%', ''))) return ['percent', `Per cent means out of 100. ${p}/${q} is ${p} out of ${q}, so make the bottom 100 first.`];
    }
    if (pc || pcNow) {
      const n = pc ? +(base.said.match(/(\d+\.?\d*)\s*%/) || [])[1] : NaN;
      if (pcNow && !pc && a[0] === 'num' && near(parseFloat(t), x)) return ['percent', `You put a % sign on the end, but left the number as it was. ${t} is a lot smaller than ${digits_(a)}.`];
      if (pcNow && a[0] === '/' && two) return ['percent', `${t} means ${t.replace('%', '')} out of 100. Is that the same as ${digits_(two[1])} out of ${digits_(two[2])}?`];
      if (pc && b[0] === '/' && b[1][0] === 'num' && b[1][1] === n && int(b[2])) return ['percent', `${say_(n)}% means ${say_(n)} out of 100. You wrote ${say_(n)} out of ${say_(b[2][1])}.`];
      if (pc && near(y, 1 / n)) return ['percent', `${say_(n)}% means ${say_(n)} out of 100. You wrote 1 out of ${say_(n)}.`];
      if (pc && b[0] === '/' && b[1][0] === 'num' && String(n) === `${b[1][1]}${b[2][1]}`) return ['percent', `You split the digits of ${say_(n)} into a top and a bottom. Per cent means out of 100, so what goes on the bottom?`];
      if (pc && near(y, n)) return ['percent', `You took the % sign off, but per cent means out of 100, so ${say_(n)}% is a lot smaller than ${say_(n)}.`];
      if (near(k, Math.round(k)) && Math.round(k)) return ['percent', pcNow && !pc ? 'To turn a number into a percentage you multiply by 100. The digits are right, but they have moved the wrong number of places.' : 'Per cent means out of 100, so the digits move two places. Yours have moved a different number of places.'];
    }
    if (x && near(y, -x)) return ['negative', 'The number is right, but the sign in front is wrong.'];
    if (two && two[0] === '*') {
      const [, p, q] = two, sig = s => digits_(s).replace('.', '').replace(/^0+/, '');
      if (sig(p) + sig(q) === t.replace('.', '').replace(/^0+/, '')) return ['decimal', `You put the digits of ${digits_(p)} and ${digits_(q)} side by side. Multiply them first, then decide where the decimal point goes.`];
    }
    if (x && y && near(k, Math.round(k)) && Math.round(k)) {
      if (a[0] === '^' && val(a[2]) === 2 && !Number.isInteger(x) && near(y / val(a[1]) / 2, 10 ** Math.round(Math.log10(Math.abs(y / val(a[1]) / 2))))) return ['power', `It looks as if you doubled ${show(a[1], 4)}. Squaring means ${show(a[1], 4)} × ${show(a[1], 4)}.`];
      const ten = n => n[0] === '^' && n[1][0] === 'num' && n[1][1] === 10, large = Math.abs(y) > Math.abs(x);
      if (a[0] === '^' && Number.isInteger(x)) return ['power', `The digits are right, but not the number of zeros. ${show(a[1], 4)}${raisedTo(val(a[2]))} means ${Array(Math.min(val(a[2]), 5)).fill(show(a[1], 4)).join(' × ')}.`];
      if (a[0] === 'num' && factors(b).some(ten)) return ['power', `The front number is right, but not the power of 10. Count how many places the decimal point moves, and which way.`];
      const m = two && two[0] === '*' ? [two[1], two[2]].find(z => Math.abs(z[1]) < 1) : null, by = two && two[0] === '/' ? two[2] : null, other = m && (two[1] === m ? two[2] : two[1]);
      const size_ = m && large ? ` ${digits_(m)} is less than 1, so multiplying by it makes ${digits_(other)} smaller.` : by && Math.abs(by[1]) < 1 && !large ? ` Dividing by ${digits_(by)}, which is less than 1, makes ${digits_(two[1])} bigger.` : '';
      return ['decimal', `The digits are right, but the answer is ${10 ** Math.abs(Math.round(k)) > 10 ? 'far ' : ''}too ${large ? 'big' : 'small'}, so the decimal point is in the wrong place.${size_}`];
    }
    if (b[0] === 'num' && !Number.isInteger(+x.toFixed(9)) && [0, 1].some(d => near(y, Math.round(x * 10 ** d) / 10 ** d) || near(y, Math.floor(x * 10 ** d) / 10 ** d))) return ['decimal', 'That is close, but it has been rounded. Keep the exact value unless the question asks you to round.'];
    if (two && two[0] === '*' && int(two[1]) && int(two[2])) {
      const [p, q] = [two[1][1], two[2][1]];
      for (const [u, v] of [[p, q - 1], [p, q + 1], [p - 1, q], [p + 1, q]]) if (u * v === y && p < 20 && q < 20) return ['sum', `${say_(y)} is ${u} × ${v}. You want ${p} × ${q}.`];
      const [u, v] = q % 2 ? [q, p] : [p, q];
      if (p > 1 && q > 1 && p < 13 && q < 13) return ['sum', v % 2 ? `Check that times table. Try ${u} × ${v - 1}, then add one more ${u}.` : `Check that times table. Try ${u} × ${v / 2}, then double it.`];
    }
    const bones = v => String(+Math.abs(v).toPrecision(9)).replace(/e.*/, '').replace(/[.0]/g, '');
    if ((two && '*/'.includes(two[0]) || a[0] === 'num') && bones(x) && bones(x) === bones(y)) return ['decimal', 'The digits are right, but a zero has gone missing or crept in. When you multiply or divide by 10 or 100, every digit moves together and zeros hold their places.'];
    if (two && '*/'.includes(two[0])) { // the wrong one of × and ÷, with the point adrift as well
      const z = two[0] === '*' ? two[1][1] / two[2][1] : two[1][1] * two[2][1], m = Math.log10(Math.abs(y / z));
      if (near(m, Math.round(m)) && Math.abs(m) < 4 && z) return ['decimal', two[0] === '/' ? 'It looks as if you multiplied. This is a division.' : 'It looks as if you divided. This one is ×.'];
    }
    if (two && '+-'.includes(two[0]) && near(Math.abs(y - x), 1) && Math.abs(x) <= 12 && [x, y].every(Number.isInteger)) return ['negative', 'You are out by one. When you count along a number line, do not count the number you start on.'];
    if (a[0] === '^' && val(a[2]) === 2 && val(a[1])) { const z = Math.log10(Math.abs(y / val(a[1]) / 2)); if (near(z, Math.round(z))) return ['power', `It looks as if you doubled ${show(a[1], 4)}. Squaring means ${show(a[1], 4)} × ${show(a[1], 4)}.`]; }
    const d = Math.abs(y - x), p10 = Math.log10(d);
    if (d && b[0] === 'num' && !JSON.stringify(a).includes('"/"') && near(p10, Math.round(p10)) && Math.abs(p10) < 5 && (Math.abs(x) > 12 * d || d < 1)) return ['sum', `You are out by exactly ${say_(10 ** Math.round(p10))}, so most of it is right. Check for a carried or borrowed ${say_(10 ** Math.round(p10)) === '1' ? 'one' : say_(10 ** Math.round(p10))}.`];
    return null;
  }

  function cutSlip(a, b) { // 12:18 is not 2:9
    if (![a, b].every(n => n[0] === '/' && int(n[1]) && int(n[2]))) return null;
    const [p, q, P, Q] = [a[1][1], a[2][1], b[1][1], b[2][1]], [k, m] = [p / P, q / Q];
    return Number.isInteger(k) && Number.isInteger(m) && k !== m && P && Q ? ['fraction', k === 1 || m === 1 ? `Only the ${k === 1 ? q : p} was divided. Whatever you do to one number, do to the other.` : `You divided ${p} by ${k}, but ${q} by ${m}. Both have to be divided by the same number.`] : null;
  }

  // ---------- roots and factorising ----------
  function surdSlip(a, b) { // √48 is not 16√3
    if (a[0] !== 'fn' || a[1] !== 'sqrt' || !plain_(a) || b[0] !== '*' || b[2][0] !== 'fn' || b[2][1] !== 'sqrt') return null;
    const n = val(a[2]), c = val(b[1]), m = val(b[2][2]);
    if (near(c * m, n) && !near(c, 1)) return ['root', `${say_(c)} × ${say_(m)} is ${say_(n)}, which is a good start. But when ${say_(c)} comes out of the root, it comes out as its square root.`];
    if (near(m * m * c, n)) return ['root', `The two numbers have swapped places. The one that comes out is the square root of the square number.`];
    return null;
  }
  function factorSlip(a, b) {
    const v = [...varsOf(a)][0], fs = factors(b).filter(t => !plain_(t));
    if (varsOf(a).size !== 1 || isSum(b)) return null;
    const two = fs.length === 2 ? fs : fs.length === 1 && fs[0][0] === '^' && near(val(fs[0][2]), 2) ? [fs[0][1], fs[0][1]] : null, want = poly(a, v), got = poly(b, v);
    if (!two || !want || !got || want.length !== 3 || got.length !== 3) return null;
    const [p, q] = two.map(t => poly(t, v));
    if (!p || !q || p.length !== 2 || q.length !== 2 || near(p[0], 0) || near(q[0], 0)) return null;
    const [c, m, l] = want, [C, M, L] = got, s = x => say_(x), mono = near(p[1], 1) && near(q[1], 1), sq = near(m, 0) && c < 0;
    if (!near(l, L)) return ['factor', `The first terms in your brackets multiply to ${termOf(L, 2, v)}, and you need ${termOf(l, 2, v)}.`];
    if (sq && near(p[0], q[0])) return ['factor', `Squaring a bracket gives a middle term, here ${termOf(M, 1, v)}, and the line above has none. What would make the middle terms cancel out?`];
    if (near(c, 0)) return ['factor', `Your brackets make ${s(C)} on the end, and the line above has no number on the end. Every term has ${v} in it, so what can come out to the front?`];
    if (mono) {
      const [P, Q] = [p[0], q[0]], pair = `${s(P)} and ${s(Q)}`;
      if (near(C, c) && near(M, -m)) return ['factor', `The numbers are right, but both signs are the wrong way round: ${pair} add to ${s(M)}, not ${s(m)}.`];
      if (near(C, c)) return ['factor', `Your numbers ${pair} multiply to ${s(c)}, which is right, but they add to ${s(M)}, and you need ${s(m)}.`];
      if (near(M, m)) return ['factor', `Your numbers ${pair} add to ${s(m)}, which is right, but they multiply to ${s(C)}, and you need ${s(c)}.`];
      if (near(C, -c)) return ['factor', `Your numbers ${pair} multiply to ${s(C)}, and you need ${s(c)}. Look at the signs.`];
      if (near(C, m) && near(M, c)) return ['factor', `You have them the other way round. The two numbers add to the middle number and multiply to the end one.`];
      return ['factor', `Your numbers ${pair} add to ${s(M)} and multiply to ${s(C)}. They need to add to ${s(m)} and multiply to ${s(c)}.`];
    }
    if (near(C, c)) return ['factor', `The ends are right, but the middle terms make ${termOf(M, 1, v)}, and you need ${termOf(m, 1, v)}. Try the numbers in the other brackets.`];
    if (near(M, m)) return ['factor', `The middle is right, but the numbers on the end multiply to ${s(C)}, and you need ${s(c)}.`];
    return null;
  }

  function outSlip(a, b) { // 18a − 12 is not 18(a − 6)
    if (b[0] !== '*' || !isSum(a)) return null;
    const [k, br] = isSum(b[2]) ? [b[1], b[2]] : isSum(b[1]) ? [b[2], b[1]] : [];
    if (!br || isSum(k)) return null;
    const want = terms(a), parts = addends(br).map(t => [t, terms(times(k, t))]);
    if (!want || parts.some(([, t]) => !t || Object.keys(t).length !== 1)) return null;
    const bad = parts.filter(([, t]) => { const [key] = Object.keys(t); return !near(want[key] || 0, t[key]); });
    if (!bad.length || (bad.length === parts.length && parts.length > 1 && !near(1, 1))) return null;
    const [t, got] = bad[0], [key] = Object.keys(got), need = want[key];
    return ['factor', `Multiply your bracket back out. ${show(k)} × ${isMinus(t) ? `(${show(t)})` : show(t)} is ${oneTerm(got[key], key)}, ${need ? `but the line above has ${oneTerm(need, key)}` : 'and there is nothing like that in the line above'}.`];
  }

  // ---------- several letters ----------
  function terms(n) { // {xxy: 3, x: -2, '': 5}, multiplied out
    const add = (p, q, s) => { const o = { ...p }; for (const k in q) o[k] = (o[k] || 0) + s * q[k]; return o; };
    if (plain_(n)) return { '': val(n) };
    if (n[0] === 'var') return { [n[1]]: 1 };
    if (n[0] === 'fn' || n[0] === 'int') return null;
    if (n[0] === '^') { const k = plain_(n[2]) ? val(n[2]) : -1; if (!Number.isInteger(k) || k < 0 || k > 6) return null; let o = { '': 1 }; const t = terms(n[1]); if (!t) return null; for (let i = 0; i < k; i++) o = mul(o, t); return o; }
    const p = terms(n[1]), q = terms(n[2]);
    if (!p || !q) return null;
    if (n[0] === '/') return plain_(n[2]) ? Object.fromEntries(Object.entries(p).map(([k, c]) => [k, c / val(n[2])])) : null;
    return n[0] === '*' ? mul(p, q) : add(p, q, n[0] === '+' ? 1 : -1);
  }
  const mul = (p, q) => { const o = {}; for (const a in p) for (const b in q) { const k = [...a + b].sort().join(''); o[k] = (o[k] || 0) + p[a] * q[b]; } return o; };
  const letters_ = k => [...new Set(k)].map(c => (words.get(c) || c) + raised(k.split(c).length - 1)).join('');
  const oneTerm = (c, k) => k ? (near(Math.abs(c), 1) ? c < 0 ? '−' : '' : say_(c)) + letters_(k) : say_(c);
  function termSlip(a, b) {
    const want = terms(a), got = terms(b);
    if (!want || !got) return null;
    const keys = [...new Set([...Object.keys(want), ...Object.keys(got)])], c = (o, k) => o[k] || 0, off = keys.filter(k => !near(c(want, k), c(got, k))), ok = keys.filter(k => !off.includes(k) && !near(c(want, k), 0));
    if (off.length !== 1) return null;
    const k = off[0], from = addends(a).map(alone).filter(t => t && t.key === k), name = k ? `${letters_(k)} term` : 'number on its own', fine = ok.length ? `The ${list(ok.map(x => x ? letters_(x) : 'number'))} part${ok.length > 1 ? 's are' : ' is'} right. ` : '';
    if (from.length > 1) return ['terms', `${fine}Look at ${from.map((t, i) => i ? (t.k < 0 ? ' − ' : ' + ') + oneTerm(Math.abs(t.k), k) : oneTerm(t.k, k)).join('')} again. It does not make ${near(c(got, k), 0) ? 'nothing' : oneTerm(c(got, k), k)}.`];
    if (near(c(got, k), 0)) return ['terms', `${fine}The ${name} has gone missing.`];
    if (near(c(got, k), -c(want, k))) return ['sign', `${fine}The ${name} has the wrong sign.`];
    return ['terms', `${fine}The ${name} is not right.`];
  }

  // ---------- solving ----------
  function collectSlip(a, b) {
    const p = one(a), q = one(b), v = [...a.vars][0];
    if (!p || !q || a.vars.size !== 1 || b.vars.size !== 1 || !b.vars.has(v) || isAnswer(q)) return null;
    const [l, r, L, R] = [p.l, p.r, q.l, q.r].map(t => poly(t, v));
    if (![l, r, L, R].every(t => t && t.length < 3) || L.length !== 2 || !near(L[0], 0) || R.length !== 1) return null;
    for (const [x, y] of [[l, r], [r, l]]) {
      const [A, B, C, D] = [at(x, 1), at(x, 0), at(y, 1), at(y, 0)], [m, n] = [L[1], R[0]], T = z => say_(Math.abs(z));
      if (near(A, 0)) continue;
      if (near(m, A - C) && near(n, D - B)) return null;
      const move = B > 0 ? `To undo + ${T(B)}, take ${T(B)} off both sides. You added it to the other side.` : `To undo − ${T(B)}, add ${T(B)} to both sides. You took it off the other side.`, moveX = `The ${termOf(Math.abs(C), 1, v)} has to come off the other side, so ${C > 0 ? 'take it off' : 'add it to'} this side too. You did the opposite.`;
      if (!near(B, 0) && near(m, A - C) && near(n, D + B)) return ['undo', `The ${v} terms are right. ${move}`];
      if (!near(C, 0) && near(m, A + C) && near(n, D - B)) return ['undo', `The numbers are right. ${moveX}`];
      if (!near(C, 0) && !near(B, 0) && near(m, A + C) && near(n, D + B)) return ['undo', `${move} The same goes for the ${termOf(Math.abs(C), 1, v)}.`];
      if (near(m, A - C) && near(n, B - D) && !near(B, 0)) return ['negative', `The ${v} terms are right, but you took the numbers away the wrong way round.`];
    }
    return null;
  }
  function solveSlip(a, b) {
    const p = one(a), v = [...a.vars][0];
    if (!p || a.vars.size !== 1 || !b.alts.every(alt => alt.length === 1 && isAnswer(alt[0]) && alt[0].l[1] === v)) return null;
    const ys = b.alts.map(([e]) => written(e.r)?.v ?? val(e.r)), y = ys[0], L = poly(p.l, v), R = poly(p.r, v), is = x => ys.length === 1 && isFinite(x) && near(x, y);
    if (!L || !R) return null;
    const both = pTrim(pAdd(L, R, -1)), T = x => say_(Math.abs(x));
    if (both.length === 2) {
      const swap = L.length < 2 && R.length > 1, [l, r] = swap ? [R, L] : [L, R], [A, B, C, D] = [at(l, 1), at(l, 0), at(r, 1), at(r, 0)], m = A - C, n = D - B;
      if (near(m, 0) || near(y, n / m)) return null;
      const cut_ = [p.l, p.r].some(t => JSON.stringify(t).includes('["/"')), by = cut_ && near(1 / m, Math.round(1 / m)) && Math.abs(m) < 1 ? 1 / m : null, undo = by ? `the ${v} is divided by ${T(by)}, so multiply by ${T(by)} to undo it` : `${T(m)}${v} means ${T(m)} × ${v}, so divide by ${T(m)} to undo it`;
      const onTop = (x, k) => { for (let d = 2; d <= 60; d++) if (near(x * d, Math.round(x * d))) return Number.isInteger(k) && k && is((Math.round(x * d) + k) / d) ? ['fraction', `You ${k > 0 ? 'added' : 'took'} ${T(k)} ${k > 0 ? 'to' : 'off'} the top of ${Math.round(x * d)}/${d}. ${T(k)} is ${T(k)}/1, so it needs ${d} on the bottom first.`] : null; return null; };
      if (near(m, 1) && !near(B, 0)) { const t = onTop(D, -B); if (t) return t; }
      const move = B > 0 ? `To undo + ${T(B)}, take ${T(B)} off both sides. You added it.` : `To undo − ${T(B)}, add ${T(B)} to both sides. You took it off.`, moveX = `There is ${termOf(C, 1, v)} on the other side. To move it, ${C > 0 ? 'take it off' : 'add it to'} both sides. You did the opposite.`;
      const top = [p.l, p.r].find(t => t[0] === '/' && isSum(t[1]) && plain_(t[2]) && !plain_(t[1])), br = [p.l, p.r].map(t => brackets(t)[0]).find(Boolean);
      if (top && !C) { // (2x + 1)/3 = 5
        const q = val(top[2]), t = poly(top[1], v), d = D;
        if (near(at(t, 1), 1)) { const f = onTop(d * q, -at(t, 0)); if (f) return f; }
        if (is((d - at(t, 0)) * q / at(t, 1))) return ['undo', `The whole top is divided by ${T(q)}, so undo that first. You moved the ${T(at(t, 0))} while it was still over ${T(q)}.`];
        if (is((d / q - at(t, 0)) / at(t, 1))) return ['undo', `The top is divided by ${T(q)}. To undo that, multiply both sides by ${T(q)}. You divided.`];
        if (is((d * q + at(t, 0)) / at(t, 1))) return ['undo', at(t, 0) > 0 ? `To undo + ${T(at(t, 0))}, take it off both sides. You added it.` : `To undo − ${T(at(t, 0))}, add it to both sides. You took it off.`];
      }
      if (br && plain_(br[0]) && !C) { // 3(x + 2) = 18
        const k = val(br[0]), t = poly(br[1], v), rest = B - k * at(t, 0);
        if (t && t.length === 2 && is((D - rest - at(t, 0)) / (k * at(t, 1)))) return ['bracket', `The ${say_(k)} outside the bracket multiplies everything inside. This answer comes from using it on ${termOf(at(t, 1), 1, v)} but not on ${say_(at(t, 0))}.`];
      }
      if (!near(B, 0) && !near(D, 0) && is((D + B) / m)) return ['undo', move];
      if (!near(C, 0) && is(n / (A + C))) return ['undo', moveX];
      if (!near(C, 0) && !near(B, 0) && is((D + B) / (A + C))) return ['undo', `${move} The same goes for the ${termOf(C, 1, v)}.`];
      if (near(Math.abs(m), 1) ? m < 0 && is(n) : false) return ['negative', `That is what −${v} is. You want ${v}, so the sign has to change.`];
      if (!near(m, 1)) {
        const start = near(B, 0) && near(C, 0) ? '' : `You collected the terms, but `;
        if (is(n)) return ['undo', `${start ? `${start}the last step is missing: ` : ''}${undo}.`];
        if (is(n * m)) return ['undo', by ? `It looks as if you divided by ${T(by)}. ${undo[0].toUpperCase()}${undo.slice(1)}.` : `It looks as if you multiplied by ${T(m)}. ${undo}.`];
        if (is(m / n)) return ['undo', `You divided the wrong way round. That is ${say_(m)} ÷ ${say_(n)}.`];
        if (is(n - m)) return ['undo', `It looks as if you took ${T(m)} away. ${undo[0].toUpperCase()}${undo.slice(1)}.`];
        if (is(n + m)) return ['undo', `It looks as if you added ${T(m)}. ${undo[0].toUpperCase()}${undo.slice(1)}.`];
        if (!near(B, 0) && is(D / m - B)) return ['undo', `You divided ${say_(D)} by ${T(m)} before moving the ${T(B)}. Everything on that side has to be divided, so move the ${T(B)} first.`];
      }
      if (is(-n / m)) return ['negative', near(B, 0) && near(C, 0) ? `The size is right, but the sign is wrong. ${isNeg(D) !== isNeg(m) ? 'A negative divided by a positive, or the other way round, is negative.' : 'A negative divided by a negative is positive.'}` : 'The size is right, but the sign is wrong. Look at what happened to the signs when you moved terms across.'];
      return null;
    }
    if (both.length === 3) { // a quadratic
      const roots = uniq(switches(p, v, {})), f = [p.l, p.r].flatMap(t => factors(t)).filter(t => isSum(t) && poly(t, v)?.length === 2), bad = ys.filter(x => !roots.some(r => near(r, x)));
      const flipped = bad.length && bad.every(x => roots.some(r => near(r, -x)));
      if (flipped && f.length > 1) { const x = bad[0], t = f.find(t => near(at(poly(t, v), 0) / at(poly(t, v), 1), x)) || f[0]; return ['negative', `Try ${v} = ${say_(x)} in the bracket (${show(t)}): it makes ${say_(value(t, { [v]: x }))}. What makes it 0?`]; }
      if (flipped) return ['negative', `Look at the signs. ${v} = ${say_(bad[0])} does not work, but the size is right.`];
      if (near(both[1], 0) && is(-both[0] / both[2] / 2)) return ['root', `That is half. ${v}² means ${v} × ${v}, so ask what multiplied by itself makes it.`];
    }
    return null;
  }
  const isNeg = x => x < 0;

  // a·w + b, for a formula with the letter w in it once: [a, b]
  function linear(n, w) {
    if (!varsOf(n).has(w)) return [['num', 0], n];
    if (n[0] === 'var') return [N1, ['num', 0]];
    const zero = t => t[0] === 'num' && !t[1], tidy_ = (o, p, q) => zero(p) ? o === '-' ? zero(q) ? q : minus(q) : q : zero(q) ? p : [o, p, q];
    if (n[0] === '+' || n[0] === '-') { const p = linear(n[1], w), q = linear(n[2], w); return p && q && [tidy_(n[0], p[0], q[0]), tidy_(n[0], p[1], q[1])]; }
    if (n[0] === '*') for (const [k, t] of [[n[1], n[2]], [n[2], n[1]]]) if (!varsOf(k).has(w)) { const p = linear(t, w), m = z => zero(z) ? z : z[0] === 'num' && z[1] === 1 ? k : times(k, z); return p && [m(p[0]), m(p[1])]; }
    if (n[0] === '/' && !varsOf(n[2]).has(w)) { const p = linear(n[1], w); return p && p.map(z => zero(z) ? z : ['/', z, n[2]]); }
    return null;
  }
  function subjectSlip(a, b) {
    const p = one(a), q = one(b);
    if (!p || !q || q.l[0] !== 'var' || varsOf(q.r).has(q.l[1])) return null;
    const w = q.l[1], side = varsOf(p.l).has(w) ? p.l : p.r, D = side === p.l ? p.r : p.l;
    if (!varsOf(side).has(w) || varsOf(D).has(w)) return null;
    const W = words.get(w) || w, is = t => sameExpr(t, q.r), root = t => ['fn', 'sqrt', t];
    // w²: turn it into w first
    const isSq = n => n[0] === '^' && n[1][0] === 'var' && n[1][1] === w && n[2][0] === 'num' && n[2][1] === 2, hide = n => !Array.isArray(n) ? n : isSq(n) ? ['var', '#'] : n.map(hide), hidden = hide(side), sq = varsOf(hidden).has('#');
    if (sq && varsOf(hidden).has(w)) return null;
    const L = linear(hidden, sq ? '#' : w);
    if (!L) return null;
    const [A, B] = L, none = B[0] === 'num' && !B[1], lone = A[0] === 'num' && A[1] === 1, rest = none ? D : ['-', D, B], right = lone ? rest : ['/', rest, A], neg = isMinus(B), sb = show(size(B)), sA = show(A, 2);
    const undoA = `${W}${sq ? '²' : ''} is multiplied by ${sA}, so divide by ${sA} to undo it`, moved = neg ? `To undo − ${sb}, add ${sb} to both sides. You took it off.` : `To undo + ${sb}, take ${sb} off both sides. You added it.`;
    if (sq) {
      if (is(right)) return ['undo', `That is what ${W}² is. You want ${W}, so there is one more thing to undo.`];
      if (is(['^', right, ['num', 2]])) return ['undo', `You squared. To undo ${W}², do the opposite.`];
      if (is(['/', right, ['num', 2]])) return ['undo', `You halved. ${W}² means ${W} × ${W}, so the opposite is not dividing by 2.`];
      if (!lone && is(['/', root(rest), A])) return ['undo', `The square root goes over everything. You took it before dividing by ${sA}.`];
      if (!none && is(['-', root(D), root(B)])) return ['root', 'You took the root of each part. A root cannot be split over a + or −.'];
    }
    const wrap = t => sq ? root(t) : t;
    if (!none) {
      const other = ['+', D, B];
      if (is(wrap(lone ? other : ['/', other, A]))) return ['undo', moved];
      if (is(wrap(['-', B, D])) || (!lone && is(wrap(['/', ['-', B, D], A])))) return ['negative', `You took them away the wrong way round. It is ${show(D, 1)} − ${sb}.`];
      if (!lone) {
        if (is(['-', D, ['/', B, A]]) || is(['-', ['/', D, A], B]) || is(['+', D, ['/', B, A]]) || is(['+', ['/', D, A], B])) return ['undo', `Only one part was divided by ${sA}. Everything on that side has to be, so use brackets or one long fraction line.`];
        if (is(rest)) return ['undo', `The last step is missing: ${undoA}.`];
      }
    }
    if (!lone) {
      if (is(wrap(times(rest, A)))) return ['undo', `You multiplied by ${sA}. ${undoA[0].toUpperCase()}${undoA.slice(1)}.`];
      if (is(wrap(['-', rest, A]))) return ['undo', `You took ${sA} away. ${undoA[0].toUpperCase()}${undoA.slice(1)}.`];
      if (is(wrap(['/', A, rest]))) return ['undo', `Your fraction is upside down. You are dividing by ${sA}, so that goes on the bottom.`];
    }
    if (is(minus(right))) return ['negative', 'The size is right, but the sign is wrong.'];
    return null;
  }

  function stepSlip(a, b) {
    const p = one(a), q = one(b);
    if (!p || !q || !a.vars.size) return null;
    const vs = [...union(a.vars, b.vars)], envs = [0, 1, 2].map(i => sampleEnv(vs, i)), ratio = (t, u) => { const k = envs.map(e => value(u, e) / value(t, e)); return k.every(x => isFinite(x) && near(x, k[0])) ? k[0] : null; };
    for (const [L, R, l, r, here, there] of [[p.l, p.r, q.l, q.r, 'left', 'right'], [p.r, p.l, q.r, q.l, 'right', 'left']]) {
      const k = ratio(L, l), big = k && Math.abs(k) > 1, m = k && (big ? k : 1 / k), n = m && ['num', m];
      if (k && !near(k, 1) && near(m, Math.round(m))) { // one side is right: was all of the other done?
        const did = t => big ? times(n, t) : ['/', t, n], word = big ? 'multiplied' : 'divided', ts = addends(R);
        if (ts.length > 1) for (let mask = 1; mask < 2 ** ts.length - 1; mask++) {
          const done = ts.filter((_, i) => mask >> i & 1), not = ts.filter((_, i) => !(mask >> i & 1));
          if (sameExpr([...done.map(did), ...not].reduce((s, t) => ['+', s, t]), r)) return ['sides', `You ${word} the ${here} side by ${say_(m)}. On the ${there}, that reached ${list(done.map(t => show(t)))} but not ${list(not.map(t => show(t)))}. Everything on both sides has to be ${word}.`];
        }
        for (const [t, say] of [[['+', R, n], `added ${say_(m)} to`], [['-', R, n], `took ${say_(m)} off`], [big ? ['/', R, n] : times(n, R), big ? `divided` : `multiplied`]]) if (sameExpr(t, r)) return ['sides', `You ${word} the ${here} side by ${say_(m)}, but ${say} the ${there} side${/ed$/.test(say) ? ` by ${say_(m)}` : ''}. Both sides need the same.`];
      }
      if (isFrac(L) && isSum(L[1]) && plain_(L[2])) { // a number taken out of the top of a fraction as if it stood alone
        const [o, x, y] = L[1];
        if (sameExpr(l, ['/', x, L[2]]) && sameExpr(r, [o === '+' ? '-' : '+', R, y])) return ['undo', `The ${show(y)} is over ${show(L[2])} as well, so it cannot be moved by itself. Undo the ÷ ${show(L[2])} first.`];
      }
    }
    return null;
  }

  // ---------- putting it together ----------
  function find(a, b, textB) {
    if (a.expr && b.expr) {
      const A = a.expr, B = b.expr, nums = plain_(A) && plain_(B);
      const x = nums ? val(A) : 0, y = nums ? val(B) : 0;
      if (nums && (!isFinite(x) || !isFinite(y))) return null;
      let best = null;
      const offer = (score, kind, say) => { if (!best || score > best[0]) best = [score, kind, say]; };
      const surd = surdSlip(A, B); if (surd) return surd;
      const fact = factorSlip(A, B) || outSlip(A, B) || (/%/.test(a.said) ? null : cutSlip(A, B)); if (fact) return fact;
      if (nums) {
        const o = orderSlip(a.text, y, a.said); if (o) offer(9.5, 'order', o);
        const mx = mixedSlip(A, B); if (mx) offer(6.5, ...mx);
        const d = digitSlip(A, B, a, textB); if (d) offer(d[0] === 'negative' ? 7.5 : /exactly|rounded/.test(d[1]) ? 4 : 8.5, ...d);
      }
      let tries = 0;
      for (const [t, score, kind, say] of slips(A)) {
        if (++tries > 1500) break;
        if (best && score <= best[0]) continue;
        if (nums ? near(val(t), y) && !near(val(t), x) : sameExpr(t, B) && !sameExpr(t, A)) offer(score, kind, say);
      }
      return best ? best.slice(1) : nums ? null : termSlip(A, B);
    }
    if (a.alts && b.alts) {
      // the end of an inequality is found like the answer to an equation
      const flat = l => ({ ...l, alts: l.alts.map(alt => alt.map(e => e.r[0] !== 'var' || e.l[0] === 'var' ? { ...e, op: '=' } : { l: e.r, op: '=', r: e.l })) }), eq = isEq(a) && isEq(b), P = eq ? a : flat(a), Q = eq ? b : flat(b), over = l => ({ ...l, alts: l.alts.map(alt => alt.map(e => ({ l: e.r, op: '=', r: e.l }))) });
      const s = solveSlip(P, Q) || solveSlip(over(P), Q) || (eq && collectSlip(P, Q)); if (s) return s;
      if (eq) { const f = subjectSlip(a, b) || stepSlip(a, b); if (f) return f; }
      const e = one(P), g = one(Q);
      if (e && g && isAnswer(g)) { // put the answer in: which mistake would make the number side come to that?
        const v = g.l[1], [known, open] = !varsOf(e.l).size ? [e.l, e.r] : !varsOf(e.r).size ? [e.r, e.l] : [];
        if (known && varsOf(open).size === 1 && varsOf(open).has(v)) { const got = value(open, { [v]: val(g.r) });
          if (near(got, -val(known)) && got) return ['negative', `Your answer makes ${show(open)} come to ${say_(got)}, and you need ${say_(val(known))}. A minus got lost on the way.`];
          const m = isFinite(got) && known[0] !== 'num' && !isMinus(known) && find({ expr: known, text: '', said: '' }, { expr: ['num', got] }, ''); if (m) return m; }
      }
      const p = one(a), q = one(b);
      if (p && q) { // one side copied, the other changed
        const l = sameExpr(p.l, q.l), r = sameExpr(p.r, q.r);
        if (l !== r) { const u = l ? p.r : p.l, w = l ? q.r : q.l; return find({ expr: u, text: a.text.split('=')[l ? 1 : 0], said: a.said }, { expr: w }, textB.split('=')[l ? 1 : 0] || ''); }
      }
    }
    return null;
  }
  const kept = new Map();
  return Object.assign((a, b, textB = b.said ?? b.text) => {
    const key = `${a.text}|${b.text}|${textB}`;
    if (!kept.has(key)) {
      if (kept.size > 300) kept.clear();
      let m = null;
      try { m = find(a, b, textB); } catch { /* an odd shape: say nothing rather than something wrong */ }
      kept.set(key, m && { kind: m[0], why: m[1] });
    }
    return kept.get(key);
  }, { show });
})();

if (typeof module !== 'undefined') module.exports = { mistake };
