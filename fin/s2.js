(function(){
  // Sheet generators, part 2: #17-37 (imaginary numbers, discriminant, quadratic formula, evaluate, end behavior, polynomial operations).
  // Contract: fin/SHEET.md. Every viz number is true; fin/check-s2.mjs recomputes everything.
  const G = {};
  const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuf = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(0, i); const t = b[i]; b[i] = b[j]; b[j] = t; } return b; };
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; };
  const N = (n) => (n < 0 ? "−" : "") + Math.abs(n);
  const PAR = (n) => "(" + N(n) + ")";
  const SUPD = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  const sup = (n) => String(n).split("").map(d => SUPD[+d]).join("");
  const r6 = (x) => { const r = Math.round(x * 1e6) / 1e6; return (r === 0 ? 0 : r).toString(); };
  const ck = (re, im) => r6(re) + "," + r6(im);
  // join signed term strings: "3", "−2x" -> "3 − 2x"
  const seq = (ts) => ts.reduce((s, t, k) => k === 0 ? t : s + (t[0] === "−" ? " − " + t.slice(1) : " + " + t), "");
  const imS = (b) => (Math.abs(b) === 1 ? "" : Math.abs(b)) + "i";
  const imT = (b) => (b < 0 ? "−" : "") + imS(b);
  const cx = (a, b) => !b ? N(a) : !a ? imT(b) : N(a) + (b < 0 ? " − " : " + ") + imS(b);
  const cpar = (a, b) => "(" + cx(a, b) + ")";
  const cand = (a, b) => ({ s: cx(a, b), k: ck(a, b) });
  const simp = (n) => { let s = 1, r = n; for (let f = 2; f * f <= r; f++) while (r % (f * f) === 0) { r /= f * f; s *= f; } return [s, r]; };
  const primes = (n) => { const p = []; for (let f = 2; n > 1; f++) while (n % f === 0) { p.push(f); n /= f; } return p; };
  const sqfOK = (t) => (t.match(/√\(?(\d+)/g) || []).every(m => { const n = Number(m.replace(/\D/g, "")); for (let f = 2; f * f <= n; f++) if (n % (f * f) === 0) return false; return true; });
  // pick 3 wrong answers: cands in order, fill(j) makes more
  function fin(cor, cands, fill) {
    const seenS = new Set([cor.s]), seenK = new Set([cor.k]), w = [];
    const tryAdd = (c) => { if (!c || w.length >= 3 || !sqfOK(c.s) || seenS.has(c.s) || seenK.has(c.k)) return; seenS.add(c.s); seenK.add(c.k); w.push(c.s); };
    cands.forEach(tryAdd);
    for (let j = 1; w.length < 3 && j < 80; j++) tryAdd(fill(j));
    if (w.length < 3) throw new Error("not enough wrong answers");
    return { c: cor.s, w };
  }
  function rootsViz(n) {
    const pr = primes(n), cnt = {}; pr.forEach(v => { cnt[v] = (cnt[v] || 0) + 1; });
    let out = 1, left = 1; Object.keys(cnt).forEach(v => { out *= Math.pow(+v, Math.floor(cnt[v] / 2)); left *= Math.pow(+v, cnt[v] % 2); });
    const o = { t: "roots", n: 2, items: pr.map(String), out: String(out) };
    if (left > 1) o.left = String(left);
    return o;
  }

  /* ================= fcpx: #17-22 ================= */
  const NONSQ = []; for (let n = 8; n <= 80; n++) { const [s, r] = simp(n); if (s > 1 && r > 1) NONSQ.push(n); }
  function cpxRoot(_n) {
    let k = 1, Nn;
    if (_n === 17) { const m = ri(2, 10); Nn = m * m; }
    else if (_n === 18) Nn = pick(NONSQ);
    else if (_n === 19) { const m = ri(2, 9); Nn = m * m; k = pick([2, 3, 4, 5, -2, -3, -4, -5]); }
    else { Nn = pick(NONSQ); k = pick([2, 3, 4, -2, -3, -4, 5, -5]); }
    const [s, r] = simp(Nn), m = k * s, sv = Math.sqrt(r);
    const imR = (mm, rr) => rr === 1 ? imT(mm) : (mm < 0 ? "−" : "") + (Math.abs(mm) === 1 ? "" : Math.abs(mm)) + "i√" + rr;
    const reR = (mm, rr) => rr === 1 ? N(mm) : (mm < 0 ? "−" : "") + (Math.abs(mm) === 1 ? "" : Math.abs(mm)) + "√" + rr;
    const ik = (mm, rr) => ck(0, mm * Math.sqrt(rr)), rk = (mm, rr) => ck(mm * Math.sqrt(rr), 0);
    const I = (mm, rr) => ({ s: imR(mm, rr), k: ik(mm, rr) }), R = (mm, rr) => ({ s: reR(mm, rr), k: rk(mm, rr) });
    const cor = I(m, r);
    const cands = [R(m, r), I(-m, r)];
    if (k !== 1) cands.push(I(s, r), I(k + s, r));
    if (r !== 1) { cands.push(I(m, 1), I(k * s * s, r)); if (sqfOK("√" + s) && s > 1) cands.push(I(k * r, s)); }
    else cands.push(I(k * Nn, 1));
    cands.push(R(-m, r));
    const o = fin(cor, cands, j => I(m + (j % 2 ? j : -j), r));
    const ex = (k === 1 ? "" : N(k)) + "√−" + Nn;
    const pre = k === 1 ? "" : N(k);
    const walk = [[ex, "Start"],
      [pre + "i√" + Nn, "Pull the minus out as i", { t: "calc", rows: [["√−" + Nn, "i√" + Nn]] }],
      [(k === 1 ? "" : N(k) + " · ") + "i · " + (r === 1 ? s : s + "√" + r), r === 1 ? "Each pair under the root comes out as one" : "Pairs come out of the root; the rest stays", rootsViz(Nn)]];
    if (k === 1) walk.push([cor.s, "Put the number in front of i"]);
    else walk.push([cor.s, "Multiply the numbers in front", { t: "calc", rows: [[N(k) + " · " + s, N(m)]] }]);
    return Object.assign(o, { _n, q: "Simplify. Write the answer using i.", ex, why: "√" + Nn + (r === 1 ? " = " + s : " = " + s + "√" + r) + ", and the minus under the root gives an i.", walk });
  }
  function cpxAdd(_n) {
    const op = _n === 22 ? 1 : -1;
    let a, b, c, d, re, im;
    for (let g = 0; g < 400; g++) {
      a = ri(-9, 12) || 5; c = ri(-9, 12) || 4; b = ri(-9, 9) || 3; d = ri(-9, 9) || -2;
      if (op === -1 && Math.random() < 0.6) d = b;
      if (op === 1 && Math.random() < 0.3) d = -b;
      re = a + op * c; im = b + op * d;
      if ((re || im) && !(op === -1 && c === a && d === b)) break;
    }
    const cor = cand(re, im);
    const cands = op === 1
      ? [cand(a + c + b + d, 0), cand(a + c, b - d), cand(a - c, b + d), cand(b + d, a + c), cand(a + c, -(b + d)), cand(a - c, b - d)]
      : [cand(a + c, b + d), cand(a - c, b + d), cand(a + c, b - d), cand(c - a, d - b), cand(a - c + b - d, 0), cand(a - c, d - b)];
    const o = fin(cor, cands, j => cand(re + (j % 2 ? j : -j), im));
    const ex = cpar(a, b) + (op === 1 ? " + " : " − ") + cpar(c, d);
    const c2 = op * c, d2 = op * d; // second bracket as it adds
    const realT = [N(a), N(c2)], imagT = [imT(b), imT(d2)];
    const grp = "(" + seq(realT) + ") + (" + seq(imagT) + ")";
    const like = { t: "like", rows: [{ terms: realT, sum: N(re) }, { terms: imagT, sum: im ? imT(im) : "0" }] };
    const calc = { t: "calc", rows: [[seq(realT), N(re)], [seq(imagT), im ? imT(im) : "0"]] };
    const walk = [[ex, "Start"]];
    if (op === -1) {
      const bTerms = [N(c), imT(d)], flipped = [N(-c), imT(-d)];
      walk.push([seq([N(a), imT(b), N(-c), imT(-d)]), "Minus flips every sign in the second bracket", { t: "arrows", a: ["−1"], b: bTerms, out: flipped }]);
    }
    walk.push([grp, "Plain numbers together, i numbers together", like]);
    walk.push([cor.s, im ? "Add each group" : "Add each group; 0i is just 0", calc]);
    return Object.assign(o, { _n, q: (op === 1 ? "Add" : "Subtract") + ". Write the answer in standard form.", ex, why: op === 1 ? "Add the plain numbers and add the i numbers." : "The minus flips both parts of the second bracket, then add each group.", walk });
  }
  G.fcpx = function () {
    const _n = pick([17, 18, 19, 20, 21, 22]);
    return _n <= 20 ? cpxRoot(_n) : cpxAdd(_n);
  };

  /* ================= fcmul: #23-25 ================= */
  // term text of coefficient c times i^p (p 0..2)
  const itm = (c, p) => p === 0 ? N(c) : (c < 0 ? "−" : "") + (Math.abs(c) === 1 ? "" : Math.abs(c)) + "i" + (p === 2 ? "²" : "");
  G.fcmul = function () {
    const _n = pick([23, 24, 25]);
    const nz = (lo, hi) => { let v = 0; while (!v) v = ri(lo, hi); return v; };
    const mulC = (p, q, r, s) => [p * r - q * s, p * s + q * r];
    let ex, cor, cands, walk, p, q, r, s, re, im;
    if (_n === 23) {
      const imagM = true; // the sheet multiplies by an i number (−3i(7 − i))
      const m = nz(-5, 5), a = nz(-6, 6), b = nz(-6, 6);
      const mm = Math.abs(m) === 1 ? 2 * m : m;
      if (imagM) {
        ex = imT(mm) + cpar(a, b);
        re = -mm * b; im = mm * a;
        const o1 = mm * a, o2 = mm * b; // mm*a i, mm*b i²
        const out = [itm(o1, 1), itm(o2, 2)];
        cor = cand(re, im);
        cands = [cand(mm * b, mm * a), cand(-re, -im), cand(mm * a, -mm * b), cand(0, mm * a), cand(re, 0), cand(mm * b, -mm * a)];
        const l3 = seq([itm(o1, 1), N(-o2)]);
        walk = [[ex, "Start"],
          [seq(out), "Multiply the number in front by each part", { t: "arrows", a: [imT(mm)], b: [N(a), imT(b)], out }],
          [l3, "i² is −1, so " + itm(o2, 2) + " becomes " + N(-o2), { t: "calc", rows: [["i²", "−1"], [itm(o2, 2), N(-o2)]] }],
          [cor.s, "Put the plain number first", { t: "like", rows: [{ terms: [N(re)], sum: N(re) }, { terms: [imT(im)], sum: imT(im) }] }]];
      } else {
        ex = N(mm) + cpar(a, b);
        re = mm * a; im = mm * b;
        cor = cand(re, im);
        cands = [cand(mm * a, b), cand(mm + a, b), cand(re, -im), cand(re + im, 0), cand(-re, im), cand(a, mm * b)];
        const out = [N(re), imT(im)];
        walk = [[ex, "Start"],
          [N(mm) + " · " + N(a) + " + " + N(mm) + " · " + imT(b).replace(/^−/, "(−") + (b < 0 ? ")" : ""), "Multiply " + N(mm) + " by each part", { t: "arrows", a: [N(mm)], b: [N(a), imT(b)], out }],
          [cor.s, "Do each multiplication", { t: "calc", rows: [[N(mm) + " · " + N(a), N(re)], [N(mm) + " · " + imT(b), imT(im)]] }]];
        walk[1][0] = N(mm) + PAR(a) + " + " + N(mm) + "(" + imT(b) + ")";
      }
    } else {
      for (let g = 0; g < 500; g++) {
        p = nz(-5, 5); q = nz(-5, 5); r = nz(-5, 5); s = nz(-5, 5);
        if (_n === 25) { r = p; s = q; }
        [re, im] = mulC(p, q, r, s);
        if (Math.abs(re) <= 30 && Math.abs(im) <= 30 && (_n === 25 || (p !== r || q !== s))) break;
      }
      ex = _n === 25 ? cpar(p, q) + "²" : cpar(p, q) + cpar(r, s);
      cor = cand(re, im);
      cands = _n === 25
        ? [cand(p * p - q * q, 0), cand(p * p + q * q, 2 * p * q), cand(p * p + q * q, 0), cand(p * p - q * q, p * q), cand(p * p - q * q, -2 * p * q), cand(p * p + q * q, p * q)]
        : [cand(p * r + q * s, p * s + q * r), cand(p * r - q * s, p * s), cand(p * r - q * s, -(p * s + q * r)), cand(p * r - q * s, p * s - q * r), cand(p * r, p * s + q * r), cand(-(p * r - q * s), p * s + q * r)];
      const A = p * r, B = p * s, C = q * r, D = q * s;
      const o4 = [itm(A, 0), itm(B, 1), itm(C, 1), itm(D, 2)];
      walk = [[ex, "Start"]];
      if (_n === 25) walk.push([cpar(p, q) + cpar(p, q), "A square means the bracket twice", { t: "plug", parts: [{ s: cpar(p, q) + "²", to: cpar(p, q) + cpar(p, q) }], key: [] }]);
      walk.push([seq(o4), "Multiply each part by each part", { t: "arrows", a: [N(p), imT(q)], b: [N(r), imT(s)], out: o4 }]);
      walk.push([seq([N(A), imT(B), imT(C), N(-D)]), "i² is −1, so " + itm(D, 2) + " becomes " + N(-D), { t: "calc", rows: [["i²", "−1"], [itm(D, 2), N(-D)]] }]);
      const realT = [N(A), N(-D)], imagT = [imT(B), imT(C)];
      walk.push(["(" + seq(realT) + ") + (" + seq(imagT) + ")", "Plain numbers together, i numbers together", { t: "like", rows: [{ terms: realT, sum: N(A - D) }, { terms: imagT, sum: imT(B + C) }] }]);
      walk.push([cor.s, "Add each group", { t: "calc", rows: [[seq(realT), N(A - D)], [seq(imagT), imT(B + C)]] }]);
    }
    const o = fin(cor, cands, j => cand(re + (j % 2 ? j : -j), im));
    return Object.assign(o, { _n, q: _n === 25 ? "Multiply. Write the answer in standard form." : "Multiply. Write the answer in standard form.", ex, why: "Multiply every part by every part, swap i² for −1, then add each group.", walk });
  };

  /* ================= fdisc: #26-28 ================= */
  const polyT = (a, b, c) => { const ts = []; [[a, "x²"], [b, "x"], [c, ""]].forEach(([v, suf]) => { if (!v) return; ts.push((v < 0 ? "−" : "") + ((suf && Math.abs(v) === 1) ? "" : Math.abs(v)) + suf); }); return ts.length ? seq(ts) : "0"; };
  const DISC = { pos: [], zero: [], neg: [] };
  for (let a = -4; a <= 4; a++) for (let b = -12; b <= 12; b++) for (let c = -12; c <= 12; c++) {
    if (!a || !b || !c) continue; const D = b * b - 4 * a * c; if (Math.abs(D) > 100) continue;
    (D > 0 ? DISC.pos : D === 0 ? DISC.zero : DISC.neg).push([a, b, c]);
  }
  const DTYPES = ["Two real solutions", "One real solution", "Two imaginary solutions"];
  G.fdisc = function () {
    const _n = pick([26, 27, 28]);
    const cls = pick(["pos", "zero", "neg"]);
    let [a, b, c] = pick(DISC[cls]);
    const D = b * b - 4 * a * c;
    const move = _n === 27 ? true : Math.random() < 0.15;
    const form = move ? pick(["r1", "r1", "r2"]) : "std";
    if (!move && Math.random() < 0.4) { a = -a; b = -b; c = -c; }
    const std = polyT(a, b, c) + " = 0";
    let ex = std; const walk = [];
    if (form === "r1") {
      const k = -c; ex = polyT(a, b, 0) + " = " + N(k);
      walk.push([ex, "Start"]);
      walk.push([std, "Move everything to one side", { t: "both", l: polyT(a, b, 0), r: N(k), op: (k > 0 ? "− " : "+ ") + Math.abs(k), l2: polyT(a, b, c), r2: "0" }]);
    } else if (form === "r2") {
      const m = -b, mx = (m < 0 ? "−" : "") + (Math.abs(m) === 1 ? "" : Math.abs(m)) + "x", amx = mx.replace("−", "");
      ex = polyT(a, 0, c) + " = " + mx;
      walk.push([ex, "Start"]);
      walk.push([std, "Move everything to one side", { t: "both", l: polyT(a, 0, c), r: mx, op: (m > 0 ? "− " : "+ ") + amx, l2: polyT(a, b, c), r2: "0" }]);
    } else walk.push([ex, "Start"]);
    const four = 4 * a * c;
    walk.push(["(" + N(b) + ")² − 4(" + N(a) + ")(" + N(c) + ")", "Put a, b and c into b² − 4ac",
      { t: "plug", parts: [{ s: "b", to: PAR(b) }, { s: "² − 4" }, { s: "a", to: PAR(a) }, { s: "c", to: PAR(c) }], key: [["a", N(a)], ["b", N(b)], ["c", N(c)]] }]);
    walk.push([N(D), "Work out the square and the product, then subtract", { t: "calc", rows: [["(" + N(b) + ")²", String(b * b)], ["4(" + N(a) + ")(" + N(c) + ")", N(four)], [b * b + " − " + (four < 0 ? "(" + N(four) + ")" : four), N(D)]] }]);
    const cType = D > 0 ? DTYPES[0] : D === 0 ? DTYPES[1] : DTYPES[2];
    walk.push([cType, D > 0 ? "Positive: two real solutions" : D === 0 ? "Zero: one real solution" : "Negative: two imaginary solutions", { t: "disc", v: D }]);
    const w = DTYPES.filter(t => t !== cType).concat([pick(["No solutions", "One imaginary solution"])]);
    return { _n, q: "How many solutions, and what type?", ex, c: cType, w, words: 1, why: "b² − 4ac = " + N(D) + (D > 0 ? ", positive: two real solutions." : D === 0 ? ", zero: one real solution." : ", negative: two imaginary solutions."), walk };
  };

  /* ================= fqf: #29, 30 ================= */
  const QF = { zero: [], perf: [], irr: [] };
  for (const a of [1, 2, 3, -1, -2]) for (let b = -12; b <= 12; b++) for (let c = -40; c <= 40; c++) {
    if (!b || !c) continue; const D = b * b - 4 * a * c; if (D < 0 || D > 100) continue;
    const sq = Math.round(Math.sqrt(D));
    if (D === 0) { if (Math.abs(c) <= 36) QF.zero.push([a, b, c, 0]); }
    else if (sq * sq === D) { if (Math.abs(c) <= 30) QF.perf.push([a, b, c, sq]); }
    else if (a > 0 && Math.abs(c) <= 30 && D <= 60 && simp(D)[0] === 1) QF.irr.push([a, b, c, 0]);
  }
  const frac = (n, d) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; return [n / g, d / g]; };
  const fS = (f) => f[1] === 1 ? N(f[0]) : N(f[0]) + "/" + f[1];
  const fV = (f) => f[0] / f[1];
  G.fqf = function () {
    const _n = pick([29, 30]);
    const u = Math.random(), cls = u < 0.12 ? "zero" : u < 0.8 ? "perf" : "irr";
    const [a, b, c, sd] = pick(QF[cls]);
    const D = b * b - 4 * a * c, p = -b, q = 2 * a;
    const move = _n === 29;
    const std = polyT(a, b, c) + " = 0";
    const walk = [];
    if (move) {
      const k = -c, ex0 = polyT(a, b, 0) + " = " + N(k);
      walk.push([ex0, "Start"]);
      walk.push([std, "Move everything to one side", { t: "both", l: polyT(a, b, 0), r: N(k), op: (k > 0 ? "− " : "+ ") + Math.abs(k), l2: polyT(a, b, c), r2: "0" }]);
    } else walk.push([std, "Start"]);
    const ex = walk[0][0];
    const pa = PAR(a), pb = PAR(b), pc = PAR(c);
    walk.push(["x = (−" + pb + " ± √(" + pb + "² − 4" + pa + pc + "))/(2" + pa + ")", "Put a, b and c into the formula",
      { t: "plug", parts: [{ s: "x = (−" }, { s: "b", to: pb }, { s: " ± √(" }, { s: "b", to: pb }, { s: "² − 4" }, { s: "a", to: pa }, { s: "c", to: pc }, { s: "))/(2" }, { s: "a", to: pa }, { s: ")" }], key: [["a", N(a)], ["b", N(b)], ["c", N(c)]] }]);
    const qS = q < 0 ? "(" + N(q) + ")" : String(q);
    const rowsIn = [[pb + "²", String(b * b)], ["4" + pa + pc, N(4 * a * c)], [b * b + " − " + (4 * a * c < 0 ? "(" + N(4 * a * c) + ")" : 4 * a * c), String(D)], ["−" + pb, N(p)], ["2" + pa, N(q)]];
    let c0, w;
    if (cls === "irr") {
      const cS = "x = (" + N(p) + " ± √" + D + ")/" + qS;
      walk.push([cS, "Work out the root's inside; √" + D + " can't simplify", { t: "calc", rows: rowsIn }]);
      const sdv = Math.sqrt(D), vals = (pp, dd, qq) => [(pp + Math.sqrt(dd)) / qq, (pp - Math.sqrt(dd)) / qq];
      const C = (s, v) => ({ s, k: v.map(r6).sort().join("|") });
      const cor = C(cS, vals(p, D, q)), cands = [];
      cands.push(C("x = (" + N(-p) + " ± √" + D + ")/" + qS, vals(-p, D, q)));
      cands.push(C("x = " + N(p) + " ± √" + D + "/" + q, [p + sdv / q, p - sdv / q]));
      cands.push(C(a === 1 ? "x = " + N(p) + " ± √" + D : "x = (" + N(p) + " ± √" + D + ")/" + a, vals(p, D, a)));
      cands.push(C("x = (" + N(p) + " + √" + D + ")/" + q, [(p + sdv) / q]));
      const D2 = b * b + 4 * a * c;
      if (D2 > 0 && D2 !== D && simp(D2)[0] === 1) cands.push(C("x = (" + N(p) + " ± √" + D2 + ")/" + q, vals(p, D2, q)));
      if (a !== 1) cands.push(C("x = (" + N(p) + " ± √" + D + ")/2", vals(p, D, 2)));
      const o = fin({ s: cor.s, k: cor.k }, cands, j => C("x = (" + N(p + (j % 2 ? j : -j)) + " ± √" + D + ")/" + qS, vals(p + (j % 2 ? j : -j), D, q)));
      c0 = o.c; w = o.w;
    } else {
      const sv = Math.sqrt(D);
      const root = (sgn) => frac(p + sgn * sd, q);
      const r1 = root(1), r2 = root(-1);
      const setS = (fs) => { const u2 = []; fs.forEach(f => { if (!u2.some(g => fV(g) === fV(f))) u2.push(f); }); return u2.map(f => "x = " + fS(f)).join(" or "); };
      const set = (fs) => ({ s: setS(fs), k: fs.map(f => r6(fV(f))).filter((v, i, arr) => arr.indexOf(v) === i).sort().join("|") });
      const cor = set(D === 0 ? [r1] : [r1, r2]);
      const cands = [];
      if (D === 0) {
        cands.push(set([frac(b, q)]), set([frac(p, a)]), set([r1, frac(-p, q)]), set([frac(p, 2)]), set([frac(p, 4 * a)]), set([frac(p + 1, q)]));
      } else {
        cands.push(set([frac(b + sd, q), frac(b - sd, q)]), set([frac(p + sd, a), frac(p - sd, a)]), set([r1]), set([frac(p + D, q), frac(p - D, q)]), set([frac(p + sd, 1), frac(p - sd, 1)]), set([r2]));
        const D2 = b * b + 4 * a * c, s2 = Math.round(Math.sqrt(Math.max(D2, 0)));
        if (D2 > 0 && s2 * s2 === D2) cands.push(set([frac(p + s2, q), frac(p - s2, q)]));
      }
      const o = fin(cor, cands, j => set(D === 0 ? [frac(p + (j % 2 ? j : -j), q)] : [frac(p + sd + (j % 2 ? j : -j), q), r2]));
      c0 = o.c; w = o.w;
      const den = qS;
      const plusS = "x = (" + N(p) + " + " + sd + ")/" + den, minS = "x = (" + N(p) + " − " + sd + ")/" + den;
      walk.push(["x = (" + N(p) + " ± √" + D + ")/" + den, "Work out the root's inside and the bottom", { t: "calc", rows: rowsIn }]);
      walk.push(["x = (" + N(p) + " ± " + sd + ")/" + den, "Take the square root", { t: "calc", rows: [["√" + D, String(sd)]] }]);
      walk.push([c0, D === 0 ? "Plus 0 and minus 0 give one answer" : "Do the plus, then the minus", { t: "split", from: "x = (" + N(p) + " ± " + sd + ")/" + den, l: [plusS, "x = " + fS(r1)], r: [minS, "x = " + fS(r2)] }]);
    }
    return { _n, q: "Solve using the quadratic formula. Give exact answers.", ex, c: c0, w, why: "Plug a, b and c into the formula, work out under the root, then do the plus and the minus.", walk };
  };

  /* ================= fpev: #33, 34 ================= */
  G.fpev = function () {
    const _n = pick([33, 34]);
    const d = _n === 33 ? 3 : 4;
    let T, xv, val;
    for (let g = 0; g < 400; g++) {
      xv = _n === 33 ? pick([-3, -2, -1, 2, 3]) : pick([-2, -1, 1, 2]);
      const mid = shuf(d === 3 ? [2, 1] : [3, 2, 1]);
      const pw = [d].concat(mid.slice(0, ri(1, d === 3 ? 2 : 2))).concat([0]).sort((a, b) => b - a);
      T = pw.map(p => ({ p, c: p === d ? ri(1, 4) * (Math.random() < 0.25 ? -1 : 1) : p === 0 ? ri(2, 12) * pick([-1, 1]) : ri(1, 7) * pick([-1, 1]) }));
      val = T.reduce((s, t) => s + t.c * Math.pow(xv, t.p), 0);
      if (Math.abs(val) <= 100 && T.reduce((m, t) => Math.max(m, Math.abs(t.c * Math.pow(xv, t.p))), 0) <= 80) break;
    }
    const txt = T.map(t => (t.c < 0 ? "−" : "") + (t.p === 0 ? Math.abs(t.c) : (Math.abs(t.c) === 1 ? "" : Math.abs(t.c)) + "x" + (t.p === 1 ? "" : sup(t.p))));
    const ex = "f(x) = " + seq(txt);
    const X = PAR(xv);
    // plug
    const parts = []; let buf = "";
    T.forEach((t, k) => {
      const neg = t.c < 0, a = Math.abs(t.c);
      buf += k === 0 ? (neg ? "−" : "") : (neg ? " − " : " + ");
      if (t.p === 0) { buf += a; return; }
      if (a !== 1) buf += a;
      if (buf) { parts.push({ s: buf }); buf = ""; }
      parts.push({ s: "x", to: X });
      if (t.p > 1) buf += sup(t.p);
    });
    if (buf) parts.push({ s: buf });
    const plugLine = parts.map(p => p.to || p.s).join("");
    // powers
    const body = (t, v) => t.p === 0 ? String(Math.abs(t.c)) : (Math.abs(t.c) === 1 ? "" : Math.abs(t.c)) + "(" + N(v) + ")";
    const signed = (t, k, b) => k === 0 ? (t.c < 0 ? "−" : "") + b : (t.c < 0 ? " − " : " + ") + b;
    const pv = T.map(t => t.p >= 2 ? Math.pow(xv, t.p) : xv);
    const powLine = T.map((t, k) => signed(t, k, body(t, pv[k]))).join("");
    const powRows = T.filter(t => t.p >= 2).map(t => [X + sup(t.p), N(Math.pow(xv, t.p))]);
    const vals = T.map(t => t.c * Math.pow(xv, t.p));
    const mulLine = seq(vals.map(N));
    const mulRows = T.map((t, k) => [(t.c < 0 ? "−" : "") + body(t, pv[k]), N(vals[k])]).filter((r, k) => T[k].p !== 0);
    const addRows = []; let cur = vals[0];
    for (let k = 1; k < vals.length; k++) { const v = vals[k]; addRows.push([N(cur) + (v < 0 ? " − " + Math.abs(v) : " + " + v), N(cur + v)]); cur += v; }
    const walk = [[ex, "Start: put " + N(xv) + " in for x"],
      [plugLine, "Put " + N(xv) + " in for every x", { t: "plug", parts, key: [["x", N(xv)]] }],
      [powLine, "Do the powers first", { t: "calc", rows: powRows }],
      [mulLine, "Multiply each term", { t: "calc", rows: mulRows }],
      ["f(" + N(xv) + ") = " + N(val), "Add from left to right", { t: "calc", rows: addRows }]];
    // wrong answers
    const ev = (fn) => T.reduce((s, t) => s + fn(t), 0);
    const cs = [
      ev(t => t.c * (xv < 0 && t.p % 2 === 0 ? -Math.pow(-xv, t.p) : Math.pow(xv, t.p))),
      ev(t => t.p === 0 ? t.c : t.c * t.p * xv),
      ev(t => t.p === 0 ? t.c : Math.pow(t.c * xv, t.p)),
      ev(t => t.p === 0 ? -t.c : t.c * Math.pow(xv, t.p)),
      val - vals[vals.length - 1],
      ev(t => t.p === 0 ? t.c : Math.abs(t.c) * Math.pow(xv, t.p)),
      ev(t => t.c * Math.pow(xv, t.p) * (t.p === d ? -1 : 1))
    ];
    const seen = new Set([val]), w = [];
    cs.concat([val + 10, val - 10, val + 2, val - 2, val + 1, val - 1, val + 20]).forEach(v => { if (w.length < 3 && Number.isFinite(v) && Math.abs(v) <= 150 && !seen.has(v)) { seen.add(v); w.push(v); } });
    return { _n, q: "Find f(" + N(xv) + ").", ex, c: N(val), w: w.map(N), why: "Put " + N(xv) + " in for x, do the powers, multiply, then add.", walk };
  };

  /* ================= fend: #31, 32 ================= */
  const NAMES = ["constant", "linear", "quadratic", "cubic", "quartic", "quintic"];
  const FR = [["⅓", "1/3", 1 / 3], ["½", "1/2", 1 / 2], ["¼", "1/4", 1 / 4], ["⅔", "2/3", 2 / 3], ["¾", "3/4", 3 / 4]];
  G.fend = function () {
    const _n = pick([31, 32]);
    const d = pick([3, 3, 4, 4, 5, 2]);
    const fracLead = _n === 32 && Math.random() < 0.65, sqrtC = _n === 32 && (!fracLead || Math.random() < 0.5);
    const mids = shuf(d === 2 ? [1] : Array.from({ length: d - 1 }, (_, i) => i + 1)).slice(0, ri(1, Math.min(d - 1, 3)));
    const sgn = () => pick([-1, 1]);
    const T = [];
    if (fracLead) { const f = pick(FR); T.push({ p: d, mag: f[0], txt: f[1], v: f[2], neg: Math.random() < 0.4 }); }
    else T.push({ p: d, mag: String(ri(1, 5)), txt: null, v: 0, neg: Math.random() < 0.3 });
    if (!fracLead) T[0].v = Number(T[0].mag), T[0].txt = T[0].mag;
    mids.forEach(p => { const m = ri(1, 9); T.push({ p, mag: String(m), txt: String(m), v: m, neg: sgn() < 0 }); });
    if (sqrtC) { const r = pick([2, 3, 5, 7]); T.push({ p: 0, mag: "√" + r, txt: "√" + r, v: Math.sqrt(r), neg: Math.random() < 0.4 }); }
    else { const m = ri(2, 15); T.push({ p: 0, mag: String(m), txt: String(m), v: m, neg: sgn() < 0 }); }
    const body = (t) => (t.p > 0 && t.mag === "1" ? "" : t.mag) + (t.p === 0 ? "" : "x" + (t.p === 1 ? "" : sup(t.p)));
    const pT = (ts) => seq(ts.map(t => (t.neg ? "−" : "") + body(t)));
    const std = T.slice().sort((a, b) => b.p - a.p);
    let order = std;
    for (let g = 0; g < 60; g++) { order = shuf(T); if (order[0].p !== 0 && (Math.random() < 0.8 ? order[0].p !== d : true)) break; }
    const reordered = pT(order) !== pT(std);
    const lead = std[0], first = order[0];
    const lcTxt = (t) => (t.neg ? "−" : "") + t.txt;
    const sign = lead.neg ? -1 : 1;
    const ex = "f(x) = " + pT(order);
    const chips = (ts) => ts.map((t, i) => i ? (t.neg ? "− " : "+ ") + body(t) : (t.neg ? "−" : "") + body(t));
    const sortViz = (from, note) => ({ t: "sort", from: chips(from), to: chips(std), hi: 0, note });
    const walk = [[ex, "Start"]];
    if (reordered) walk.push(["f(x) = " + pT(std), "Write the powers in order, biggest first", sortViz(order, "biggest power")]);
    const askEnd = Math.random() < 0.5;
    const endViz = { t: "graph", end: [d, sign] };
    let c, w, q, why;
    const parity = d % 2 === 0;
    if (!askEnd) {
      c = "Degree " + d + ", " + NAMES[d] + ", leading coefficient " + lcTxt(lead);
      const D = (deg, nm, lc) => ({ s: "Degree " + deg + ", " + nm + ", leading coefficient " + lc });
      const cands = [];
      if (first !== lead) cands.push(D(first.p, NAMES[first.p], lcTxt(first)));
      cands.push(D(d, NAMES[d], (lead.neg ? "" : "−") + lead.txt));
      cands.push(D(d, NAMES[d - 1], lcTxt(lead)));
      if (T.length !== d && T.length <= 5) cands.push(D(T.length, NAMES[T.length], lcTxt(lead)));
      cands.push(D(d, NAMES[d], lcTxt(T[T.length - 1])));
      cands.push(D(d - 1, NAMES[d - 1], lcTxt(lead)));
      cands.push(D(d, NAMES[d], lcTxt(std[1])));
      const seen = new Set([c]); w = [];
      cands.forEach(x => { if (w.length < 3 && !seen.has(x.s)) { seen.add(x.s); w.push(x.s); } });
      for (let j = 1; w.length < 3 && j < 20; j++) { const x = D(d + (j % 2 ? 1 : 0), NAMES[Math.min(5, d + (j % 2 ? 1 : 0))], lcTxt(lead) + (j > 2 ? "" : "")).s.replace(/leading coefficient .*/, "leading coefficient " + (lead.neg ? "−" : "") + (Number(lead.mag) ? Number(lead.mag) + j : lead.txt + "1")); if (!seen.has(x)) { seen.add(x); w.push(x); } }
      q = "State the degree, type and leading coefficient.";
      walk.push([lead.mag === "1" ? "x" + (d === 1 ? "" : sup(d)) + ": degree " + d + ", " + NAMES[d] : body(lead).replace(/^.*?x/, "x") + ": degree " + d + ", " + NAMES[d], "The biggest power of x gives the degree and type", sortViz(std, "power " + d + ": " + NAMES[d])]);
      walk.push([lcTxt(lead) + " is in front of x" + (d === 1 ? "" : sup(d)), "That number is the leading coefficient", sortViz(std, "number in front: " + lcTxt(lead))]);
      walk.push([c, "Put it together", endViz]);
      why = "Put the powers in order: the biggest power is the degree, and its number is the leading coefficient.";
    } else {
      const L = parity ? sign : -sign, R = sign;
      const E = (l, r) => "as x → −∞, y → " + (l > 0 ? "+∞" : "−∞") + "; as x → +∞, y → " + (r > 0 ? "+∞" : "−∞");
      c = E(L, R);
      w = [E(-L, R), E(L, -R), E(-L, -R)];
      q = "Describe the end behavior.";
      walk.push(["degree " + d + ", leading coefficient " + lcTxt(lead), "Biggest power, and the number in front of it", sortViz(std, "power " + d + ", number " + lcTxt(lead))]);
      walk.push([d + " is " + (parity ? "even" : "odd") + ": the ends point " + (parity ? "the same way" : "opposite ways"), parity ? "Even degree: both ends point the same way" : "Odd degree: the ends point opposite ways", endViz]);
      walk.push([lcTxt(lead) + " is " + (sign > 0 ? "positive" : "negative") + ": the right end goes " + (sign > 0 ? "up" : "down"), sign > 0 ? "Positive coefficient: the right end goes up" : "Negative coefficient: the right end goes down", endViz]);
      walk.push([c, "Read the left end, then the right end", endViz]);
      why = (parity ? "Even degree: both ends match. " : "Odd degree: the ends are opposite. ") + (sign > 0 ? "Positive: the right end goes up." : "Negative: the right end goes down.");
    }
    return { _n, q, ex, c, w, words: 1, why, walk };
  };

  /* ================= fpops: #35-37 ================= */
  const mono = (c, p) => p === 0 ? String(c) : (c === 1 ? "" : String(c)) + "x" + (p === 1 ? "" : sup(p));
  const tS = (c, p) => (c < 0 ? "−" : "") + mono(Math.abs(c), p);
  const mapKey = (m) => Object.keys(m).filter(p => m[p]).sort().map(p => p + ":" + m[p]).join(",");
  const mapT = (m, order) => { const ps = (order || Object.keys(m).map(Number).sort((a, b) => b - a)).filter(p => m[p]); return ps.length ? seq(ps.map(p => tS(m[p], p))) : "0"; };
  const desc = (m) => Object.keys(m).map(Number).filter(p => m[p]).sort((a, b) => b - a);
  const rpoly = (maxP, lo, hi, mustTop) => {
    const pw = Array.from({ length: maxP + 1 }, (_, i) => i); let set = shuf(pw).slice(0, ri(lo, hi));
    if (mustTop && !set.includes(maxP)) set[0] = maxP;
    set = Array.from(new Set(set)); const m = {};
    set.forEach(p => { m[p] = ri(1, 9) * pick([-1, 1]); }); return m;
  };
  const addM = (A, B, sg) => { const R = {}; [A, B].forEach((M, k) => Object.keys(M).forEach(p => { R[p] = (R[p] || 0) + (k ? sg : 1) * M[p]; })); Object.keys(R).forEach(p => { if (!R[p]) delete R[p]; }); return R; };
  function popAdd(sub, _n) {
    const maxP = sub ? 5 : 4;
    let P, Q, R, oP, oQ;
    for (let g = 0; g < 500; g++) {
      P = rpoly(maxP, 4, 5, true); Q = rpoly(maxP, sub ? 4 : 3, sub ? 4 : 5, Math.random() < 0.7);
      const common = Object.keys(P).filter(p => Q[p]);
      if (common.length && Math.random() < 0.5) { const p = pick(common); Q[p] = sub ? P[p] : -P[p]; }
      R = addM(P, Q, sub ? -1 : 1);
      const ok = Object.keys(R).length && Object.keys(R).every(p => Math.abs(R[p]) <= 13) && Object.keys(P).filter(p => Q[p]).length >= 1;
      oP = Math.random() < 0.6 ? desc(P) : shuf(desc(P)); oQ = Math.random() < 0.8 ? shuf(desc(Q)) : desc(Q);
      if (ok) break;
    }
    const ex = "(" + mapT(P, oP) + ")" + (sub ? " − " : " + ") + "(" + mapT(Q, oQ) + ")";
    const Qe = {}; Object.keys(Q).forEach(p => { Qe[p] = sub ? -Q[p] : Q[p]; });
    const ps = Array.from(new Set(desc(P).concat(desc(Q)))).sort((a, b) => b - a);
    const groups = ps.map(p => { const g = []; if (P[p]) g.push(tS(P[p], p)); if (Q[p]) g.push(tS(Qe[p], p)); return { p, g, co: [P[p], Qe[p]].filter(v => v !== undefined), sum: (P[p] || 0) + (Qe[p] || 0) }; });
    const walk = [[ex, "Start"]];
    if (sub) {
      const bT = oQ.map(p => tS(Q[p], p)), fl = oQ.map(p => tS(-Q[p], p));
      walk.push([seq(oP.map(p => tS(P[p], p)).concat(fl)), "Minus flips every sign in the second bracket", { t: "arrows", a: ["−1"], b: bT, out: fl }]);
    }
    walk.push([groups.map(x => "(" + seq(x.g) + ")").join(" + "), "Group the terms with the same power", { t: "like", rows: groups.map(x => ({ terms: x.g, sum: x.sum ? tS(x.sum, x.p) : "0" })) }]);
    const rows = groups.filter(x => x.co.length > 1).map(x => [seq(x.co.map(N)), N(x.sum)]);
    const cor = { s: mapT(R), k: mapKey(R) };
    walk.push([cor.s, groups.some(x => x.co.length > 1 && !x.sum) ? "Add each group; a 0 term disappears" : "Add each group", { t: "calc", rows }]);
    const C = (M) => ({ s: mapT(M), k: mapKey(M) });
    const cands = [];
    if (sub) {
      cands.push(C(addM(P, Q, 1)));
      const Q1 = Object.assign({}, Q); const f = oQ[0]; const Qm = {}; Object.keys(Q).forEach(p => { Qm[p] = Q[p]; }); Qm[f] = -Q[f]; cands.push(C(addM(P, Qm, 1)));
      cands.push(C(addM(Q, P, -1)));
      const k0 = pick(Object.keys(R)); const Rb = Object.assign({}, R); Rb[k0] = -Rb[k0]; cands.push(C(Rb));
    } else {
      cands.push(C(addM(P, Q, -1)));
      const k0 = pick(Object.keys(R)); const Rb = Object.assign({}, R); Rb[k0] = -Rb[k0]; cands.push(C(Rb));
      const comm = Object.keys(P).filter(p => Q[p] && R[p]);
      if (comm.length) { const p = Math.max(...comm); const Rd = Object.assign({}, R); const v = Rd[p]; delete Rd[p]; Rd[2 * p] = v; cands.push(C(Rd)); }
      const uniq = Object.keys(R).filter(p => !(P[p] && Q[p])); if (uniq.length) { const Rd = Object.assign({}, R); delete Rd[pick(uniq)]; cands.push(C(Rd)); }
    }
    const seen = new Set([cor.k]), w = [];
    cands.forEach(x => { if (w.length < 3 && x.s !== "0" && !seen.has(x.k)) { seen.add(x.k); w.push(x.s); } });
    for (let j = 1; w.length < 3 && j < 60; j++) { const Rb = Object.assign({}, R); const k0 = pick(Object.keys(R)); Rb[k0] += (j % 2 ? 1 : -1) * Math.ceil(j / 2); const x = C(Rb); if (x.s !== "0" && !seen.has(x.k)) { seen.add(x.k); w.push(x.s); } }
    return { _n, q: sub ? "Subtract the polynomials." : "Add the polynomials.", ex, c: cor.s, w, why: sub ? "Flip every sign in the second bracket, then add the terms with the same power." : "Add the terms that have the same power.", walk };
  }
  const MULSETS = []; for (let a = 0; a <= 4; a++) for (let b = 0; b < a; b++) for (let c = 0; c < b; c++) { if (a - b === 1 || b - c === 1) MULSETS.push([a, b, c]); }
  function popMul() {
    let pF, qF, B, R, prods;
    for (let g = 0; g < 500; g++) {
      pF = ri(1, 8) * pick([-1, 1]); qF = ri(1, 6) * pick([-1, 1]);
      const ex3 = pick(MULSETS); B = {}; ex3.forEach(p => { B[p] = ri(1, 4) * (Math.random() < 0.3 ? -1 : 1); });
      prods = []; R = {};
      [[pF, 1], [qF, 0]].forEach(([c0, p0]) => ex3.forEach(p => { prods.push([c0 * B[p], p0 + p]); R[p0 + p] = (R[p0 + p] || 0) + c0 * B[p]; }));
      Object.keys(R).forEach(p => { if (!R[p]) delete R[p]; });
      if (Object.keys(R).length && Object.keys(R).every(p => Math.abs(R[p]) <= 13) && prods.every(t => Math.abs(t[0]) <= 13)) break;
    }
    const bo = desc(B);
    const ex = "(" + seq([tS(pF, 1), tS(qF, 0)]) + ")(" + mapT(B) + ")";
    const out = prods.map(t => tS(t[0], t[1]));
    const ps = Array.from(new Set(prods.map(t => t[1]))).sort((a, b) => b - a);
    const groups = ps.map(p => { const co = prods.filter(t => t[1] === p).map(t => t[0]); return { p, g: co.map(c => tS(c, p)), co, sum: co.reduce((s, v) => s + v, 0) }; });
    const cor = { s: mapT(R), k: mapKey(R) };
    const walk = [[ex, "Start"],
      [seq(out), "Multiply every term by every term", { t: "arrows", a: [tS(pF, 1), tS(qF, 0)], b: bo.map(p => tS(B[p], p)), out }],
      [groups.map(x => "(" + seq(x.g) + ")").join(" + "), "Group the terms with the same power", { t: "like", rows: groups.map(x => ({ terms: x.g, sum: x.sum ? tS(x.sum, x.p) : "0" })) }],
      [cor.s, groups.some(x => x.co.length > 1 && !x.sum) ? "Add each group; a 0 term disappears" : "Add each group", { t: "calc", rows: groups.filter(x => x.co.length > 1).map(x => [seq(x.co.map(N)), N(x.sum)]) }]];
    const C = (M) => ({ s: mapT(M), k: mapKey(M) });
    const hiGroup = groups.find(x => x.co.length > 1);
    const clean = (M) => { Object.keys(M).forEach(p => { if (!M[p]) delete M[p]; }); return M; };
    const rowM = (fn) => { const M = {}; bo.forEach(p => fn(M, p)); return clean(M); };
    const cands = [
      C(rowM((M, p) => { M[p + 1] = (M[p + 1] || 0) + pF * B[p]; })),
      C(rowM((M, p) => { M[p + 1] = (M[p + 1] || 0) + pF * B[p]; M[p] = (M[p] || 0) - qF * B[p]; })),
      C(rowM((M, p) => { M[p + 1] = (M[p + 1] || 0) + pF * B[p] + qF * B[p]; })),
      C(clean((() => { const M = Object.assign({}, R); if (hiGroup) M[hiGroup.p] = hiGroup.co.reduce((s, v) => s + Math.abs(v), 0) * (hiGroup.sum < 0 ? -1 : 1); return M; })())),
      C(clean((() => { const M = Object.assign({}, R); if (hiGroup) delete M[hiGroup.p]; return M; })()))
    ];
    const seen = new Set([cor.k]), w = [];
    cands.forEach(x => { if (w.length < 3 && x.s !== "0" && !seen.has(x.k)) { seen.add(x.k); w.push(x.s); } });
    for (let j = 1; w.length < 3 && j < 60; j++) { const Rb = Object.assign({}, R); const k0 = pick(Object.keys(R)); Rb[k0] += (j % 2 ? 1 : -1) * Math.ceil(j / 2); const x = C(Rb); if (x.s !== "0" && !seen.has(x.k)) { seen.add(x.k); w.push(x.s); } }
    return { _n: 37, q: "Multiply the polynomials.", ex, c: cor.s, w, why: "Multiply every term by every term, then add the terms with the same power.", walk };
  }
  G.fpops = function () {
    const _n = pick([35, 36, 37]);
    return _n === 37 ? popMul() : popAdd(_n === 36, _n);
  };

  Object.assign(window.RRSheet = window.RRSheet || {}, G);
  if (typeof module !== "undefined") module.exports = G;
})();
