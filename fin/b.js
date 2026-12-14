(function(){
  // Unit B: complex numbers, discriminant, quadratic formula. Helpers are prefixed fb_.
  const fb_ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const fb_pick = (a) => a[Math.floor(Math.random() * a.length)];
  const fb_gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; };
  const fb_n = (n) => (n < 0 ? "−" : "") + Math.abs(n);
  const fb_r6 = (x) => { const r = Math.round(x * 1e6) / 1e6; return (r === 0 ? 0 : r).toString(); };
  const fb_ck = (re, im) => fb_r6(re) + "," + fb_r6(im);
  const fb_setKey = (list) => Array.from(new Set(list.map(z => fb_ck(z[0], z[1])))).sort().join("|");
  const fb_imS = (b) => (Math.abs(b) === 1 ? "" : Math.abs(b)) + "i";
  // standard form a + bi
  const fb_cx = (a, b) => {
    if (!b) return fb_n(a);
    if (!a) return (b < 0 ? "−" : "") + fb_imS(b);
    return fb_n(a) + (b < 0 ? " − " : " + ") + fb_imS(b);
  };
  const fb_par = (a, b) => "(" + fb_cx(a, b) + ")";
  const fb_cand = (a, b) => ({ s: fb_cx(a, b), k: fb_ck(a, b) });
  const fb_simp = (n) => { let s = 1, r = n; for (let f = 2; f * f <= r; f++) while (r % (f * f) === 0) { r /= f * f; s *= f; } return [s, r]; };
  const fb_kS = (k) => (k === 1 ? "" : k === -1 ? "−" : fb_n(k));
  const fb_irad = (k, n) => fb_kS(k) + "√−" + n;
  const fb_rimS = (m, r) => (r === 1 ? fb_cx(0, m) : (m < 0 ? "−" : "") + (Math.abs(m) === 1 ? "" : Math.abs(m)) + "i√" + r);
  const fb_rreS = (m, r) => (r === 1 ? fb_n(m) : (m < 0 ? "−" : "") + (Math.abs(m) === 1 ? "" : Math.abs(m)) + "√" + r);
  const fb_mul = (p, q, r, s) => [p * r - q * s, p * s + q * r];

  // choose 3 wrong answers: cands in priority order, fill(j) makes more if needed
  function fb_fin(cor, cands, fill) {
    const seenS = new Set([cor.s]), seenK = new Set([cor.k]), w = [];
    const sqf = (t) => (t.match(/√(\d+)/g) || []).every(m => { const n = Number(m.slice(1)); for (let f = 2; f * f <= n; f++) if (n % (f * f) === 0) return false; return true; });
    const tryAdd = (c) => { if (!c || !sqf(c.s) || w.length >= 3 || seenS.has(c.s) || seenK.has(c.k)) return; seenS.add(c.s); seenK.add(c.k); w.push(c.s); };
    cands.forEach(tryAdd);
    for (let j = 1; w.length < 3 && j < 60; j++) tryAdd(fill(j));
    if (w.length < 3) throw new Error("not enough wrong answers");
    return { c: cor.s, w };
  }

  // polynomial text
  function fb_poly(a, b, c) {
    let s = "";
    [[a, "x²"], [b, "x"], [c, ""]].forEach(([v, suf]) => {
      if (!v) return;
      const ab = Math.abs(v), cs = (suf && ab === 1) ? "" : ab;
      if (s === "") s = (v < 0 ? "−" : "") + cs + suf; else s += (v < 0 ? " − " : " + ") + cs + suf;
    });
    return s || "0";
  }
  function fb_eqForm(a, b, c, form) {
    if (form === "r1") return fb_poly(a, b, 0) + " = " + fb_n(-c);
    if (form === "r2") return fb_poly(a, 0, c) + " = " + fb_poly(0, -b, 0);
    return fb_poly(a, b, c) + " = 0";
  }

  /* ---------------- skill 1: imaginary numbers ---------------- */
  function fb_cpx(tier) {
    let kind;
    if (tier === 0) kind = fb_pick(["sq", "add"]);
    else if (tier === 1) kind = fb_pick(["sqk", "sub"]);
    else kind = fb_pick(["rad", "rad", "rad", "subs", "sub", "add"]);
    if (kind === "sq" || kind === "sqk" || kind === "rad") {
      let k = 1, n;
      if (kind === "sq") { const m = fb_ri(2, 10); n = m * m; }
      else if (kind === "sqk") { const m = fb_ri(2, 9); n = m * m; k = fb_pick([2, 3, 4, 5, 6, -2, -3, -4]); }
      else {
        const r = fb_pick([2, 3, 5, 6, 7, 10]), s = fb_ri(1, 3); n = s * s * r;
        k = fb_pick([1, 1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -1]);
      }
      const [s, r] = fb_simp(n), m = k * s, sv = Math.sqrt(r);
      const cor = { s: fb_rimS(m, r), k: fb_ck(0, m * sv) };
      const cands = [
        { s: fb_rreS(m, r), k: fb_ck(m * sv, 0) },
        { s: fb_rimS(-m, r), k: fb_ck(0, -m * sv) },
        { s: fb_rimS(s, r), k: fb_ck(0, s * sv) },
        { s: fb_rimS(Math.abs(m), r), k: fb_ck(0, Math.abs(m) * sv) },
        { s: fb_rimS(k * r, s), k: fb_ck(0, k * r * Math.sqrt(s)) },
        { s: fb_rimS(m * s, r), k: fb_ck(0, m * s * sv) },
        { s: fb_cx(m, 0), k: fb_ck(m, 0) },
        { s: fb_cx(0, m), k: fb_ck(0, m) }
      ];
      if (r === 1 && k === 1) cands.splice(2, 1);
      const o = fb_fin(cor, cands, j => fb_cand(0, m + (j % 2 ? j : -j)));
      const walk = [[fb_irad(k, n), "Start with the root of a negative"],
        [fb_kS(k) + "i√" + n, "Pull the minus out as i"]];
      if (s > 1 || r === 1) walk.push([r === 1 ? "√" + n + " = " + s : "√" + n + " = " + s + "√" + r, "Take out the perfect square"]);
      walk.push([cor.s, "Multiply the numbers in front"]);
      return Object.assign(o, {
        q: "Simplify. Write the answer in standard form.", ex: fb_irad(k, n),
        why: r === 1 ? "√" + n + " = " + s + ", and the minus under the root gives an i." : "√" + n + " = " + s + "√" + r + ", and the minus gives an i in front.",
        walk, _k: "sqrt", _in: { k, n }
      });
    }
    // add or subtract
    const rg = tier === 0 ? [1, 9] : tier === 1 ? [-9, 9] : [-12, 12];
    let a, b, c, d, op = kind === "add" ? 1 : -1;
    for (let g = 0; g < 200; g++) {
      a = fb_ri(rg[0], rg[1]); b = fb_ri(rg[0], rg[1]) || 3; c = fb_ri(rg[0], rg[1]); d = fb_ri(rg[0], rg[1]) || -2;
      if (tier === 0) { a = fb_ri(1, 9); b = fb_ri(1, 9); c = fb_ri(1, 9); d = fb_ri(1, 9); }
      if (kind === "subs") { d = b; op = -1; }
      if (!(a === 0 || c === 0) || tier === 2) { const re = a + op * c, im = b + op * d; if (re !== 0 || im !== 0) { if (kind === "subs" && a === c) continue; break; } }
    }
    const re = a + op * c, im = b + op * d;
    const cor = fb_cand(re, im);
    let cands;
    if (op === 1) cands = [fb_cand(a + c + b + d, 0), fb_cand(a + c, b - d), fb_cand(a - c, b + d), fb_cand(b + d, a + c), fb_cand(a + c, -(b + d)), fb_cand(a * c, b * d)];
    else cands = [fb_cand(a - c, b + d), fb_cand(a + c, b - d), fb_cand(c - a, d - b), fb_cand(a + c, b + d), fb_cand(a - c, d - b), fb_cand(a - c + b - d, 0)];
    const o = fb_fin(cor, cands, j => fb_cand(re + (j % 2 ? j : -j), im));
    const exS = fb_par(a, b) + (op === 1 ? " + " : " − ") + fb_par(c, d);
    const walk = op === 1
      ? [[exS, "Start"], [fb_n(a) + " + " + fb_n(c) + "  and  " + fb_n(b) + "i + " + fb_n(d) + "i", "Add real parts, then imaginary parts"], [cor.s, "Write in standard form"]]
      : [[exS, "Start"], [fb_cx(a, b) + (c >= 0 ? " − " + c : " + " + (-c)) + (d >= 0 ? " − " + (d === 1 ? "" : d) + "i" : " + " + (d === -1 ? "" : -d) + "i"), "Distribute the minus to both terms"],
        [fb_n(a) + (c >= 0 ? " − " : " + ") + Math.abs(c) + "  and  " + fb_n(b) + "i" + (d >= 0 ? " − " : " + ") + Math.abs(d) + "i", "Real parts, then imaginary parts"], [cor.s, "Write in standard form"]];
    return Object.assign(o, {
      q: (op === 1 ? "Add" : "Subtract") + ". Write the answer in standard form.", ex: exS,
      why: op === 1 ? "Add the real parts and add the imaginary parts." : "Subtract the real parts and the imaginary parts (the minus hits both).",
      walk, _k: op === 1 ? "add" : "sub", _in: { a, b, c, d }
    });
  }

  /* ---------------- skill 2: multiply complex ---------------- */
  function fb_cmul(tier) {
    let p, q, r, s, ex, kind, cands;
    const nz = (lo, hi) => { let v = 0; while (!v) v = fb_ri(lo, hi); return v; };
    if (tier === 0) {
      if (Math.random() < 0.6) { kind = "num"; p = fb_ri(2, 5); q = 0; r = fb_ri(1, 5); s = nz(-5, 5); }
      else { kind = "i"; p = 0; q = 1; r = fb_ri(1, 5); s = fb_ri(1, 5); }
    } else if (tier === 1) {
      if (Math.random() < 0.8) { kind = "bi"; p = 0; q = nz(-4, 4); r = nz(-5, 5); s = nz(-4, 4); }
      else { kind = "num"; p = nz(-4, 4); q = 0; r = nz(-5, 5); s = nz(-5, 5); }
    } else {
      if (Math.random() < 0.35) { kind = "sq"; p = nz(-4, 4); q = nz(-4, 4); r = p; s = q; }
      else { kind = "bin"; p = nz(-4, 4); q = nz(-4, 4); r = nz(-4, 4); s = nz(-4, 4); }
    }
    const [re, im] = fb_mul(p, q, r, s);
    const cor = fb_cand(re, im);
    if (kind === "num") {
      ex = fb_n(p) + fb_par(r, s);
      cands = [fb_cand(p * r, s), fb_cand(r, p * s), fb_cand(p + r, s), fb_cand(p * r, -p * s), fb_cand(-p * r, p * s), fb_cand(p * r + p * s, 0)];
    } else if (kind === "i") {
      ex = "i" + fb_par(r, s);
      cands = [fb_cand(s, r), fb_cand(r, -s), fb_cand(-s, -r), fb_cand(r, s), fb_cand(s, -r)];
    } else if (kind === "bi") {
      ex = fb_cx(0, q) + fb_par(r, s);
      cands = [fb_cand(q * s, q * r), fb_cand(-q * s, -q * r), fb_cand(r, -q * s), fb_cand(-q * s, r), fb_cand(-q * s + q * r, 0), fb_cand(q * r, -q * s)];
    } else if (kind === "sq") {
      ex = fb_par(p, q) + "²";
      cands = [fb_cand(p * p - q * q, 0), fb_cand(p * p + q * q, 2 * p * q), fb_cand(p * p + q * q, 0), fb_cand(p * p - q * q, p * q), fb_cand(p * p - q * q, -2 * p * q), fb_cand(p * p + q * q, p * q)];
    } else {
      ex = fb_par(p, q) + fb_par(r, s);
      cands = [fb_cand(p * r + q * s, p * s + q * r), fb_cand(p * r - q * s, p * s), fb_cand(p * r - q * s, q * r), fb_cand(p * r - q * s, -(p * s + q * r)), fb_cand(p * r, p * s + q * r), fb_cand(-(p * r - q * s), p * s + q * r)];
    }
    const o = fb_fin(cor, cands, j => fb_cand(re + (j % 2 ? j : -j), im));
    let walk;
    if (kind === "num") walk = [[ex, "Start"], [fb_n(p * r) + " " + (p * s < 0 ? "−" : "+") + " " + fb_imS(p * s === 0 ? 1 : Math.abs(p * s)), "Multiply both parts by " + fb_n(p)], [cor.s, "Standard form"]];
    else if (kind === "i") walk = [[ex, "Start"], [fb_imS(r) + " + " + fb_n(s) + "i²", "Distribute i"], ["i² = −1", "Remember i squared"], [cor.s, "Standard form"]];
    else if (kind === "bi") walk = [[ex, "Start"], [fb_cx(0, q * r) + (q * s < 0 ? " − " : " + ") + Math.abs(q * s) + "i²", "Distribute " + fb_cx(0, q)], ["i² = −1", "Remember i squared"], [cor.s, "Real part first"]];
    else {
      // Dec 14 (student: show the steps for things with a lot of calculating): FOIL, swap i² for −1, then group
      const R2 = kind === "sq" ? p : r, S2 = kind === "sq" ? q : s, A = p * R2, B = p * S2, C = q * R2, D = q * S2;
      const sj = (n, suf) => (n < 0 ? " − " : " + ") + (Math.abs(n) === 1 && suf ? "" : Math.abs(n)) + suf;
      const foil = fb_n(A) + sj(B, "i") + sj(C, "i") + sj(D, "i²");
      walk = [];
      if (kind === "sq") walk.push([fb_par(p, q) + fb_par(p, q), "A square is a product twice"]); else walk.push([ex, "Start"]);
      walk.push([foil, "FOIL: first, outer, inner, last"]);
      walk.push([fb_n(A) + sj(B, "i") + sj(C, "i") + sj(-D, ""), "i² = −1, so " + fb_n(D) + "i² becomes " + fb_n(-D)]);
      walk.push(["(" + fb_n(A) + sj(-D, "") + ") + (" + fb_n(B) + sj(C, "") + ")i", "Plain numbers together, i terms together"]);
      walk.push([cor.s, "Add each group"]);
    }
    return Object.assign(o, {
      q: "Multiply. Write the answer in standard form.", ex,
      why: "Multiply every term, then use i² = −1 and combine.",
      walk, _k: "mul", _in: { p, q, r, s }
    });
  }

  /* ---------------- skill 3: the discriminant ---------------- */
  const FB_TYPES = ["Two real solutions", "One real solution", "Two imaginary solutions", "No solutions"];
  function fb_abcFor(cls, aSet, bR, cR) {
    for (let g = 0; g < 8000; g++) {
      const a = fb_pick(aSet), b = fb_ri(bR[0], bR[1]), c = fb_ri(cR[0], cR[1]);
      if (!b || !c) continue;
      const D = b * b - 4 * a * c;
      if (Math.abs(D) > 30) continue;
      if (cls === "pos" && D > 0) return [a, b, c];
      if (cls === "zero" && D === 0) return [a, b, c];
      if (cls === "neg" && D < 0) return [a, b, c];
    }
    return cls === "zero" ? [1, 6, 9] : cls === "pos" ? [1, 5, 4] : [1, 2, 5];
  }
  const fb_typeOf = (D) => (D > 0 ? FB_TYPES[0] : D === 0 ? FB_TYPES[1] : FB_TYPES[2]);
  function fb_disc(tier) {
    const cls = fb_pick(["pos", "zero", "neg"]);
    let a, b, c, form = "std", ask;
    if (tier === 0) { [a, b, c] = fb_abcFor(cls, [1], [-8, 8], [-6, 6]); ask = "type"; }
    else if (tier === 1) { [a, b, c] = fb_abcFor(cls, [-3, -2, 2, 3], [-8, 8], [-6, 6]); ask = Math.random() < 0.75 ? "val" : "type"; }
    else {
      [a, b, c] = fb_abcFor(cls, fb_pick([[-1, -2, -3], [1, 2, 3], [-3, -2, -1, 1, 2, 3]]), [-8, 8], [-6, 6]);
      form = fb_pick(["r1", "r1", "r2", "std"]);
      if (form === "std" && a > 0) { a = -a; c = -c; b = -b; if (b * b - 4 * a * c !== (b * b - 4 * a * c)) a = a; }
      ask = Math.random() < 0.5 ? "val" : "type";
    }
    const D = b * b - 4 * a * c;
    const ex = fb_eqForm(a, b, c, form);
    const std = fb_poly(a, b, c) + " = 0";
    const abc = "a = " + fb_n(a) + ", b = " + fb_n(b) + ", c = " + fb_n(c);
    const walk = [];
    if (form !== "std") walk.push([std, "Move everything to one side"]);
    walk.push([abc, "Read a, b, c"]);
    walk.push(["b² − 4ac = (" + fb_n(b) + ")² − 4(" + fb_n(a) + ")(" + fb_n(c) + ")", "Plug in"]);
    walk.push(["= " + b * b + " " + (4 * a * c < 0 ? "+ " + (-4 * a * c) : "− " + 4 * a * c) + " = " + fb_n(D), "Compute"]);
    if (ask === "val") {
      const cor = { s: fb_n(D), k: fb_r6(D) };
      const mk = (v) => ({ s: fb_n(v), k: fb_r6(v) });
      const cands = [mk(-b * b - 4 * a * c), mk(b * b + 4 * a * c), mk(b * b - a * c), mk(b - 4 * a * c), mk(4 * a * c - b * b), mk(b * b - 4 * Math.abs(a) * c), mk(b * b - 4 * a * -c)];
      const o = fb_fin(cor, cands, j => mk(D + (j % 2 ? j : -j) * 4));
      return Object.assign(o, { q: form === "std" ? "Find the value of b² − 4ac." : "Write in standard form, then find b² − 4ac.", ex, why: "b² − 4ac = " + fb_n(D) + ", with a, b, c from standard form.", walk, _k: "val", _in: { a, b, c } });
    }
    walk.push([fb_typeOf(D), D > 0 ? "Positive: two real" : D === 0 ? "Zero: one real" : "Negative: two imaginary"]);
    const cor = fb_typeOf(D);
    const w = FB_TYPES.filter(t => t !== cor);
    return { q: "How many and what type of solutions?", ex, c: cor, w, words: 1, why: "b² − 4ac = " + fb_n(D) + (D > 0 ? ", positive: two real solutions." : D === 0 ? ", zero: one real solution." : ", negative: two imaginary solutions."), walk, _k: "type", _in: { a, b, c } };
  }

  /* ---------------- skill 4: quadratic formula ---------------- */
  const fb_frs = (n, d) => { const g = fb_gcd(n, d) || 1; n /= g; d /= g; if (d < 0) { n = -n; d = -d; } return d === 1 ? fb_n(n) : fb_n(n) + "/" + d; };
  const fb_frv = (n, d) => n / d;
  // list of [n,d] -> {s,k}
  function fb_setR(list) {
    const strs = [], keys = [];
    list.forEach(([n, d]) => { const s = "x = " + fb_frs(n, d); if (strs.indexOf(s) < 0) strs.push(s); keys.push([fb_frv(n, d), 0]); });
    return { s: strs.join(" or "), k: fb_setKey(keys) };
  }
  // numerator P +- S*sqrt(r) (times i if im) over den; red = reduce
  function fb_rf(P, S, r, den, im, red, only) {
    if (red) { const g = fb_gcd(fb_gcd(P, S), den) || 1; P /= g; S /= g; den /= g; }
    if (den < 0) { den = -den; P = -P; }
    const sv = Math.sqrt(r), roots = [];
    const sg = only === undefined ? [1, -1] : [only];
    sg.forEach(sgn => roots.push(im ? [P / den, sgn * S * sv / den] : [(P + sgn * S * sv) / den, 0]));
    const rad = (S !== 1 ? S : "") + (im ? "i" : "") + (r > 1 ? "√" + r : "") || "1";
    const op = only === 1 ? " + " : only === -1 ? " − " : " ± ";
    let s;
    if (den === 1) s = P ? fb_n(P) + op + rad : (only === -1 ? "−" : only === 1 ? "" : "±") + rad;
    else s = P ? "(" + fb_n(P) + op + rad + ")/" + den : (only === -1 ? "−" : only === 1 ? "" : "±") + rad + "/" + den;
    return { s: "x = " + s, k: fb_setKey(roots) };
  }
  function fb_quad(tier) {
    let a, b, c, form = "std", cls;
    if (tier === 0) {
      cls = "rat";
      let r1 = fb_ri(-4, 4), r2 = Math.random() < 0.2 ? r1 : fb_ri(-4, 4);
      if (r1 === 0 && r2 === 0) r1 = 3;
      a = 1; b = -(r1 + r2); c = r1 * r2;
      if (Math.random() < 0.25 && c !== 0 && b !== 0) form = "r1";
    } else if (tier === 1) {
      cls = "rat";
      for (let g = 0; g < 500; g++) {
        const pat = fb_pick(["k", "k", "frac", "mono"]);
        if (pat === "k") { const k = fb_pick([2, 3]), r1 = fb_ri(-3, 3), r2 = Math.random() < 0.15 ? r1 : fb_ri(-3, 3); a = k; b = -k * (r1 + r2); c = k * r1 * r2; }
        else if (pat === "frac") { const p = fb_pick([2, 3]), qq = nzf(-4, 4), r2 = nzf(-4, 4); a = p; b = p * -r2 - qq; c = qq * r2; /* (p x + qq)(x + r2') */ b = p * r2 + qq; c = qq * r2; }
        else { a = 1; const r1 = fb_ri(-4, 4), r2 = fb_ri(-4, 4); b = -(r1 + r2); c = r1 * r2; }
        if (b === 0 && c === 0) continue;
        if (a === 1 && fb_gcd(b, c) === 0) continue;
        break;
      }
      form = fb_pick(["std", "r1", "r1"]);
      if (form === "r1" && (c === 0 || b === 0)) form = "std";
    } else {
      cls = Math.random() < 0.6 ? "rad" : "imag";
      for (let g = 0; g < 5000; g++) {
        a = fb_pick([1, 1, 2, 3]); b = fb_ri(-8, 8); c = fb_ri(-6, 6);
        if (!b || !c) continue;
        const D = b * b - 4 * a * c;
        if (Math.abs(D) > 30) continue;
        if (cls === "rad") { if (D <= 0) continue; const sd = Math.round(Math.sqrt(D)); if (sd * sd === D) continue; const [s2, r2] = fb_simp(D); if (r2 < 2) continue; }
        else { if (D >= 0) continue; }
        break;
      }
      form = fb_pick(["std", "r1", "r1", "r2"]);
    }
    function nzf(lo, hi) { let v = 0; while (!v) v = fb_ri(lo, hi); return v; }
    const D = b * b - 4 * a * c;
    const ex = fb_eqForm(a, b, c, form);
    let cor, cands, fill, why;
    const abc = "a = " + fb_n(a) + ", b = " + fb_n(b) + ", c = " + fb_n(c);
    const walk = [];
    if (form !== "std") walk.push([fb_poly(a, b, c) + " = 0", "Move everything to one side"]);
    walk.push([abc, "Read a, b, c"]);
    walk.push(["x = (−(" + fb_n(b) + ") ± √((" + fb_n(b) + ")² − 4(" + fb_n(a) + ")(" + fb_n(c) + ")))/(2(" + fb_n(a) + "))", "Plug into the formula"]);
    const fac = 4 * a * c, rootWork = "√(" + (b * b) + (fac > 0 ? " − " : " + ") + Math.abs(fac) + ")";
    if (D >= 0 && Math.sqrt(D) === Math.round(Math.sqrt(D))) {
      const sd = Math.round(Math.sqrt(D));
      const R1 = [-b + sd, 2 * a], R2 = [-b - sd, 2 * a];
      cor = fb_setR([R1, R2]);
      const nR1 = [b + sd, 2 * a], nR2 = [b - sd, 2 * a];
      cands = [
        fb_setR([nR1, nR2]), fb_setR([[-b + sd, a], [-b - sd, a]]), fb_setR([R1]), fb_setR([R2]),
        fb_setR([[-b + sd, 1], [-b - sd, 1]]), fb_setR([[-b + D, 2 * a], [-b - D, 2 * a]]), fb_setR([R1, [-R2[0], R2[1]]]), fb_setR([[-R1[0], R1[1]]]),
        fb_setR([[-b, 2 * a]])
      ];
      fill = j => fb_setR([[R1[0] + j * R1[1], R1[1]], R2]);
      walk.push([rootWork + " = √" + D + " = " + sd, "Work out under the root first"]);
      walk.push(["x = (" + fb_n(-b) + " ± " + sd + ")/" + fb_n(2 * a), "Put it back in"]);
      if (D !== 0) walk.push(["(" + fb_n(-b) + " + " + sd + ")/" + fb_n(2 * a) + " and (" + fb_n(-b) + " − " + sd + ")/" + fb_n(2 * a), "Do the plus, then the minus"]);
      walk.push([cor.s, D === 0 ? "One answer only" : "Simplify each fraction"]);
      why = D === 0 ? "The root is 0, so there is just one answer." : "Use + and − on the root to get both answers.";
    } else {
      const im = D < 0, Dm = Math.abs(D), [s0, r0] = fb_simp(Dm);
      const P0 = -b, S0 = s0, den0 = 2 * a;
      cor = fb_rf(P0, S0, r0, den0, im, true);
      const g = fb_gcd(fb_gcd(P0, S0), den0);
      cands = [
        fb_rf(-P0, S0, r0, den0, im, true), fb_rf(P0, S0, r0, a, im, true), fb_rf(P0, S0, r0, den0, im, true, 1), fb_rf(P0, S0, r0, den0, im, true, -1),
        fb_rf(P0, r0, S0, den0, im, true), fb_rf(P0, S0, r0, den0, !im, true)
      ];
      if (g > 1) cands.splice(2, 0, fb_rf(P0 / g, S0, r0, den0 / g, im, false));
      fill = j => fb_rf(P0 + j, S0, r0, den0, im, true);
      walk.push([rootWork + " = √(" + fb_n(D) + ")", "Work out under the root first"]);
      walk.push(["x = (" + fb_n(-b) + " ± √" + "(" + fb_n(D) + "))/" + fb_n(2 * a), "Put it back in"]);
      if (D < 0 || s0 > 1) walk.push(["√" + fb_n(D) + " = " + (D < 0 ? "i" : "") + (s0 > 1 ? s0 : "") + (r0 > 1 ? "√" + r0 : ""), D < 0 ? "Negative root gives an i" : "Pull out the perfect square"]);
      walk.push([cor.s, "Divide every term by the same number"]);
      why = "Use the formula, simplify the root, then divide every term.";
    }
    const o = fb_fin(cor, cands, fill);
    return Object.assign(o, { q: "Solve using the quadratic formula. Give exact answers.", ex, why, walk, _k: "qf", _in: { a, b, c } });
  }

  /* ---------------- lightning makers ---------------- */
  const fb_tf = (stmt, truth, why) => ({ s: stmt, t: truth, why });
  const fb_coin = () => Math.random() < 0.5;
  const fb_lt1 = [
    () => { const m = fb_ri(2, 12), t = fb_coin(); const claim = t ? m + "i" : fb_pick(["−" + m, "" + m, "−" + m + "i"]); return fb_tf("√−" + m * m + " = " + claim, t, "√" + m * m + " = " + m + ", and the minus gives i: " + m + "i."); },
    () => { const k = fb_ri(2, 6), m = fb_ri(2, 9), t = fb_coin(); const claim = t ? k * m + "i" : fb_pick(["" + k * m, m + "i", (k + m) + "i"]); return fb_tf(k + "√−" + m * m + " = " + claim, t, k + " · " + m + "i = " + k * m + "i."); },
    () => { const a = fb_ri(-9, 9) || 4, b = fb_ri(1, 9), c = fb_ri(-9, 9) || 2, d = fb_ri(1, 9), t = fb_coin(); const claim = t ? fb_cx(a + c, b + d) : fb_pick([fb_cx(a + c, b - d), fb_cx(a + c + b + d, 0), fb_cx(a - c, b + d)]); return fb_tf(fb_par(a, b) + " + " + fb_par(c, d) + " = " + claim, t, "Real parts: " + fb_n(a + c) + ". Imaginary parts: " + fb_n(b + d) + "i."); },
    () => { const a = fb_ri(-9, 9), b = fb_ri(1, 9), c = fb_ri(-9, 9), d = fb_ri(1, 9), t = fb_coin(); const claim = t ? fb_cx(a - c, b - d) : fb_pick([fb_cx(a - c, b + d), fb_cx(a + c, b - d), fb_cx(c - a, d - b)]); return fb_tf(fb_par(a, b) + " − " + fb_par(c, d) + " = " + claim, t, "The minus hits both parts: " + fb_cx(a - c, b - d) + "."); },
    () => { const s = fb_ri(2, 6), r = fb_pick([2, 3, 5, 6, 7]), t = fb_coin(); const claim = t ? s + "i√" + r : fb_pick([s + "√" + r, s * s + "i√" + r, r + "i√" + s]); return fb_tf("√−" + s * s * r + " = " + claim, t, "√" + s * s * r + " = " + s + "√" + r + ", plus an i."); },
    () => fb_coin() ? fb_tf("√−" + "1 = i", true, "i is defined as √−1.") : fb_tf("i = −1", false, "i² = −1, not i."),
    () => { const a = fb_ri(1, 9), t = fb_coin(); return fb_tf("In " + fb_cx(a, 3) + ", the imaginary part is " + (t ? "3" : String(a)), t, "The imaginary part is the number multiplying i."); },
    () => { const k = fb_ri(2, 6), s = fb_ri(2, 5), r = fb_pick([2, 3, 5]), t = fb_coin(); const claim = t ? "−" + k * s + "i√" + r : "−" + k * s + "√" + r; return fb_tf("−" + k + "√−" + s * s * r + " = " + claim, t, "Pull out i and the square: −" + k + " · " + s + " = −" + k * s + "."); }
  ];
  const fb_lt2 = [
    () => fb_coin() ? fb_tf("i² = −1", true, "That is the definition of i.") : fb_tf("i² = 1", false, "i² = −1."),
    () => { const a = fb_ri(2, 9), b = fb_ri(2, 9), t = fb_coin(); const claim = t ? fb_cx(-b, a) : fb_cx(b, a); return fb_tf("i" + fb_par(a, b) + " = " + claim, t, "ai + bi² = " + fb_cx(-b, a) + "."); },
    () => { const n = fb_ri(2, 6), a = fb_ri(1, 8), b = fb_ri(1, 8), t = fb_coin(); const claim = t ? fb_cx(n * a, n * b) : fb_cx(n * a, b); return fb_tf(n + fb_par(a, b) + " = " + claim, t, "Multiply both parts by " + n + "."); },
    () => { const a = fb_ri(1, 6), b = fb_ri(1, 6), t = fb_coin(); const claim = t ? fb_cx(a * a - b * b, 2 * a * b) : fb_cx(a * a - b * b, 0); return fb_tf(fb_par(a, b) + "² = " + claim, t, "The middle term 2ab i is there: " + fb_cx(a * a - b * b, 2 * a * b) + "."); },
    () => { const a = fb_ri(1, 6), b = fb_ri(1, 6), t = fb_coin(); const claim = t ? fb_cx(a * a + b * b, 0) : fb_cx(a * a - b * b, 0); return fb_tf(fb_par(a, b) + fb_par(a, -b) + " = " + claim, t, "The i terms cancel and −b²i² = +b²."); },
    () => { const q = fb_ri(2, 6), t = fb_coin(); return fb_tf("(" + q + "i)(" + q + "i) = " + (t ? fb_n(-q * q) : String(q * q)), t, q + "·" + q + "·i² = −" + q * q + "."); },
    () => { const p = fb_ri(1, 5), q = fb_ri(1, 5), r = fb_ri(1, 5), s = fb_ri(1, 5), t = fb_coin(); const [re, im] = fb_mul(p, q, r, s); const claim = t ? fb_cx(re, im) : fb_cx(p * r + q * s, im); return fb_tf(fb_par(p, q) + fb_par(r, s) + " = " + claim, t, "Real part: " + p * r + " − " + q * s + " = " + fb_n(re) + "."); },
    () => { const m = fb_ri(2, 9), t = fb_coin(); return fb_tf("−" + m + "i · i = " + (t ? String(m) : fb_n(-m)), t, "−" + m + "i² = +" + m + "."); }
  ];
  const fb_lt3 = [
    () => { const [a, b, c] = fb_abcFor(fb_pick(["pos", "zero", "neg"]), [1, 2, 3], [-8, 8], [-8, 8]); const D = b * b - 4 * a * c, t = fb_coin(); const claim = t ? D : D + fb_pick([-8, 8, 4]); return fb_tf(fb_poly(a, b, c) + " = 0 has b² − 4ac = " + fb_n(claim), t, "b² − 4ac = " + b * b + " − 4(" + fb_n(a) + ")(" + fb_n(c) + ") = " + fb_n(D) + "."); },
    () => { const D = fb_ri(1, 60), t = fb_coin(); return fb_tf("If b² − 4ac = " + D + ", there are " + (t ? "two real solutions" : "two imaginary solutions"), t, "Positive means two real solutions."); },
    () => { const D = -fb_ri(1, 60), t = fb_coin(); return fb_tf("If b² − 4ac = " + fb_n(D) + ", there are " + (t ? "two imaginary solutions" : "two real solutions"), t, "Negative means two imaginary solutions."); },
    () => { const t = fb_coin(); return fb_tf("If b² − 4ac = 0, there is " + (t ? "one real solution" : "no solution at all"), t, "Zero means one real (repeated) solution."); },
    () => { const [a, b, c] = fb_abcFor(fb_pick(["pos", "zero", "neg"]), [1], [-9, 9], [-9, 9]); const D = b * b - 4 * a * c, t = fb_coin(); const typ = fb_typeOf(D), claim = t ? typ : fb_pick(FB_TYPES.slice(0, 3).filter(x => x !== typ)); return fb_tf(fb_poly(a, b, c) + " = 0 has " + claim.toLowerCase(), t, "b² − 4ac = " + fb_n(D) + ": " + typ.toLowerCase() + "."); },
    () => { const b = fb_pick([-6, -4, -2, 2, 4, 6, 8, 10]), t = fb_coin(); const c = b * b / 4; return fb_tf("x² " + (b < 0 ? "− " : "+ ") + Math.abs(b) + "x + " + c + " = 0 has " + (t ? "one real solution" : "two real solutions"), t, "b² − 4ac = " + b * b + " − " + 4 * c + " = 0."); },
    () => { const a = fb_pick([2, 3, 4]), b = fb_ri(1, 5), c = fb_ri(1, 5), t = fb_coin(); const D = b * b - 4 * a * c; return fb_tf("In 4x² − 5x = −10, c is " + (t ? "10" : "−10"), t, "Move −10 over first: 4x² − 5x + 10 = 0, so c = 10."); },
    () => { const t = fb_coin(); return fb_tf("In b² − 4ac, the b is squared " + (t ? "first" : "after the minus"), t, "b² is always positive; then subtract 4ac."); },
    () => { const a = fb_ri(1, 4), c = fb_ri(1, 6), t = fb_coin(); return fb_tf("If a and c have the same sign and b = 0, there are " + (t ? "two imaginary solutions" : "two real solutions"), t, "b² − 4ac = −4ac, which is negative."); }
  ];
  const fb_lt4 = [
    () => { const t = fb_coin(); return fb_tf("The quadratic formula has " + (t ? "2a" : "a") + " in the denominator", t, "x = (−b ± √(b² − 4ac))/(2a)."); },
    () => { const r1 = fb_ri(-6, 6), r2 = fb_ri(-6, 6), t = fb_coin(); const b = -(r1 + r2), c = r1 * r2; const claim = t ? [r1, r2] : [-r1, -r2]; if (!t && r1 === 0 && r2 === 0) return fb_tf("x² = 0 has solution x = 0", true, "0 is the only root."); return fb_tf(fb_poly(1, b, c) + " = 0 has solutions x = " + claim[0] + " and x = " + claim[1], t || (claim[0] === r1 && claim[1] === r2), "The solutions add to " + fb_n(-b) + " and multiply to " + fb_n(c) + "."); },
    () => { const t = fb_coin(); return fb_tf("x² − 14x = −49 has " + (t ? "one solution, x = 7" : "two solutions, x = 7 and x = −7"), t, "x² − 14x + 49 = (x − 7)², so just x = 7."); },
    () => { const t = fb_coin(); return fb_tf("2x² + 4x − 30 = 0 has solutions " + (t ? "x = 3 and x = −5" : "x = −3 and x = 5"), t, "(−4 ± 16)/4 = 3 or −5."); },
    () => { const t = fb_coin(); return fb_tf("(−4 ± 2√3)/2 simplifies to " + (t ? "−2 ± √3" : "−2 ± 2√3"), t, "Divide every term by 2, including the radical term."); },
    () => { const t = fb_coin(); return fb_tf("x² − 4x + 5 = 0 has solutions " + (t ? "x = 2 ± i" : "x = 2 ± 1"), t, "(4 ± √−4)/2 = (4 ± 2i)/2 = 2 ± i."); },
    () => { const t = fb_coin(); return fb_tf("In 3x² + 4x − 2 = 0, √(b² − 4ac) is " + (t ? "√40" : "√8"), t, "16 − 4(3)(−2) = 16 + 24 = 40."); },
    () => { const t = fb_coin(); return fb_tf("√40 in simplest radical form is " + (t ? "2√10" : "4√10"), t, "40 = 4 · 10, and √4 = 2."); },
    () => { const t = fb_coin(); return fb_tf("A negative number under the root gives " + (t ? "imaginary solutions" : "no solutions at all"), t, "√−n = i√n, so the answers are imaginary."); }
  ];

  /* ---------------- lessons ---------------- */
  const fb_L1 = [
    { hw: "Final #17-20 · Imaginary numbers", t: "A minus under the root is i", rule: "i = √−1. Pull the minus out as an i, then simplify the root. Write i in front of a radical.", prob: "√−49 and √−18",
      steps: [["√−49 = i√49 = 7i", "Perfect square: just a number"], ["√−18 = i√18", "Not perfect: pull out the i first"], ["√18 = √9 · √2 = 3√2", "Biggest perfect square is 9"], ["√−18 = 3i√2", "Put i in front of the radical"]],
      chk: { q: "Simplify √−27", o: ["3i√3", "3√3", "9i√3", "−3i√3"], a: 0, why: "√27 = 3√3, and the minus gives the i." } },
    { hw: "Final #21-22 · Add and subtract", t: "Real with real, i with i", rule: "Treat the real part and the i part separately. When you subtract, the minus hits BOTH parts of the second number.", prob: "(16 − 9i) − (−2 − 9i)",
      steps: [["16 − 9i + 2 + 9i", "Distribute the minus to both terms"], ["(16 + 2) + (−9i + 9i)", "Group real and imaginary parts"], ["18 + 0i = 18", "The i parts cancel; write just 18"]],
      chk: { q: "Add (9 + 5i) + (11 + 2i)", o: ["20 + 7i", "20 + 3i", "27 + 20i", "20 − 7i"], a: 0, why: "9 + 11 = 20 and 5i + 2i = 7i." } }
  ];
  const fb_L2 = [
    { hw: "Final #23 · Multiply complex", t: "Distribute, then i² = −1", rule: "Multiply every term. Whenever i · i shows up, replace it with −1.", prob: "−3i(7 − i)",
      steps: [["−3i · 7 = −21i", "Multiply the first term"], ["−3i · (−i) = 3i²", "Multiply the second term"], ["3i² = 3(−1) = −3", "Replace i² with −1"], ["−3 − 21i", "Real part first"]],
      chk: { q: "Multiply i(4 + 5i)", o: ["−5 + 4i", "5 + 4i", "−5 − 4i", "4 − 5i"], a: 0, why: "4i + 5i² = 4i − 5." } },
    { hw: "Final #24-25 · Binomials and squares", t: "FOIL, and a square is two factors", rule: "Four products for two binomials. A square means write the factor twice, so there IS a middle term.", prob: "(5 − 2i)²",
      steps: [["(5 − 2i)(5 − 2i)", "A square is a product twice"], ["25 − 10i − 10i + 4i²", "FOIL: four products"], ["25 − 20i + 4(−1)", "Replace i² with −1"], ["21 − 20i", "Combine the real numbers"]],
      chk: { q: "Multiply (2 − 4i)(−3 − 3i)", o: ["−18 + 6i", "6 + 6i", "−18 − 6i", "−6 + 18i"], a: 0, why: "−6 − 6i + 12i + 12i² = −6 + 6i − 12 = −18 + 6i." } }
  ];
  const fb_L3 = [
    { hw: "Final #28 · The discriminant", t: "b² − 4ac gives the type", rule: "D = b² − 4ac. D > 0: two real. D = 0: one real. D < 0: two imaginary.", prob: "x² + 18x + 81 = 0",
      steps: [["a = 1, b = 18, c = 81", "Read a, b, c"], ["D = 18² − 4(1)(81)", "Plug in"], ["D = 324 − 324 = 0", "Compute"], ["D = 0: one real solution", "Zero means one real"]],
      chk: { q: "What type of solutions does x² + 2x + 5 = 0 have?", o: ["Two imaginary solutions", "Two real solutions", "One real solution", "No solutions"], a: 0, why: "D = 4 − 20 = −16, which is negative." } },
    { hw: "Final #26-27 · Rearrange first", t: "Set it equal to 0 before reading c", rule: "Get 0 on one side first. Then read a, b, c with their signs. Watch a negative a.", prob: "4x² − 5x = −10",
      steps: [["4x² − 5x + 10 = 0", "Add 10 to both sides"], ["a = 4, b = −5, c = 10", "Read a, b, c"], ["D = (−5)² − 4(4)(10)", "Plug in"], ["D = 25 − 160 = −135", "Compute"], ["Negative: two imaginary solutions", "Sign of D gives the type"]],
      chk: { q: "Find b² − 4ac for −x² + 2x + 12 = 0", o: ["52", "−44", "−52", "16"], a: 0, why: "4 − 4(−1)(12) = 4 + 48 = 52." } }
  ];
  const fb_L4 = [
    { hw: "Final #29-30 · Quadratic formula", t: "Plug a, b, c into the formula", rule: "x = (−b ± √(b² − 4ac)) / (2a). The ± gives two answers. Divide by 2a.", prob: "x² − 14x = −49",
      steps: [["x² − 14x + 49 = 0", "Move everything to one side"], ["a = 1, b = −14, c = 49", "Read a, b, c"], ["x = (14 ± √(196 − 196))/2", "Plug into the formula"], ["x = 14/2 = 7", "The root is 0: one answer"]],
      chk: { q: "Solve x² + 2x − 15 = 0", o: ["x = 3 or x = −5", "x = −3 or x = 5", "x = 3 or x = 5", "x = 6 or x = −10"], a: 0, why: "(−2 ± 8)/2 = 3 or −5." } },
    { hw: "Final #29-30 · Radical and imaginary answers", t: "Simplify the root, then reduce", rule: "Pull out perfect squares. A negative under the root gives i. Then divide EVERY term by the same number.", prob: "3x² + 4x − 2 = 0",
      steps: [["a = 3, b = 4, c = −2", "Read a, b, c"], ["x = (−4 ± √(16 + 24))/6", "Plug in; 2a = 6"], ["√40 = 2√10", "Pull out the perfect square"], ["x = (−4 ± 2√10)/6", "Put it back"], ["x = (−2 ± √10)/3", "Divide every term by 2"]],
      chk: { q: "Solve x² − 2x + 5 = 0", o: ["x = 1 ± 2i", "x = 1 ± 4i", "x = 2 ± 4i", "x = 1 ± 2"], a: 0, why: "(2 ± √−16)/2 = (2 ± 4i)/2 = 1 ± 2i." } }
  ];

  const U = { skills: [
    { key: "fcpx", tag: "Imaginary numbers", hw: "#17-22",
      rule: "<b>i = √−1</b>, so √−49 = 7i. Add and subtract real parts and i parts separately. Standard form is a + bi.",
      ex: "−2√−72 = −12i√2<br>(9 + 5i) + (11 + 2i) = 20 + 7i",
      gen: fb_cpx, lessons: fb_L1, lt: fb_lt1 },
    { key: "fcmul", tag: "Multiply complex", hw: "#23-25",
      rule: "Multiply every term, then replace <b>i² with −1</b> and combine. A square needs the middle term.",
      ex: "(5 − 2i)² = 25 − 20i + 4i²<br>= 21 − 20i",
      gen: fb_cmul, lessons: fb_L2, lt: fb_lt2 },
    { key: "fdisc", tag: "The discriminant", hw: "#26-28",
      rule: "Set the equation to 0, then <b>b² − 4ac</b>. Positive: two real. Zero: one real. Negative: two imaginary.",
      ex: "x² + 18x + 81 = 0<br>324 − 324 = 0: one real solution",
      gen: fb_disc, lessons: fb_L3, lt: fb_lt3 },
    { key: "fqf", tag: "Quadratic formula", hw: "#29-30",
      rule: "x = (−b ± √(b² − 4ac)) / 2a. Simplify the root, then divide <b>every</b> term.",
      ex: "2x² + 4x − 30 = 0<br>x = (−4 ± 16)/4: x = 3 or x = −5",
      gen: fb_quad, lessons: fb_L4, lt: fb_lt4 }
  ] };
  (window.RRFin = window.RRFin || { units: [] }).units.push(U);
  if (typeof module !== "undefined") module.exports = U;
})();
