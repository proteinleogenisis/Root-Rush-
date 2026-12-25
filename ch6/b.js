(function(){
  "use strict";
  // Chapter 6, part 2: H4 graphs, H5 solving, H6 models, H7 Honors logs. Contract: ch6/CONTRACT.md. Checked by ch6/check-b.mjs.
  const M = "−", SUBS = "₀₁₂₃₄₅₆₇₈₉", DOM = "−∞ < x < ∞", ALLY = "−∞ < y < ∞";
  const MAX_Y = 400;   // biggest y in any table or point
  const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const coin = () => Math.random() < 0.5;
  const nzr = (a, b) => { let n = 0; while(!n) n = ri(a, b); return n; };
  const shuf = a => { a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while(b){ const t = a % b; a = b; b = t; } return a; };
  const N = v => v < 0 ? M + (-v) : "" + v;
  const PN = v => v < 0 ? "(" + N(v) + ")" : "" + v;
  const SG = v => !v ? "" : v < 0 ? " " + M + " " + (-v) : " + " + v;
  const cx = v => v === 1 ? "" : v === -1 ? M : N(v);
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const sp = s => "<sup>" + s + "</sup>";
  const pw = n => n === 2 ? "²" : n === 3 ? "³" : sp(typeof n === "number" ? N(n) : n);
  const lin = (m, n) => cx(m) + "x" + SG(n);
  const inner = h => "x" + SG(-h);
  const FR = { "0.5": "1/2", "0.25": "1/4" };
  const third = v => Math.abs(v - 1 / 3) < 1e-9;
  const rt = v => third(v) ? "1/3" : FR[v] || N(v);                       // a multiplier: 2, 1/2, 1/3
  const bT = b => b === "e" ? "e" : b < 1 ? "(" + rt(b) + ")" : "" + b;   // the same as a base
  const bV = b => b === "e" ? Math.E : b;
  const LG = b => b === "e" ? "ln" : b === 10 ? "log" : "log" + String(b).split("").map(d => SUBS[d]).join("");
  const lb = (b, v) => Math.log(v) / Math.log(bV(b));
  const frac = (n, d) => { if(d < 0){ n = -n; d = -d; } const g = gcd(n, d) || 1; n /= g; d /= g; return d === 1 ? N(n) : N(n) + "/" + d; };
  const xEq = (n, d) => ({ s: "x = " + frac(n, d || 1), k: (n / (d || 1)).toFixed(6) });
  const kv = v => (+v.toPrecision(7)).toString();
  const RETRY = { retry: 1 };
  const cd = (s, k) => ({ s: s, k: k === undefined ? s : k });
  // three wrong answers: real slips first (in random order), then fill() if they collide
  function choose(R, cands, fill){
    const seen = new Set([R.k]), texts = new Set([R.s]), out = [];
    const take = o => { if(!o || seen.has(o.k) || texts.has(o.s) || /NaN|Infinity|undefined/.test(o.s + o.k)) return; seen.add(o.k); texts.add(o.s); out.push(o.s); };
    shuf(cands.filter(Boolean)).forEach(o => { if(out.length < 3) take(o); });
    for(let i = 0; fill && i < 60 && out.length < 3; i++) take(fill());
    if(out.length < 3) throw RETRY;
    return out;
  }
  function gen(ns, fn){
    return function(){
      const n = pick(ns);
      for(let i = 0; i < 2000; i++){
        try { const p = fn(n); p._n = n; p._v = 1; return p; } catch(e){ if(e !== RETRY) throw e; }
      }
      throw new Error("ch6 b: could not build " + n);
    };
  }
  const tf = (s, good, bad, why) => () => { const t = coin(); return { s: s + (t ? good : bad), t: t, why: why }; };
  const both = (l, r, op, l2, r2) => ({ t: "both", l: l, r: r, op: op, l2: l2, r2: r2 });
  const calc = rows => ({ t: "calc", rows: rows });
  const loop = (b, p, v, to) => ({ t: "loop", b: bT(b), p: "" + p, v: "" + v, to: to });
  const addSub = n => n < 0 ? "Add " + (-n) + " to both sides" : "Subtract " + n + " from both sides";   // removes "+ n"
  const opOf = n => n < 0 ? "+ " + (-n) : M + " " + n;
  const mulStr = (b, e) => Array(e).fill(b).join(" · ");
  const ADD = "Add to both sides", SUB = "Subtract from both sides", DIV = "Divide both sides";
  const BOTH = [[/^Add .* to both sides/, ADD], [/^Subtract .* from both sides/, SUB], [/^Divide both sides/, DIV]];

  // ================= graphs =================
  const expF = (b, a, h, k) => (a === 1 ? "" : a === -1 ? M : N(a) + " · ") + bT(b) + sp(inner(h)) + SG(k);
  const logF = (b, a, h, k) => (a === 1 ? "" : a === -1 ? M : N(a) + " ") + LG(b) + " " + (h ? "(" + inner(h) + ")" : "x") + SG(k);
  const fF = { exp: expF, log: logF };
  const fV = { exp: (b, a, h, k) => x => a * Math.pow(bV(b), x - h) + k, log: (b, a, h, k) => x => a * lb(b, x - h) + k };
  const XK = { exp: [0, 1, 2], log: [8, 11, 20] };
  const fKey = (f, b, a, h, k) => XK[f].map(x => kv(fV[f](b, a, h, k)(x))).join();
  function gz(f, b, a, h, k, from){
    const pts = f === "exp" ? [[h, a + k]] : [[h + 1, k]];
    if(b !== "e"){ if(f === "log"){ if(b <= 5) pts.push([h + b, a + k]); } else if(b < 1) pts.push([h - 1, a / b + k]); else pts.push([h + 1, a * b + k]); }
    const v = { t: "graph", f: f, b: b, a: a, h: h, k: k, pts: pts, asym: 1 };
    if(from) v.from = from;
    return v;
  }
  const eBase = () => pick([2, 2, 3, 3, 4, 0.5, "e"]), lBase = () => pick([2, 2, 3, 3, 4, 5, 10, "e"]);

  const xgkey = gen([6401, 6402, 6403, 6404, 6405], function(n){
    const isLog = n === 6403 || n === 6404, f = isLog ? "log" : "exp", b = isLog ? lBase() : eBase();
    let a = pick([1, 1, 1, 2, 3, -1, -2]), h = nzr(-5, 5), k = nzr(-6, 6);
    if(!isLog && coin()) h = 0;
    if(isLog && coin()) k = 0;
    if(n === 6402 && Math.random() < 0.15) k = 0;
    if(n === 6405){ h = 0; if(a + k === 0) throw RETRY; }
    const ex = "y = " + fF[f](b, a, h, k), _p = { f: f, b: b, a: a, h: h, k: k }, g = gz(f, b, a, h, k), up = a > 0;
    if(n === 6401){
      const c = "y = " + N(k);
      return { q: "What is the asymptote of this graph?", ex: ex, c: c, _p: _p,
        w: choose(cd(c), [cd("y = " + N(-k)), cd("x = " + N(k)), cd("y = 0"), h ? cd("x = " + N(h)) : cd("x = 0"), h ? cd("y = " + N(h)) : null]),
        why: "Look at the number at the end: " + N(k) + ". The graph flattens out along y = " + N(k) + ".",
        walk: [[ex, "Exponential graph: look at the number at the end"], ["end: " + N(k), "The number at the end is " + N(k), g], [c, "The graph flattens out at that height", g]] };
    }
    if(n === 6402){
      const rg = (s, v) => s > 0 ? N(v) + " < y < ∞" : "−∞ < y < " + N(v), rc = s => cd(DOM + ", " + s), c = rc(rg(a, k));
      return { q: "What are the domain and range?", ex: ex, c: c.s, _p: _p, words: 1,
        w: choose(c, [rc(rg(-a, k)), rc(rg(a, -k)), rc(up ? N(k) + " ≤ y < ∞" : "−∞ < y ≤ " + N(k)), rc(ALLY), cd(N(k) + " < x < ∞, " + ALLY), h ? rc(rg(a, h)) : null]),
        why: "Any x works. " + (k ? "The number at the end is the asymptote, y = " + N(k) : "No number at the end means the asymptote is y = 0") + ". " + (up ? "No minus in front: above it." : "Minus in front: below it."),
        walk: [[ex, "Look at three things: shape, end, front"], [DOM, "An exponent takes any x", g],
          ["asymptote y = " + N(k), k ? "The number at the end is " + N(k) : "No number at the end means 0", g],
          [rg(a, k), up ? "No minus in front: above the asymptote" : "Minus in front: below the asymptote", g],
          [c.s, "Domain and range together", g]] };
    }
    if(n === 6403){
      const c = "x = " + N(h);
      return { q: "What is the asymptote of this graph?", ex: ex, c: c, _p: _p,
        w: choose(cd(c), [cd("x = " + N(-h)), cd("y = " + N(h)), cd("x = 0"), cd("y = " + N(k)), k ? cd("x = " + N(k)) : null]),
        why: "Look inside the bracket: " + inner(h) + ". It is 0 when x = " + N(h) + ".",
        walk: [[ex, "Log graph: look inside the bracket"], [inner(h) + " = 0", "The asymptote is where the inside is 0", g],
          [c, "Inside is opposite: " + (h > 0 ? "add " + h + " to" : "subtract " + (-h) + " from") + " both sides", both(inner(h), "0", h > 0 ? "+ " + h : M + " " + (-h), "x", N(h))]] };
    }
    if(n === 6404){
      const c = cd(N(h) + " < x < ∞, " + ALLY);
      return { q: "What are the domain and range?", ex: ex, c: c.s, _p: _p, words: 1,
        w: choose(c, [cd(N(-h) + " < x < ∞, " + ALLY), cd(DOM + ", " + N(h) + " < y < ∞"), cd(N(h) + " ≤ x < ∞, " + ALLY), cd("−∞ < x < " + N(h) + ", " + ALLY), cd(DOM + ", " + ALLY), cd(N(h) + " < x < ∞, " + N(k) + " < y < ∞")]),
        why: "A log needs a positive inside, so x is above " + N(h) + ". A log reaches every y.",
        walk: [[ex, "Look inside the bracket first"], [inner(h) + " > 0", "A log needs a positive inside", g],
          [N(h) + " < x < ∞", "Inside is opposite: x is above " + N(h), g], [ALLY, "A log graph reaches every y", g], [c.s, "Domain and range together", g]] };
    }
    const y0 = a + k, pt = (x, y) => cd("(" + N(x) + ", " + N(y) + ")"), c = pt(0, y0), pre = a === 1 ? "" : a === -1 ? M : N(a) + " · ";
    return { q: "Where does this graph cross the y-axis?", ex: ex, c: c.s, _p: _p,
      w: choose(c, [pt(0, k), b !== "e" && b >= 1 ? pt(0, a * b + k) : null, pt(y0, 0), pt(0, a - k), a !== 1 ? pt(0, a) : pt(0, 1)], () => pt(0, y0 + pick([-1, 1, 2]))),
      why: "Put in x = 0. Any number to the power 0 is 1, so y = " + N(a) + SG(k) + " = " + N(y0) + ".",
      walk: [[ex, "On the y-axis, x is 0"],
        ["y = " + pre + bT(b) + sp("0") + SG(k), "Put 0 in for x", { t: "plug", parts: [{ s: "y = " + pre + bT(b) }, { s: sp("x"), to: sp("0") }, { s: SG(k) }], key: [[sp("x"), "0"]] }],
        ["y = " + (Math.abs(a) === 1 ? N(a) : pre + "1") + SG(k), "Any number to the power 0 is 1", calc([[bT(b) + sp("0"), "1"]])],
        ["y = " + N(y0), "Work out the number", calc((Math.abs(a) === 1 ? [] : [[N(a) + " · 1", N(a)]]).concat([[N(a) + SG(k), N(y0)]]))],
        [c.s, "Write the point: x is 0", g]] };
  });

  // ---------- moves ----------
  function moves(a, h, k){
    const p = [];
    if(a < 0) p.push("flip over x-axis");
    if(Math.abs(a) > 1) p.push("stretch × " + Math.abs(a));
    if(h) p.push((h > 0 ? "right " : "left ") + Math.abs(h));
    if(k) p.push((k > 0 ? "up " : "down ") + Math.abs(k));
    return cap(p.join(", "));
  }
  const xgmove = gen([6411, 6412, 6413, 6414], function(n){
    const f = n === 6413 ? "log" : n === 6414 ? pick(["exp", "log"]) : "exp", b = f === "log" ? pick([2, 3, 4, 5, 10, "e"]) : pick([2, 3, 4, 5, "e"]);
    let a = 1, h = nzr(-5, 5), k = nzr(-5, 5);
    if(n === 6412 || (n !== 6411 && coin())){ a = pick(n === 6414 ? [-1, 2, 3] : [-1, -1, 2, 3, -2, -3]); if(coin()) h = 0; else k = 0; }
    const F = fF[f], par = "y = " + F(b, 1, 0, 0), eq = "y = " + F(b, a, h, k), _p = { f: f, b: b, a: a, h: h, k: k };
    const alt = [[a, -h, k], [a, h, -k], [a, k, h], [-a, h, k], [a, -h, -k], [1, h, k], [a, -k, h], [a, -k, -h]];
    const key = v => fKey(f, b, v[0], v[1], v[2]);
    const front = a === -1 ? "A minus in front flips it" : a < 0 ? "Minus in front flips it; the size stretches it" : "The number in front stretches it";
    const why = "Inside is opposite, the end is as it looks" + (a === 1 ? "." : ", the front " + (a === -1 ? "flips." : a < 0 ? "flips and stretches." : "stretches."));
    const fill = () => [a, pick([h, -h, h + 1]), pick([k, -k, k + 1])];
    if(n !== 6414){
      // after a flip, "up 3" and "down 3" can both be argued (down 3 first, then flip), so that pair is never offered together
      const mk = v => { if(a < 0 && k && v[0] === a && v[1] === h && v[2] === -k) return null; const s = moves(v[0], v[1], v[2]); return s ? cd(s, key(v)) : null; }, c = mk([a, h, k]), walk = [[eq, "Compare it with the parent graph"]];
      if(a !== 1) walk.push([(a === -1 ? "minus in front" : N(a) + " in front") + ": " + moves(a, 0, 0).toLowerCase(), front, gz(f, b, a, 0, 0, [1, 0, 0])]);
      if(h) walk.push([inner(h) + ": " + moves(1, h, 0).toLowerCase(), "Inside is opposite: " + SG(-h).trim() + " goes " + (h > 0 ? "right" : "left"), gz(f, b, a, h, 0, [a, 0, 0])]);
      if(k) walk.push([SG(k).trim() + ": " + moves(1, 0, k).toLowerCase(), "The end is as it looks: " + SG(k).trim() + " goes " + (k > 0 ? "up" : "down"), gz(f, b, a, h, k, [a, h, 0])]);
      walk.push([c.s, "Put the moves together", gz(f, b, a, h, k)]);
      return { q: "Describe the moves from the parent " + par + ".", ex: eq, c: c.s, w: choose(c, alt.map(mk), () => mk(fill())), why: why, walk: walk, words: 1, _p: _p };
    }
    const mk = v => cd("y = " + F(b, v[0], v[1], v[2]), key(v)), walk = [[par, "The parent graph we start with", gz(f, b, 1, 0, 0)]];
    if(a !== 1) walk.push(["y = " + F(b, a, 0, 0), a < 0 ? "Flip: put a minus in front" : "Stretch: put " + a + " in front", gz(f, b, a, 0, 0, [1, 0, 0])]);
    if(h) walk.push(["y = " + F(b, a, h, 0), cap(moves(1, h, 0)) + " goes inside as the opposite: " + SG(-h).trim(), gz(f, b, a, h, 0, [a, 0, 0])]);
    if(k) walk.push(["y = " + F(b, a, h, k), cap(moves(1, 0, k)) + " goes at the end as it looks", gz(f, b, a, h, k, [a, h, 0])]);
    const mv = [h ? moves(1, h, 0).toLowerCase() : "", k ? moves(1, 0, k).toLowerCase() : ""].filter(Boolean).join(" and ");
    const q = (a === 1 ? "Move this graph " + mv : (a < 0 ? "Flip this graph over the x-axis" : "Stretch this graph vertically by " + a) + ", then move it " + mv) + ". Write the new equation.";
    return { q: q, ex: par, c: mk([a, h, k]).s, w: choose(mk([a, h, k]), alt.map(mk), () => mk(fill())), why: why, walk: walk, _p: _p };
  });

  // ================= same base =================
  const SAME = "Same base, so the exponents are equal", LOOKB = b => "Look for one small base: " + b;
  const bases = (b, l, r) => ({ t: "bases", b: "" + b, l: l, r: r, out: l + " = " + r });
  const SB = [[2, 7], [2, 7], [3, 4], [5, 3], [10, 4]];
  const xsame = gen([6601, 6602, 6603, 6604], function(n){
    const fin = (ex, xn, xd, cands, walk, why, _p) => { const c = xEq(xn, xd); return { q: "Solve for x.", ex: ex, c: c.s, w: choose(c, cands, () => xEq(xn + pick([-2, -1, 1, 2]) * xd, xd)), why: why, walk: walk, _p: _p }; };
    const why = (b, l, r) => "Write both sides with base " + b + ". Same base, so " + l + " = " + r + ".";
    if(n === 6601 || n === 6602){
      const t = pick(SB), b = t[0], E = ri(2, t[1]), Nn = Math.pow(b, E), m = n === 6601 ? ri(2, 5) : pick([1, 1, 2, 3]), k = n === 6601 ? 0 : nzr(-6, 6), top = E - k, L = lin(m, k), ex = b + sp(L) + " = " + Nn;
      if(top % m && (n === 6602 || Math.random() < 0.8) || !top) throw RETRY;
      const walk = [[ex, LOOKB(b)], [b + sp(L) + " = " + b + pw(E), "Write " + Nn + " with base " + b, calc([[mulStr(b, E), "" + Nn]])], [L + " = " + E, SAME, bases(b, L, "" + E)]];
      if(k) walk.push([lin(m, 0) + " = " + N(top), addSub(k), both(L, "" + E, opOf(k), lin(m, 0), N(top))]);
      if(m > 1) walk.push(["x = " + frac(top, m), "Divide both sides by " + m, both(m + "x", N(top), "÷ " + m, "x", frac(top, m))]);
      const cands = k ? [xEq(E + k, m), m > 1 ? xEq(top, 1) : null, xEq(Nn - k, m), xEq(-top, m), xEq(Nn / b - k, m)] : [xEq(E), xEq(E - m), xEq(E * m), xEq(Nn / b, m), xEq(Nn, m)];
      return fin(ex, top, m, cands, walk, why(b, L, E), { b: b, m: m, k: k, N: Nn });
    }
    if(n === 6603){
      // left (b^p)^(m x), right (b^q)^(x + s), with p·m = q + 1 so only one x is left
      const t = pick([[2, 2, 1, 1], [3, 2, 1, 1], [5, 2, 1, 1], [10, 2, 1, 1], [2, 3, 1, 2], [3, 3, 1, 2], [5, 3, 1, 2], [2, 2, 2, 3], [3, 2, 2, 3]]), b = t[0], p = t[1], m = t[2], q = t[3], s = nzr(-6, 6), P = Math.pow(b, p), Q = Math.pow(b, q), D = q * s, A = p * m;
      if(Math.abs(D) > 12) throw RETRY;
      const R0 = inner(-s), R1 = lin(q, D), ex = P + sp(lin(m, 0)) + " = " + Q + sp(R0), rows = [[mulStr(b, p), "" + P]]; if(q > 1) rows.push([mulStr(b, q), "" + Q]);
      const walk = [[ex, LOOKB(b)],
        ["(" + b + pw(p) + ")" + sp(lin(m, 0)) + " = " + (q > 1 ? "(" + b + pw(q) + ")" : b) + sp(R0), "Write " + P + (q > 1 ? " and " + Q : "") + " with base " + b, calc(rows)],
        [b + sp(lin(A, 0)) + " = " + b + sp(R1), "Power of a power: multiply the exponents", q > 1 ? { t: "arrows", a: ["" + q], b: ["x", N(s)], out: [q + "x", N(D)] } : calc([[p + " · " + lin(m, 0), lin(A, 0)]])],
        [lin(A, 0) + " = " + R1, SAME, bases(b, lin(A, 0), R1)],
        ["x = " + N(D), "Subtract " + lin(q, 0) + " from both sides", both(lin(A, 0), R1, M + " " + lin(q, 0), "x", N(D))]];
      return fin(ex, D, 1, [xEq(-D), xEq(D, A + q), xEq(D, A), q > 1 ? xEq(s) : xEq(-2 * s), m > 1 ? xEq(s, m - 1) : null], walk, why(b, lin(A, 0), R1), { b: b, P: P, m: m, Q: Q, s: s });
    }
    const t = pick(SB), b = t[0], E = ri(2, Math.min(t[1], 6)), Nn = Math.pow(b, E), v = pick([1, 2, 3]);
    if(v === 3){
      const ex = "(1/" + b + ")" + sp("x") + " = " + Nn;
      return fin(ex, -E, 1, [xEq(E), xEq(1, E), xEq(-1, E), xEq(-Nn / b), xEq(Nn / b)], [[ex, LOOKB(b)], ["(1/" + b + ")" + sp("x") + " = " + b + pw(E), "Write " + Nn + " with base " + b, calc([[mulStr(b, E), "" + Nn]])],
        [b + sp("−x") + " = " + b + pw(E), "1/" + b + " is " + b + " with a negative exponent", { t: "flip", from: b + sp("−1"), stay: "1", move: "" + b, out: "1/" + b }],
        ["−x = " + E, SAME, bases(b, "−x", "" + E)], ["x = " + N(-E), "Divide both sides by −1", both("−x", "" + E, "÷ (−1)", "x", N(-E))]],
        why(b, "−x", E), { b: 1 / b, m: 1, k: 0, N: Nn });
    }
    const k = v === 2 ? nzr(-5, 5) : 0, L = lin(1, k), ex = b + sp(L) + " = 1/" + Nn, X = -E - k;
    if(!X) throw RETRY;
    const walk = [[ex, LOOKB(b)], [b + sp(L) + " = 1/" + b + pw(E), "Write " + Nn + " with base " + b, calc([[mulStr(b, E), "" + Nn]])],
      [b + sp(L) + " = " + b + pw(-E), "Move it up: the exponent turns negative", { t: "flip", from: b + pw(-E), stay: "1", move: b + pw(E), out: "1/" + b + pw(E) }],
      [L + " = " + N(-E), SAME, bases(b, L, N(-E))]];
    if(k) walk.push(["x = " + N(X), addSub(k), both(L, N(-E), opOf(k), "x", N(X))]);
    return fin(ex, X, 1, k ? [xEq(E - k), xEq(-E + k), xEq(E + k), xEq(1 - k * E, E)] : [xEq(E), xEq(1, E), xEq(-1, E), xEq(-Nn / b)], walk, why(b, L, N(-E)), { b: b, m: 1, k: k, N: 1 / Nn });
  });

  // ================= isolate, write the log, decimal =================
  const dec3 = v => (v < 0 ? M : "") + Math.abs(v).toFixed(3), dots = v => (Math.floor(v * 1e4 + 1e-9) / 1e4).toFixed(4) + "…";
  const xuselog = gen([6611, 6612, 6613, 6614], function(n){
    const b = pick([2, 2, 10, 10, "e", "e"]), a = n === 6612 || n === 6614 ? ri(2, 9) : 1, c = n >= 6613 ? ri(2, 5) : 1;
    const v = b === 2 ? ri(3, 60) : b === 10 ? pick([ri(2, 99), ri(11, 900)]) : ri(2, 60), D = a * v;
    if(Math.abs(lb(b, v) - Math.round(lb(b, v))) < 1e-6 || D > 1500) throw RETRY;
    const E = lin(c, 0), pwr = bT(b) + sp(E), ex = (a > 1 ? a + " · " : "") + pwr + " = " + D;
    const o = b === "e" ? 10 : "e", lg = (B, u) => LG(B) + " " + u;
    const mk = (t, val) => { if(!(Math.abs(val) < 1e5) || Math.abs(val - +val.toFixed(3)) < 1e-9) return null; return cd("x = " + t + " ≈ " + dec3(val), val.toFixed(2)); };
    const ov = (t, d) => d > 1 ? "(" + t + ")/" + d : t, val = lb(b, v) / c, R = mk(ov(lg(b, v), c), val);
    if(!R) throw RETRY;
    const cands = [mk(ov(lg(o, v), c), lb(o, v) / c)];
    if(c > 1) cands.push(mk(lg(b, v), lb(b, v)), mk(c + " " + lg(b, v), c * lb(b, v)), v % c === 0 && v / c > 1 ? mk(lg(b, v / c), lb(b, v / c)) : null);
    if(a > 1) cands.push(mk(ov(lg(b, D), c), lb(b, D) / c), mk(ov(lg(b, D - a), c), lb(b, D - a) / c), mk("(" + lg(b, D) + ")/" + a * c, lb(b, D) / a / c));
    if(n === 6611) cands.push(b === "e" ? mk(lg(2, v), lb(2, v)) : mk(LG(v) + " " + b, Math.log(b) / Math.log(v)), mk(v + "/" + bT(b), v / bV(b)), mk("√" + v, Math.sqrt(v)));
    const walk = [[ex, a > 1 ? "Get the power alone first" : "The power is already alone"]];
    if(a > 1) walk.push([pwr + " = " + v, "Divide both sides by " + a, both(a + " · " + pwr, "" + D, "÷ " + a, pwr, "" + v)]);
    walk.push([E + " = " + lg(b, v), "Write it as a log: the exponent goes alone", loop(b, E, v, "log")]);
    if(c > 1) walk.push(["x = " + ov(lg(b, v), c), "Divide both sides by " + c, both(E, lg(b, v), "÷ " + c, "x", ov(lg(b, v), c))]);
    walk.push([R.s, "Type it in the calculator, round to 3 places", calc([[ov(lg(b, v), c), dots(val)]])]);
    return { q: "Solve for x. Give the log and its decimal.", ex: ex, c: R.s, w: choose(R, cands), why: (a > 1 ? "Get the power alone: " + pwr + " = " + v + ". Then " : "The power is alone, so ") + E + " = " + lg(b, v) + ".", walk: walk, _p: { a: a, b: b, c: c, d: D } };
  });

  // ================= tables =================
  const tbl = (xs, ys) => "<table class=\"ch6t\"><tr><th>x</th>" + xs.map(x => "<td>" + N(x) + "</td>").join("") + "</tr><tr><th>y</th>" + ys.map(y => "<td>" + (typeof y === "number" ? N(y) : y) + "</td>").join("") + "</tr></table>";
  const plus = d => d < 0 ? M + " " + (-d) : "+ " + d;
  const diffs = a => a.slice(1).map((v, i) => v - a[i]);
  const ratio = (u, v) => frac(v, u);
  const tv = (kind, xs, ys, say) => { const d = diffs(ys), v = { t: "table", xs: xs.map(N), ys: ys.map(N), kind: kind, marks: kind === "ratio" ? ys.slice(1).map((y, i) => "× " + ratio(ys[i], y)) : d.map(plus) }; if(kind === "diff2") v.marks2 = diffs(d).map(plus); v.say = say; return v; };
  const T_ADD = "same + each time", T_MUL = "same × each time", T_SEC = "same second difference";
  const linO = d => cd("Linear: " + plus(d) + " each time"), expO = s => cd("Exponential: × " + s + " each time"), quO = s => cd("Quadratic: second difference " + N(s));
  // y-values: 4 in a row for the chosen kind
  function series(kind, len){
    let ys;
    if(kind === "lin"){ const d = nzr(-9, 9), s = ri(1, 40); ys = [0, 1, 2, 3].map(i => s + d * i); }
    else if(kind === "exp"){ const r = pick([2, 2, 3, 4, 5]), s = ri(1, r > 3 ? 4 : 9); ys = [0, 1, 2, 3].map(i => s * Math.pow(r, i)); }
    else if(kind === "dec"){ const r = pick([2, 2, 3, 4]), s = ri(1, r > 2 ? 4 : 12); ys = [3, 2, 1, 0].map(i => s * Math.pow(r, i)); }
    else { const s = pick([1, 1, 2, 3]) * 2, d = ri(-3, 7), y = ri(1, 12); ys = [y, y + d, y + 2 * d + s, y + 3 * d + 3 * s]; }
    if(ys.some(v => v < 1 || v > MAX_Y)) throw RETRY;
    if(kind === "quad" && (diffs(ys).some(v => !v) || ys[1] * 4 % ys[0] || ys[2] * 4 % ys[1] || ys[1] * ys[1] === ys[0] * ys[2])) throw RETRY;
    return ys.slice(0, len || 4);
  }
  const ylist = ys => "y: " + ys.map(v => typeof v === "number" ? N(v) : v).join(", ");
  const xmtype = gen([6701, 6702, 6703, 6704, 6705], function(n){
    const x0 = pick([0, 0, 1, 2]), xs = [0, 1, 2, 3].map(i => x0 + i);
    if(n === 6705){
      const kind = pick(["lin", "exp", "dec", "quad"]), Y = safe(kind), k = Y.slice(0, 3), c = Y[3], d = diffs(Y), u = xs.slice(0, 3), r = ratio(k[1], k[2]);
      const name = kind === "lin" ? "linear" : kind === "quad" ? "quadratic" : "exponential", first = ylist(k.concat("?"));
      const cands = [k[2] + d[1], k[2] + d[0], k[2] + d[1] + (d[1] - d[0]), k[2] * k[2] / k[1], k[2] + 2 * d[1], k[2] + k[0]].map(v => Number.isInteger(v) ? cd(N(v)) : null), W = choose(cd(N(c)), cands, () => cd(N(c + pick([-2, -1, 1, 2]))));
      const walk = [[first, name === "linear" ? "Linear means same + each time" : name === "quadratic" ? "Quadratic means same second difference" : "Exponential means same × each time"]];
      if(name === "linear") walk.push([plus(d[0]) + ", " + plus(d[1]), "Find the + between neighbors", tv("diff", u, k, T_ADD)], [N(c), (d[0] > 0 ? "Add " + d[0] + " to" : "Subtract " + -d[0] + " from") + " the last y", calc([[N(k[2]) + " " + plus(d[0]), N(c)]])]);
      else if(name === "exponential") walk.push(["× " + r + ", × " + r, "Find the × between neighbors", tv("ratio", u, k, T_MUL)], [N(c), "Multiply the last y by " + r, calc([[k[2] + " · " + r, N(c)]])]);
      else walk.push([plus(d[0]) + ", " + plus(d[1]), "Find the + between neighbors", tv("diff2", u, k, "second difference " + N(d[1] - d[0]))],
        ["next jump: " + plus(d[2]), "The jumps change by " + N(d[1] - d[0]) + " each time", calc([[N(d[1]) + SG(d[1] - d[0]), N(d[2])]])],
        [N(c), (d[2] > 0 ? "Add " + d[2] + " to" : "Subtract " + -d[2] + " from") + " the last y", calc([[N(k[2]) + " " + plus(d[2]), N(c)]])]);
      return { q: "This table is " + name + ". What is the missing y?", ex: tbl(xs, k.concat("?")), c: N(c), w: W, why: name === "linear" ? "Same + each time: " + N(k[2]) + " " + plus(d[2]) + " = " + N(c) + "." : name === "exponential" ? "Same × each time: " + k[2] + " × " + r + " = " + c + "." : "Same second difference, so the next jump is " + plus(d[2]) + ": " + N(c) + ".", walk: walk, _p: { kind: kind, ys: Y } };
    }
    const kind = { 6701: "lin", 6702: "exp", 6703: "quad", 6704: "dec" }[n], ys = series(kind), d = diffs(ys), d2 = d[1] - d[0], r = ratio(ys[0], ys[1]), r2 = ratio(ys[1], ys[2]);
    const same = kind === "lin", walk = [[ylist(ys), "x goes up by 1, so compare neighbor y's"]];
    walk.push([d.map(plus).join(", ") + (same ? ": the same" : ": not the same"), "Look for the same + each time", tv("diff", xs, ys, same ? T_ADD : "not the same +")]);
    let c, cands, why;
    if(same){
      c = linO(d[0]); why = "Same + each time = linear.";
      cands = [linO(ys[0]), linO(-d[0]), expO(r), expO(Math.abs(d[0])), quO(d[0])];
      walk.push([c.s, "Same + each time = linear", tv("diff", xs, ys, T_ADD)]);
    } else if(kind === "quad"){
      c = quO(d2); why = "The y's do not add or multiply by the same, but the second difference is always " + N(d2) + ". That is quadratic.";
      cands = [linO(d[0]), linO(d2), expO(r), quO(d[0]), expO(r2)];
      walk.push(["× " + r + ", × " + r2 + ", × " + ratio(ys[2], ys[3]) + ": not the same", "Look for the same × each time", tv("ratio", xs, ys, "not the same ×")],
        [diffs(d).map(plus).join(", ") + ": the same", "Subtract again: look for the same second difference", tv("diff2", xs, ys, T_SEC)],
        [c.s, "Same second difference = quadratic", tv("diff2", xs, ys, T_SEC)]);
    } else {
      c = expO(r); why = "Same × each time = exponential.";
      cands = [linO(d[0]), quO(d2), expO(ratio(ys[1], ys[0])), expO(Math.abs(d[0])), linO(d[1])];
      walk.push([d.map(() => "× " + r).join(", ") + ": the same", "Look for the same × each time", tv("ratio", xs, ys, T_MUL)], [c.s, "Same × each time = exponential", tv("ratio", xs, ys, T_MUL)]);
    }
    return { q: "What kind of pattern is this table?", ex: tbl(xs, ys), c: c.s, w: choose(c, cands.filter(o => !/× 1 |[+] 0|[−] 0/.test(o.s))), why: why, walk: walk, words: 1, _p: { kind: kind, ys: ys } };
  });

  // ================= y = ab^x =================
  const mF = (a, b) => "y = " + a + " · " + bT(b) + sp("x");
  const xmwrite = gen([6711, 6712, 6713, 6714, 6715], function(n){
    const down = (n === 6711 || n === 6712 || n === 6714) && Math.random() < 0.35, r = pick(n === 6715 ? [2, 3, 4, 5] : [2, 2, 3, 3, 4, 5]), b = down ? (r > 3 ? 0.5 : r === 3 ? 1 / 3 : 0.5) : r, bi = Math.round(1 / b);
    const a = down ? ri(1, 9) * Math.pow(bi, 3) : ri(2, n >= 6713 && r < 4 ? 12 : 9), y = x => Math.round(a * Math.pow(b, x));
    const xs = { 6711: [0, 1, 2, 3], 6712: [0, 1], 6713: [1, 2, 3], 6714: [0, 2], 6715: [1, 3] }[n], ys = xs.map(y), table = xs.length > 2;
    if(a === b || ys.some(v => v > MAX_Y)) throw RETRY;
    const c = cd(mF(a, b), "ok"), bs = rt(b), put = [c.s, "Put a and b into the function", { t: "plug", parts: [{ s: "y = " }, { s: "a", to: "" + a }, { s: " · " }, { s: "b", to: bT(b) }, { s: sp("x") }], key: [["a", "" + a], ["b", bs]] }];
    const ptsS = xs.map((x, i) => "(" + x + ", " + ys[i] + ")"), g = p => ({ t: "graph", f: "exp", b: b, a: a, h: 0, k: 0, pts: p, asym: 1 });
    // a wrong function must miss at least one given point
    const wr = (s, f) => xs.every((x, i) => Math.abs(f(x) - ys[i]) < 1e-6) ? null : cd(s), ab = (A, B) => A > 0 && B > 0 && B !== 1 ? wr(mF(A, B), x => A * Math.pow(B, x)) : null;
    const d = ys[1] - ys[0], y1 = y(1);
    const cands = [b > 1 ? ab(b, a) : ab(a, bi), ab(y1, b), d > 1 && d !== b ? ab(a, d) : null, wr("y = " + a + " + " + bT(b) + sp("x"), x => a + Math.pow(b, x)), b > 1 ? wr("y = " + a * b + sp("x"), x => Math.pow(a * b, x)) : null,
      b > 1 ? wr("y = " + b + "x + " + a, x => b * x + a) : wr("y = " + a + " − (" + bs + ")x", x => a - b * x)];
    if(n === 6714) cands.push(b > 1 ? ab(a, b * b) : ab(a, b * b === 0.25 ? 0.25 : 0.5));
    if(n === 6715) cands.push(ab(a, b * b), ab(ys[0], b * b), ab(ys[0], b));
    const w = choose(c, cands);
    const readA = v => ["a = " + a, "a is y at x = 0", v];
    let walk, why = "a is y at x = 0, so a = " + a + ". b is the times number, so b = " + bs + ".";
    if(n === 6711) walk = [[ylist(ys), "Find a and b from the table"], readA({ t: "grow", m: "× " + bs, vals: ys.map(String), xs: xs.map(String) }), ["b = " + bs, "b is the times number", tv("ratio", xs, ys, T_MUL)], put];
    else if(n === 6712) walk = [[ptsS.join(", "), "Find a and b from the points"], readA(g([[0, a]])), ["b = " + ys[1] + " ÷ " + ys[0] + " = " + bs, "b is the times number", calc([[ys[1] + " ÷ " + ys[0], bs]])], put];
    else if(n === 6713) walk = [[ylist(ys), "The table starts at x = 1, not 0"], ["b = " + bs, "b is the times number", tv("ratio", xs, ys, T_MUL)], ["a = " + y1 + " ÷ " + b + " = " + a, "Go back one step to x = 0: divide", calc([[y1 + " ÷ " + b, "" + a]])], put];
    else if(n === 6714){
      const sq = frac(ys[1], a);
      walk = [[ptsS.join(", "), "Find a and b from the points"], readA(g([[0, a]])),
        [ys[1] + " = " + a + " · b²", "Put in the other point", { t: "plug", parts: [{ s: "y", to: "" + ys[1] }, { s: " = " }, { s: "a", to: "" + a }, { s: " · b²" }], key: [["y", "" + ys[1]], ["a", "" + a]] }],
        ["b² = " + sq, "Divide both sides by " + a, both(a + " · b²", "" + ys[1], "÷ " + a, "b²", sq)], ["b = " + bs, "Square root both sides; b is positive", both("b²", sq, "√", "b", bs)], put];
      why = "a is y at x = 0, so a = " + a + ". Two steps multiply by b² = " + sq + ", so b = " + bs + ".";
    } else {
      const sq = b * b;
      walk = [[ptsS.join(", "), "x goes up 2, so y is multiplied twice"], ["b² = " + ys[1] + " ÷ " + ys[0] + " = " + sq, "Divide the y's to get b²", calc([[ys[1] + " ÷ " + ys[0], "" + sq]])],
        ["b = " + b, "Square root both sides; b is positive", both("b²", "" + sq, "√", "b", "" + b)], ["a = " + ys[0] + " ÷ " + b + " = " + a, "Go back one step to x = 0: divide", calc([[ys[0] + " ÷ " + b, "" + a]])], put];
      why = "Two steps multiply by b² = " + sq + ", so b = " + b + ". One step back to x = 0 gives a = " + a + ".";
    }
    return { q: "Write the exponential function for " + (table ? "this table." : "these points."), ex: table ? tbl(xs, ys) : ptsS.join(" and "), c: c.s, w: w, why: why, walk: walk, _p: { a: a, b: b, xs: xs, ys: ys } };
  });

  // ================= log properties (Honors) =================
  const LP = [[2, 2], [2, 3], [2, 4], [2, 5], [3, 2], [3, 3], [3, 4], [4, 2], [5, 2], [5, 3], [10, 2], [10, 3], [2, 6], [4, 3], [6, 2], [7, 2], [8, 2], [9, 2]];
  const T_PL = "Times becomes plus", D_MI = "Divide becomes minus", E_FR = "The exponent comes to the front";
  const logs = (one, p, op, j) => ({ t: "logs", one: one, parts: p, op: op, join: j });
  const whatP = (b, v) => "Work out " + LG(b) + " " + v + ": " + b + " to what power?";
  const xlprop = gen([6501, 6502, 6503, 6504, 6505], function(n){
    const V = f => [2.3, 5.1, 7.7].map(x => kv(f(x))).join(), o = (s, f) => cd(s, V(f));
    if(n === 6501 || n === 6502){
      const t = pick(LP), b = t[0], r = t[1], P = Math.pow(b, r), L = LG(b), lx = L + " x", l = x => lb(b, x), times = n === 6501;
      const ex = L + (times ? " (" + P + "x)" : " (x/" + P + ")"), c = times ? o(r + " + " + lx, x => r + l(x)) : o(lx + " − " + r, x => l(x) - r);
      const cands = times ? [o(r + " " + lx, x => r * l(x)), o(P + " + " + lx, x => P + l(x)), o(r + " − " + lx, x => r - l(x)), o(P / b + " + " + lx, x => P / b + l(x)), o(r + " + x", x => r + x)]
        : [o(lx + " + " + r, x => l(x) + r), o("(" + lx + ")/" + r, x => l(x) / r), o(r + " − " + lx, x => r - l(x)), o(lx + " − " + P, x => l(x) - P), o(lx + " − " + P / b, x => l(x) - P / b)];
      const ps = times ? [L + " " + P, lx] : [lx, L + " " + P], op = times ? "+" : M;
      return { q: "Expand the log and work out the number part.", ex: ex, c: c.s, w: choose(c, cands), why: (times ? T_PL : D_MI) + ": " + ps.join(" " + op + " ") + ". And " + L + " " + P + " = " + r + ".",
        walk: [[ex, times ? "Look inside: " + P + " times x" : "Look inside: x divided by " + P], [ps.join(" " + op + " "), times ? T_PL : D_MI, logs(ex, ps, op, 0)], [c.s, whatP(b, P), loop(b, r, P, "log")]], _p: { b: b, P: P } };
    }
    if(n === 6503 || n === 6504){
      const b = pick([2, 3, 5, 10, "e"]), k = pick([2, 3, 5, 6, 7]), m = ri(2, 5), times = coin(), L = LG(b), l = x => lb(b, x);
      if(k === b) throw RETRY;
      const pow = "x" + pw(m), lp = L + " " + pow, lk = L + " " + k, lx = L + " x", mlx = m + " " + lx, one = L + (times ? " (" + k + pow + ")" : " (" + pow + "/" + k + ")"), op = times ? "+" : M, S = times ? 1 : -1;
      const J = (A, B) => times ? B + " + " + A : A + " − " + B, big = o(J(mlx, lk), x => m * l(x) + S * l(k)), small = o(one, x => m * l(x) + S * l(k));
      if(n === 6503){
        const cands = [o(m + " " + L + (times ? " (" + k + "x)" : " (x/" + k + ")"), x => m * (l(x) + S * l(k))), o(J(mlx, m + " " + lk), x => m * l(x) + S * m * l(k)), o(times ? mlx + " − " + lk : lk + " + " + mlx, x => m * l(x) - S * l(k)), o(J(lx, m + " " + lk), x => l(x) + S * m * l(k)), o(J(lx, lk), x => l(x) + S * l(k))];
        const ps = times ? [lk, lp] : [lp, lk];
        return { q: "Expand the log.", ex: one, c: big.s, w: choose(big, cands), why: (times ? T_PL : D_MI) + ". Then the exponent " + m + " comes to the front of " + lx + ".",
          walk: [[one, times ? "Look inside: " + k + " times " + pow : "Look inside: " + pow + " divided by " + k], [ps.join(" " + op + " "), times ? T_PL : D_MI, logs(one, ps, op, 0)], [big.s, E_FR, { t: "drop", from: lp, p: "" + m, out: mlx, up: 0 }]], _p: { b: b, k: k, m: m, S: S } };
      }
      const ex = mlx + " " + op + " " + lk, kn = Math.pow(k, m);
      const cands = [o(L + " (" + (times ? pow + " + " + k : pow + " − " + k) + ")", x => l(Math.max(Math.pow(x, m) + S * k, 1e-9))), o(times ? L + " (" + m * k + "x)" : L + " (" + m + "x/" + k + ")", x => l(m * x * (times ? k : 1 / k))),
        o(times ? L + " (" + pow + "/" + k + ")" : L + " (" + k + pow + ")", x => m * l(x) - S * l(k)), times ? null : o(L + " (" + k + "/" + pow + ")", x => l(k) - m * l(x)), kn < 400 ? o(L + (times ? " (" + kn + pow + ")" : " (" + pow + "/" + kn + ")"), x => m * l(x) + S * m * l(k))  : null];
      const ps = [lp, lk];
      return { q: "Write it as one log.", ex: ex, c: small.s, w: choose(small, cands), why: "The number in front goes back up as an exponent. " + (times ? "Plus becomes times." : "Minus becomes divide."),
        walk: [[ex, "Look for a number in front first"], [lp + " " + op + " " + lk, "The number in front goes back up", { t: "drop", from: mlx, p: "" + m, out: lp, up: 1 }], [small.s, times ? "Plus becomes times" : "Minus becomes divide", logs(one, ps, op, 1)]], _p: { b: b, k: k, m: m, S: S } };
    }
    let b, u, v, r; const times = coin();
    if(times){ const t = pick([[6, 4, 9, 2], [6, 2, 18, 2], [6, 3, 12, 2], [6, 2, 3, 1], [6, 8, 27, 3], [10, 4, 25, 2], [10, 5, 20, 2], [10, 2, 50, 2], [10, 2, 5, 1], [10, 8, 125, 3], [10, 40, 25, 3], [10, 5, 200, 3]]); b = t[0]; r = t[3]; const s = coin(); u = t[s ? 1 : 2]; v = t[s ? 2 : 1]; }
    else { const t = pick(LP.filter(z => z[1] < 5)); b = t[0]; r = t[1]; v = pick([2, 3, 5, 6, 7]); u = v * Math.pow(b, r); if(u > 700 || Math.abs(lb(b, v) - Math.round(lb(b, v))) < 1e-9 || b === 4 && v === 2) throw RETRY; }
    const L = LG(b), res = Math.pow(b, r), op = times ? "+" : M, ex = L + " " + u + " " + op + " " + L + " " + v, ins = u + (times ? " · " : " ÷ ") + v, c = cd("" + r);
    return { q: "Find the value.", ex: ex, c: c.s, w: choose(c, [cd("" + res), cd(N(times ? u + v : u - v)), cd("" + res / b), cd("" + (r + 1)), cd("" + b)]), why: (times ? "Plus becomes times" : "Minus becomes divide") + ": " + L + " " + res + " = " + r + ".",
      walk: [[ex, "Same base, so make one log"], [L + " (" + ins + ")", times ? "Plus becomes times" : "Minus becomes divide", logs(L + " (" + ins + ")", [L + " " + u, L + " " + v], op, 1)], [L + " " + res, "Work out the inside", calc([[ins, "" + res]])], [c.s, whatP(b, res), loop(b, r, res, "log")]], _p: { b: b, u: u, v: v, S: times ? 1 : -1 } };
  });

  // ================= log equations (Honors) =================
  const NO = cd("No solution"), CHK = "Check: a log needs a positive inside", POWF = "Write it as a power: the base stays";
  const xlsolve = gen([6621, 6622, 6623, 6624], function(n){
    const q = "Solve for x. Check for extraneous answers.";
    if(n === 6621){
      const t = pick(LP), b = t[0], r = t[1], P = Math.pow(b, r), m = pick([1, 1, 2, 3]), k = nzr(-9, 9), top = P - k, L = LG(b), I = lin(m, k), ex = L + " (" + I + ") = " + r;
      if(top % m || P > 200 || !top) throw RETRY;
      const X = top / m, c = xEq(X), walk = [[ex, "One log: look at its base"], [I + " = " + b + pw(r) + " = " + P, POWF, loop(b, r, I, "exp")], [lin(m, 0) + " = " + N(top), addSub(k), both(I, "" + P, opOf(k), lin(m, 0), N(top))]];
      if(m > 1) walk.push(["x = " + N(X), "Divide both sides by " + m, both(m + "x", N(top), "÷ " + m, "x", N(X))]);
      walk.push([c.s, CHK, { t: "check", rows: [{ x: N(X), l: L + " (" + (m > 1 ? m + " · " + PN(X) : N(X)) + SG(k) + ") = " + L + " " + P, r: "" + r, ok: 1 }] }]);
      return { q: q, ex: ex, c: c.s, w: choose(c, [xEq(P + k, m), m > 1 ? xEq(top) : null, xEq(P), xEq(b * r - k, m), xEq(Math.pow(r, b) - k, m), xEq(r - k, m), X < 0 ? NO : null]), why: "The base stays: " + I + " = " + b + pw(r) + " = " + P + ". The inside is " + P + ", so it is allowed.", walk: walk, _p: { b: b, r: r, m: m, k: k } };
    }
    if(n === 6622){
      const t = pick(LP), b = t[0], r = t[1], P = Math.pow(b, r), v = pick([1, 2, 3]), m = v === 1 ? 1 : ri(2, 5), k = v === 2 ? 0 : nzr(-6, 9), D = m * r + k, L = LG(b), lx = L + " x", lm = (m > 1 ? m + " " : "") + lx, ex = lm + SG(k) + " = " + N(D);
      const c = xEq(P), walk = [[ex, "Get the log alone first"]];
      if(k) walk.push([lm + " = " + m * r, addSub(k), both(lm + SG(k), N(D), opOf(k), lm, "" + m * r)]);
      if(m > 1) walk.push([lx + " = " + r, "Divide both sides by " + m, both(lm, "" + m * r, "÷ " + m, lx, "" + r)]);
      walk.push(["x = " + b + pw(r) + " = " + P, POWF, loop(b, r, "x", "exp")], [c.s, CHK, { t: "check", rows: [{ x: "" + P, l: (m > 1 ? m + " " : "") + L + " " + P + SG(k) + (m > 1 || k ? " = " + (m > 1 ? m + " · " : "") + r + SG(k) : ""), r: N(D), ok: 1 }] }]);
      const big = e => e > 0 && Math.pow(b, e) < 1e5 ? xEq(Math.pow(b, e)) : null;
      return { q: q, ex: ex, c: c.s, w: choose(c, [xEq(b * r), xEq(Math.pow(r, b) < 1e4 ? Math.pow(r, b) : r), big(D), m > 1 ? big(m * r) : null, k ? big(D + k) : null, xEq(r)]), why: "Get the log alone: " + lx + " = " + r + ". Then x = " + b + pw(r) + " = " + P + ".", walk: walk, _p: { b: b, m: m, k: k, d: D } };
    }
    if(n === 6623){
      const b = pick([2, 3, 4, 5, 10, "e"]), C = ri(1, 3), A = C + 1, n1 = nzr(-9, 9), n2 = nzr(-9, 9), X = n2 - n1, ins = A * X + n1, L = LG(b);
      if(!X || !ins || Math.abs(X) > 12) throw RETRY;
      const good = ins > 0; if(good === Math.random() < 0.3) throw RETRY;
      const l = lin(A, n1), r = lin(C, n2), ex = L + " (" + l + ") = " + L + " (" + r + ")", xe = xEq(X), c = good ? xe : NO, l2 = "x" + SG(n1);
      const side = (a, d) => (a > 1 ? a + " · " + PN(X) : N(X)) + SG(d);
      const walk = [[ex, "Same log on both sides"], [l + " = " + r, "Same log, so the insides are equal", both(L + " (" + l + ")", L + " (" + r + ")", "undo " + L, l, r)],
        [l2 + " = " + N(n2), "Subtract " + lin(C, 0) + " from both sides", both(l, r, M + " " + lin(C, 0), l2, N(n2))], [xe.s, addSub(n1), both(l2, N(n2), opOf(n1), "x", N(X))],
        [c.s, good ? CHK : "Check: " + N(X) + " makes the inside negative", { t: "check", rows: [good ? { x: N(X), l: L + " (" + side(A, n1) + ") = " + L + " " + ins, r: L + " " + ins, ok: 1 } : { x: N(X), l: L + " (" + side(A, n1) + ") = " + L + " (" + N(ins) + ")", r: "not real", ok: 0 }] }]];
      return { q: q, ex: ex, c: c.s, w: choose(c, [good ? NO : xe, xEq(-X), xEq(n1 + n2), xEq(X, A + C), xEq(n1 + n2, A + C)]), why: "The insides are equal, so x = " + N(X) + ". " + (good ? "The inside is " + ins + ", which is positive." : "But the inside is " + N(ins) + ", and a log needs a positive inside."), walk: walk, _p: { b: b, A: A, n1: n1, C: C, n2: n2 } };
    }
    const t = pick([[2, 2], [2, 3], [2, 4], [2, 5], [3, 2], [3, 3], [4, 2], [5, 2], [6, 1], [6, 2], [10, 1], [10, 2]]), b = t[0], r = t[1], P = Math.pow(b, r), ds = []; for(let i = 1; i <= P; i++) if(P % i === 0 && i * i !== P) ds.push(i);
    const X = pick(ds), Y = -P / X, k = -(X + Y), L = LG(b), lx = L + " x";
    if(Math.abs(k) > 24) throw RETRY;
    const I = inner(-k), prod = "x(" + I + ")", ex = lx + " + " + L + " (" + I + ") = " + r, quad = "x²" + (Math.abs(k) === 1 ? (k < 0 ? " − " : " + ") + "x" : SG(k) + "x"), c = xEq(X);
    const two = (u, v) => cd("x = " + N(u) + " or x = " + N(v), "two" + u + "," + v), fac = v => "(x" + SG(-v) + ")";
    return { q: q, ex: ex, c: c.s, w: choose(c, [two(X, Y), xEq(Y), NO, xEq(P - k, 2), two(-Y, -X), xEq(-Y)]), why: "Plus becomes times: " + prod + " = " + P + ". That gives " + N(X) + " and " + N(Y) + ", but " + N(Y) + " makes an inside negative.",
      walk: [[ex, "Two logs added: make one log"], [L + " (" + prod + ") = " + r, "Plus becomes times inside", logs(L + " (" + prod + ")", [lx, L + " (" + I + ")"], "+", 1)],
        [prod + " = " + b + pw(r) + " = " + P, POWF, loop(b, r, prod, "exp")], [quad + " − " + P + " = 0", "Multiply out, subtract " + P + " from both sides", both(quad, "" + P, M + " " + P, quad + " − " + P, "0")],
        [fac(X) + fac(Y) + " = 0: x = " + N(X) + " or " + N(Y), "Multiply to " + N(-P) + ", add to " + N(k) + ", flip signs", { t: "x", top: N(-P), bot: N(k), l: N(-X), r: N(-Y) }],
        [c.s, "Check: " + N(Y) + " makes an inside negative", { t: "check", rows: [{ x: N(X), l: L + " (" + X + " · " + (X + k) + ") = " + L + " " + P, r: "" + r, ok: 1 }, { x: N(Y), l: L + " (" + N(Y) + ")", r: "not real", ok: 0 }] }]], _p: { b: b, k: k, r: r } };
  });

  // ================= lightning helpers =================
  const maybe = (good, bad) => { const t = coin(); return [t ? good : bad, t]; };
  const lt = (s, t, why) => ({ s: s, t: t, why: why });

  const U = { skills: [
    { key: "xgkey", sec: "H4", tag: "Asymptote and range", hw: "6.4",
      rule: "Exponential graph: <b>the number at the end is the asymptote</b> (y =). A <b>minus in front</b> puts the graph below it. Log graph: <b>look inside the bracket</b>; the asymptote (x =) is where the inside is 0.",
      ex: "y = 2" + sp("x") + " − 3: asymptote y = −3, above it<br>y = log₂ (x − 3): asymptote x = 3", gen: xgkey,
      lessons: [
        { hw: "6.4 · Graphs", t: "Exponential: look at the end", rule: "The number at the end is the asymptote. No minus in front: the graph is above it. Minus in front: below it. Any x works.", prob: "y = 2" + sp("x") + " − 3",
          steps: [["y = 2" + sp("x") + " − 3", "Look at three things: shape, end, front"], [DOM, "An exponent takes any x"], ["asymptote y = −3", "The number at the end is −3"], ["−3 < y < ∞", "No minus in front: above the asymptote"]],
          chk: { q: "What is the range of y = −3" + sp("x") + " + 5?", o: ["−∞ < y < 5", "5 < y < ∞", "−∞ < y < −5", "−∞ < y < ∞"], a: 0, why: "The end is 5 and there is a minus in front, so y is below 5." } },
        { hw: "6.4 · Graphs", t: "Log: look inside", rule: "A log needs a positive inside. The asymptote is where the inside is 0. A log graph reaches every y.", prob: "y = log₂ (x − 3)",
          steps: [["y = log₂ (x − 3)", "Look inside the bracket first"], ["x − 3 = 0", "The asymptote is where the inside is 0"], ["x = 3", "Inside is opposite: add 3 to both sides"], ["3 < x < ∞", "A log needs a positive inside"], [ALLY, "A log graph reaches every y"]],
          chk: { q: "What is the asymptote of y = log₃ (x + 4)?", o: ["x = −4", "x = 4", "y = 4", "y = −4"], a: 0, why: "Look inside: x + 4 is 0 when x = −4." } }],
      lt: [
        () => { const k = nzr(-9, 9), r = maybe(k, -k); return lt("The asymptote of y = 2" + sp("x") + SG(k) + " is y = " + N(r[0]), r[1], "The number at the end is " + N(k) + "."); },
        () => { const h = nzr(-9, 9), r = maybe(h, -h); return lt("The asymptote of y = log₂ (" + inner(h) + ") is x = " + N(r[0]), r[1], "The inside is 0 when x = " + N(h) + "."); },
        () => { const a = pick([-1, 1]), k = ri(1, 9), r = maybe(a > 0, a < 0); return lt("The graph of y = " + expF(3, a, 0, k) + " is " + (r[0] ? "above" : "below") + " y = " + k, r[1], a > 0 ? "No minus in front: above the asymptote." : "Minus in front: below the asymptote."); },
        () => { const h = ri(1, 9), x = h + nzr(-4, 4); return lt("x = " + N(x) + " is in the domain of y = log₃ (x − " + h + ")", x > h, "The inside is " + N(x - h) + "; a log needs a positive inside."); },
        () => { const k = ri(1, 9), b = pick([2, 3, 5]), r = maybe(k + 1, k); return lt("y = " + b + sp("x") + " + " + k + " crosses the y-axis at " + r[0], r[1], "At x = 0 the power is 1, so y = 1 + " + k + "."); },
        tf("", "An exponential graph has domain −∞ < x < ∞", "A log graph has domain −∞ < x < ∞", "An exponent takes any x. A log needs a positive inside."),
        tf("The asymptote of a log graph is a line ", "x = number", "y = number", "Logs stop at a wall on the side: x = a number.")],
      steps: [[/^The number at the end is/, "Read the number at the end"], [/^No number at the end/, "Read the number at the end"], [/^The graph flattens/, "Write it as y ="], [/^An exponent takes/, "Which x are allowed?"], [/minus in front: (above|below)/i, "Is there a minus in front?"], [/^Domain and range/, 1],
        [/^The asymptote is where/, "Set the inside equal to 0"], [/^A log needs/, "Make the inside positive"], [/^Inside is opposite/, "Do the opposite of inside"], [/^A log graph reaches/, "Which y are reached?"],
        [/^Put 0 in/, "Put 0 in for x"], [/^Any number to the power 0/, "Turn the power into 1"], [/^Work out the number/, "Work out the number"], [/^Write the point/, 1]],
      wrong: { 6401: ["Read the number inside", "Put 0 in for x"], 6402: ["Read the number inside", "Put 0 in for x"], 6403: ["Read the number at the end", "Put 0 in for x"], 6404: ["Read the number at the end", "Is there a minus in front?"], 6405: ["Write it as y =", "Set the inside equal to 0"] } },

    { key: "xgmove", sec: "H4", tag: "Describe the moves", hw: "6.4",
      rule: "Three looks. <b>Inside is opposite</b>: x − 3 goes right. <b>The end is as it looks</b>: + 1 goes up. <b>The front</b>: a minus flips it, a number above 1 stretches it.",
      ex: "y = 2" + sp("x − 3") + " + 1<br>right 3, up 1", gen: xgmove,
      lessons: [
        { hw: "6.4 · Graphs", t: "Inside is opposite", rule: "Inside (with the x) does the opposite of its sign. The number at the end does what it looks like.", prob: "y = 2" + sp("x − 3") + " + 1",
          steps: [["y = 2" + sp("x − 3") + " + 1", "Compare it with the parent graph"], ["x − 3: right 3", "Inside is opposite: − 3 goes right"], ["+ 1: up 1", "The end is as it looks: + 1 goes up"], ["Right 3, up 1", "Put the moves together"]],
          chk: { q: "Describe y = log₂ (x + 4) − 2.", o: ["Left 4, down 2", "Right 4, down 2", "Left 4, up 2", "Left 2, down 4"], a: 0, why: "Inside is opposite: + 4 goes left. The end is as it looks: − 2 goes down." } },
        { hw: "6.4 · Graphs", t: "The front flips or stretches", rule: "A minus in front flips the graph over the x-axis. A number bigger than 1 in front stretches it.", prob: "y = −3 · 2" + sp("x") + " + 1",
          steps: [["y = −3 · 2" + sp("x") + " + 1", "Compare it with the parent graph"], ["−3 in front: flip over x-axis, stretch × 3", "Minus in front flips it; the size stretches it"], ["+ 1: up 1", "The end is as it looks: + 1 goes up"], ["Flip over x-axis, stretch × 3, up 1", "Put the moves together"]],
          chk: { q: "Describe y = −log₃ (x − 5).", o: ["Flip over x-axis, right 5", "Flip over x-axis, left 5", "Right 5", "Flip over x-axis, down 5"], a: 0, why: "A minus in front flips it. Inside is opposite: − 5 goes right." } }],
      lt: [
        () => { const h = nzr(-9, 9), r = maybe(h, -h); return lt("y = 2" + sp(inner(h)) + " moves " + moves(1, r[0], 0).toLowerCase(), r[1], "Inside is opposite: " + SG(-h).trim() + " goes " + (h > 0 ? "right" : "left") + "."); },
        () => { const h = nzr(-9, 9), r = maybe(h, -h); return lt("y = log₃ (" + inner(h) + ") moves " + moves(1, r[0], 0).toLowerCase(), r[1], "Inside is opposite: " + SG(-h).trim() + " goes " + (h > 0 ? "right" : "left") + "."); },
        () => { const k = nzr(-9, 9), r = maybe(k, -k); return lt("y = 3" + sp("x") + SG(k) + " moves " + moves(1, 0, r[0]).toLowerCase(), r[1], "The end is as it looks: " + SG(k).trim() + " goes " + (k > 0 ? "up" : "down") + "."); },
        () => { const a = pick([-1, 1]), k = ri(1, 8); return lt("y = " + expF(2, a, 0, k) + " is flipped over the x-axis", a < 0, a < 0 ? "There is a minus in front." : "There is no minus in front."); },
        () => { const a = ri(2, 6), r = maybe("stretched by ", "moved up "); return lt("y = " + a + " · 3" + sp("x") + " is 3" + sp("x") + " " + r[0] + a, r[1], "A number in front stretches it."); },
        () => { const k = ri(1, 9), r = maybe("up", "left"); return lt("y = ln x + " + k + " moves " + r[0] + " " + k, r[1], "The + " + k + " is at the end, not inside, so it goes up."); }],
      steps: [[/in front (flips|stretches)|^Minus in front flips/, "Read the number in front"], [/^Inside is opposite/, "Read the number inside"], [/^The end is as/, "Read the number at the end"], [/^Put the moves/, "Put it together"],
        [/^Flip: put/, "Put a minus in front"], [/^Stretch: put/, "Multiply in front"], [/goes inside as the opposite/, "Put the opposite inside"], [/goes at the end as/, "Put it at the end"]],
      wrong: { 6411: ["Swap x and y", "Put 0 in for x"], 6412: ["Swap x and y", "Put 0 in for x"], 6413: ["Swap x and y", "Put 0 in for x"], 6414: ["Put the same sign inside", "Swap x and y"] } },

    { key: "xsame", sec: "H5", tag: "Same base", hw: "6.6",
      rule: "Write both sides with the <b>same small base</b>. Same base, so the <b>exponents are equal</b>. Then solve for x.",
      ex: "2" + sp("3x") + " = 64<br>2" + sp("3x") + " = 2" + sp("6") + "<br>3x = 6, so x = 2", gen: xsame,
      lessons: [
        { hw: "6.6 · Solve", t: "Same base, equal exponents", rule: "Write both sides with one small base (2, 3, 5 or 10). Then the exponents must be equal.", prob: "2" + sp("3x") + " = 64",
          steps: [["2" + sp("3x") + " = 64", "Look for one small base: 2"], ["2" + sp("3x") + " = 2" + sp("6"), "Write 64 with base 2"], ["3x = 6", SAME], ["x = 2", "Divide both sides by 3"]],
          chk: { q: "Solve 3" + sp("x − 1") + " = 27.", o: ["x = 4", "x = 3", "x = 2", "x = 10"], a: 0, why: "27 is 3³, so x − 1 = 3 and x = 4." } },
        { hw: "6.6 · Solve", t: "Change both sides, or a fraction", rule: "If the bases differ, write both with the small one and multiply the exponents. 1 over a power means a negative exponent.", prob: "4" + sp("x") + " = 2" + sp("x + 5"),
          steps: [["4" + sp("x") + " = 2" + sp("x + 5"), "Look for one small base: 2"], ["(2²)" + sp("x") + " = 2" + sp("x + 5"), "Write 4 with base 2"], ["2" + sp("2x") + " = 2" + sp("x + 5"), "Power of a power: multiply the exponents"], ["2x = x + 5", SAME], ["x = 5", "Subtract x from both sides"]],
          chk: { q: "Solve 5" + sp("x") + " = 1/25.", o: ["x = −2", "x = 2", "x = 1/2", "x = −5"], a: 0, why: "25 is 5², and 1/5² is 5" + sp("−2") + ", so x = −2." } }],
      lt: [
        () => { const t = pick(SB), E = ri(2, t[1]), e = maybe(E, E + pick([-1, 1])); return lt(Math.pow(t[0], E) + " = " + t[0] + pw(e[0]), e[1], mulStr(t[0], E) + " = " + Math.pow(t[0], E) + "."); },
        () => { const m = ri(2, 5), x = ri(1, 4), b = pick([2, 3, 7]), r = maybe(x, m * x); return lt("If " + b + sp(m + "x") + " = " + b + pw(m * x) + ", then x = " + r[0], r[1], "The exponents are equal: " + m + "x = " + m * x + "."); },
        () => { const k = ri(1, 6), E = ri(2, 6), r = maybe(E + k, E - k); return lt("If 2" + sp("x − " + k) + " = 2" + pw(E) + ", then x = " + N(r[0]), r[1], "x − " + k + " = " + E + ", so x = " + (E + k) + "."); },
        () => { const b = pick([2, 3, 5]), E = ri(2, 3), r = maybe(-E, E); return lt("1/" + Math.pow(b, E) + " = " + b + pw(r[0]), r[1], "A 1/ means a negative exponent."); },
        () => { const t = pick([[4, 2, 2], [9, 3, 2], [8, 2, 3], [27, 3, 3], [25, 5, 2]]), r = maybe(t[2], t[2] + 1); return lt(t[0] + sp("x") + " = " + t[1] + sp(r[0] + "x"), r[1], t[0] + " is " + t[1] + pw(t[2]) + ", so multiply x by " + t[2] + "."); },
        () => { const t = pick([[8, 32, 2, true], [9, 27, 3, true], [4, 32, 2, true], [8, 27, 0, false], [4, 9, 0, false], [25, 9, 0, false]]); return lt(t[0] + " and " + t[1] + " can be written with the same whole-number base", t[3], t[3] ? "Both are powers of " + t[2] + "." : "They share no small base."); }],
      steps: [[/^Write .* with base/, "Write with one small base"], [/^Power of a power/, 1, [6603]], [/^Same base, so/, "Set the exponents equal"], [/^Move it up/, "Make the exponent negative"], [/is \d+ with a negative exponent$/, "Make the exponent negative"], ...BOTH],
      wrong: { 6601: ["Add the exponents", "Square both sides"], 6602: ["Add the exponents", "Square both sides"], 6603: ["Add the exponents", "Square both sides"], 6604: ["Add the exponents", "Square both sides"] } },

    { key: "xuselog", sec: "H5", tag: "Solve with a log", hw: "6.6",
      rule: "Not the same base? <b>Get the power alone</b>, then <b>the exponent = the log</b> of the other side, with the same base. Then type it in the calculator.",
      ex: "5 · 2" + sp("3x") + " = 60<br>2" + sp("3x") + " = 12<br>3x = log₂ 12, so x = (log₂ 12)/3 ≈ 1.195", gen: xuselog,
      lessons: [
        { hw: "6.6 · Solve", t: "Get the power alone, then log", rule: "First get the power alone. Then the exponent equals the log of the other side. The base stays the base.", prob: "5 · 2" + sp("x") + " = 60",
          steps: [["5 · 2" + sp("x") + " = 60", "Get the power alone first"], ["2" + sp("x") + " = 12", "Divide both sides by 5"], ["x = log₂ 12", "Write it as a log: the exponent goes alone"], ["x = log₂ 12 ≈ 3.585", "Type it in the calculator, round to 3 places"]],
          chk: { q: "Solve 3 · 10" + sp("x") + " = 21.", o: ["x = log 7", "x = log 21", "x = (log 21)/3", "x = log 18"], a: 0, why: "Divide by 3 first: 10" + sp("x") + " = 7, so x = log 7." } },
        { hw: "6.6 · Solve", t: "A number with the x", rule: "Write the log first, then divide by the number in front of x. Base e uses ln. Base 10 uses log.", prob: "e" + sp("2x") + " = 7",
          steps: [["e" + sp("2x") + " = 7", "The power is already alone"], ["2x = ln 7", "Write it as a log: the exponent goes alone"], ["x = (ln 7)/2", "Divide both sides by 2"], ["x = (ln 7)/2 ≈ 0.973", "Type it in the calculator, round to 3 places"]],
          chk: { q: "Solve 2" + sp("3x") + " = 5.", o: ["x = (log₂ 5)/3", "x = 3 log₂ 5", "x = log₂ 5", "x = (log 5)/3"], a: 0, why: "3x = log₂ 5, then divide both sides by 3." } }],
      lt: [
        () => { const v = pick([3, 5, 6, 7, 11]), r = maybe(LG(2) + " " + v, LG(v) + " 2"); return lt("If 2" + sp("x") + " = " + v + ", then x = " + r[0], r[1], "The base stays the base: x = log₂ " + v + "."); },
        () => { const v = ri(2, 20), r = maybe("ln ", "log "); return lt("If e" + sp("x") + " = " + v + ", then x = " + r[0] + v, r[1], "Base e uses ln."); },
        () => { const v = ri(2, 9), r = maybe("log ", "ln "); return lt("If 10" + sp("x") + " = " + v + ", then x = " + r[0] + v, r[1], "Base 10 uses plain log."); },
        () => { const a = ri(2, 6), v = pick([3, 5, 7, 9]), r = maybe("divide both sides by " + a, "take the log of " + a * v); return lt("In " + a + " · 2" + sp("x") + " = " + a * v + ", the easiest first step is: " + r[0], r[1], "Get the power alone first."); },
        () => { const c = ri(2, 6), v = ri(2, 9), r = maybe("divide by " + c, "multiply by " + c); return lt("From " + c + "x = ln " + v + ", the next step is: " + r[0], r[1], c + "x means " + c + " times x, so divide."); },
        () => { const e = ri(2, 6), v = Math.pow(2, e) + 1, r = maybe(e, e + 1); return lt("log₂ " + v + " is between " + r[0] + " and " + (r[0] + 1), r[1], "2" + pw(e) + " = " + (v - 1) + ", just under " + v + "."); }],
      steps: [[/^Write it as a log/, "Write it as a log"], [/^Type it in/, "Type it in the calculator"], ...BOTH],
      wrong: { 6611: ["Square root both sides", "Divide by the base"], 6612: ["Multiply base and front", "Square root both sides"], 6613: ["Square root both sides", "Divide by the base"], 6614: ["Multiply base and front", "Square root both sides"] } },

    { key: "xmtype", sec: "H6", tag: "What kind of table?", hw: "6.7",
      rule: "<b>Same + each time</b> = linear. <b>Same × each time</b> = exponential. <b>Same second difference</b> = quadratic. Check + first, then ×.",
      ex: "3, 6, 12, 24<br>+ 3, + 6, + 12: not the same<br>× 2, × 2, × 2: exponential", gen: xmtype,
      lessons: [
        { hw: "6.7 · Models", t: "Same + or same ×?", rule: "Compare neighbors. Same + each time is linear. Same × each time is exponential.", prob: "y: 3, 6, 12, 24",
          steps: [["y: 3, 6, 12, 24", "x goes up by 1, so compare neighbor y's"], ["+ 3, + 6, + 12: not the same", "Look for the same + each time"], ["× 2, × 2, × 2: the same", "Look for the same × each time"], ["Exponential: × 2 each time", "Same × each time = exponential"]],
          chk: { q: "What kind of pattern is y: 5, 9, 13, 17?", o: ["Linear", "Exponential", "Quadratic", "None of these"], a: 0, why: "Same + each time: + 4." } },
        { hw: "6.7 · Models", t: "Second differences", rule: "If + and × both change, subtract again. If those second differences are the same, it is quadratic.", prob: "y: 2, 4, 8, 14",
          steps: [["y: 2, 4, 8, 14", "x goes up by 1, so compare neighbor y's"], ["+ 2, + 4, + 6: not the same", "Look for the same + each time"], ["× 2, × 2, × 7/4: not the same", "Look for the same × each time"], ["+ 2, + 2: the same", "Subtract again: look for the same second difference"], ["Quadratic: second difference 2", "Same second difference = quadratic"]],
          chk: { q: "What kind of pattern is y: 1, 4, 9, 16?", o: ["Quadratic", "Linear", "Exponential", "None of these"], a: 0, why: "Jumps are + 3, + 5, + 7. The second difference is always 2." } }],
      lt: [
        () => { const k = pick(["lin", "exp"]), y = safe(k); return lt(y.join(", ") + " is linear", k === "lin", k === "lin" ? "Same + each time." : "The + changes; it is same × each time."); },
        () => { const k = pick(["dec", "lin"]), y = safe(k); return lt(y.join(", ") + " is exponential", k === "dec", k === "dec" ? "Same × each time: × " + ratio(y[0], y[1]) + "." : "Same + each time, so it is linear."); },
        () => { const k = pick(["quad", "exp"]), y = safe(k); return lt(y.join(", ") + " is quadratic", k === "quad", k === "quad" ? "The second difference is always " + (y[2] - 2 * y[1] + y[0]) + "." : "Same × each time, so it is exponential."); },
        () => { const y = safe("exp"), r = y[1] / y[0], c = maybe(r, r + 1); return lt(y.join(", ") + " is × " + c[0] + " each time", c[1], y[1] + " ÷ " + y[0] + " = " + r + "."); },
        tf("Same × each time means ", "exponential", "linear", "Same × is exponential; same + is linear."),
        tf("Same second difference means ", "quadratic", "exponential", "Subtract twice and get the same: quadratic."),
        () => { const s = ri(1, 9), d = ri(2, 9), c = maybe(s + 3 * d, s + 4 * d); return lt("Linear: " + [s, s + d, s + 2 * d].join(", ") + ", then " + c[0], c[1], "Add " + d + " to the last y."); }],
      steps: [[/^Look for the same \+/, "Same + each time?"], [/^Look for the same ×/, "Same × each time?"], [/^Subtract again/, "Same second difference?"], [/ = (linear|exponential|quadratic)$/, "Name the pattern"],
        [/^Find the [+×] between/, "Compare the neighbors"], [/^The jumps change/, "Find the next jump"], [/the last y/, "Work out the next y"]],
      wrong: { 6701: ["Same × each time?", "Same second difference?"], 6702: ["Same second difference?", "Read only the first y"], 6703: ["Read only the first y", "Add all the y's"], 6704: ["Same second difference?", "Read only the first y"], 6705: ["Add all the y's", "Read only the first y"] } },

    { key: "xmwrite", sec: "H6", tag: "Write the exponential", hw: "6.7",
      rule: "In y = ab" + sp("x") + ": <b>a is y at x = 0</b>, <b>b is the times number</b>. No x = 0? Find b first, then go back one step and divide.",
      ex: "(0, 3), (1, 6), (2, 12)<br>a = 3, b = 2<br>y = 3 · 2" + sp("x"), gen: xmwrite,
      lessons: [
        { hw: "6.7 · Models", t: "a is the start, b is the times", rule: "a is y at x = 0. b is what y is multiplied by each time x goes up 1.", prob: "(0, 3), (1, 6), (2, 12)",
          steps: [["(0, 3), (1, 6), (2, 12)", "Find a and b from the points"], ["a = 3", "a is y at x = 0"], ["b = 6 ÷ 3 = 2", "b is the times number"], ["y = 3 · 2" + sp("x"), "Put a and b into the function"]],
          chk: { q: "Write the function through (0, 5) and (1, 20).", o: ["y = 5 · 4" + sp("x"), "y = 4 · 5" + sp("x"), "y = 5 · 15" + sp("x"), "y = 20 · 4" + sp("x")], a: 0, why: "a = 5 (y at x = 0) and b = 20 ÷ 5 = 4." } },
        { hw: "6.7 · Models", t: "When x = 0 is missing", rule: "If x goes up by 2, y was multiplied by b twice, so you get b². Then go back one step to x = 0.", prob: "(1, 6) and (3, 24)",
          steps: [["(1, 6), (3, 24)", "x goes up 2, so y is multiplied twice"], ["b² = 24 ÷ 6 = 4", "Divide the y's to get b²"], ["b = 2", "Square root both sides; b is positive"], ["a = 6 ÷ 2 = 3", "Go back one step to x = 0: divide"], ["y = 3 · 2" + sp("x"), "Put a and b into the function"]],
          chk: { q: "Points (1, 12) and (3, 108). What are a and b?", o: ["a = 4, b = 3", "a = 12, b = 3", "a = 12, b = 9", "a = 4, b = 9"], a: 0, why: "b² = 108 ÷ 12 = 9, so b = 3. Back one step: 12 ÷ 3 = 4." } }],
      lt: [
        () => { const a = ri(2, 9), b = pick([2, 3, 4, 5].filter(v => v !== a)), r = maybe(a, b); return lt("In y = " + a + " · " + b + sp("x") + ", y at x = 0 is " + r[0], r[1], "a is y at x = 0, and a = " + a + "."); },
        () => { const a = ri(2, 9), b = pick([2, 3, 4, 5].filter(v => v !== a)), r = maybe(b, a); return lt("In y = " + a + " · " + b + sp("x") + ", y is multiplied by " + r[0] + " each time", r[1], "b is the times number, and b = " + b + "."); },
        () => { const a = ri(2, 9), b = ri(2, 5), r = maybe(a * b, a + b); if(a * b === a + b) return lt("y = 2 · 2" + sp("x") + " goes through (1, 4)", true, "2 · 2 = 4."); return lt("y = " + a + " · " + b + sp("x") + " goes through (1, " + r[0] + ")", r[1], a + " · " + b + " = " + a * b + "."); },
        () => { const a = ri(2, 9), b = ri(2, 5), r = maybe(b, a * b - a === b ? b + 1 : a * b - a); return lt("Through (0, " + a + ") and (1, " + a * b + "): b = " + r[0], r[1], a * b + " ÷ " + a + " = " + b + "."); },
        () => { const y1 = ri(2, 9), b = pick([2, 3, 4]), r = maybe(y1, y1 * b); return lt("If b = " + b + " and y = " + y1 * b + " at x = 1, then a = " + r[0], r[1], "Go back one step: " + y1 * b + " ÷ " + b + " = " + y1 + "."); },
        () => { const b = ri(2, 6), r = maybe(b, b * b); return lt("In y = ab" + sp("x") + ", if b² = " + b * b + ", then b = " + r[0], r[1], b + " · " + b + " = " + b * b + "."); }],
      steps: [[/^a is y at/, "Read a at x = 0"], [/^b is the times/, "Find the times number"], [/^Put a and b/, "Put a and b in"], [/^Go back one step/, "Go back one step to x = 0"], [/^Put in the other/, "Put in the other point"], [/^Divide both sides/, 2, [6714]], [/^Divide the y's/, "Divide the y's"], [/^Square root both/, "Square root both sides"]],
      wrong: { 6711: ["Subtract the y's", "Square root both sides"], 6712: ["Subtract the y's", "Square root both sides"], 6713: ["Subtract the y's", "Use the first y as a"], 6714: ["Subtract the y's", "Divide by 2"], 6715: ["Subtract the y's", "Use the first y as a"] } },

    { key: "xlprop", sec: "H7", tag: "Log properties", hw: "6.5",
      rule: "Inside one log: <b>times becomes plus</b>, <b>divide becomes minus</b>, <b>the exponent comes to the front</b>. Going back to one log, do it in reverse. (x is positive.)",
      ex: "log₂ (5x³)<br>= log₂ 5 + log₂ x³<br>= log₂ 5 + 3 log₂ x", gen: xlprop,
      lessons: [
        { hw: "6.5 · Honors · Log properties", t: "Break one log apart", rule: "Look inside. Times becomes plus. Divide becomes minus. An exponent comes to the front.", prob: "log₂ (5x³)",
          steps: [["log₂ (5x³)", "Look inside: 5 times x³"], ["log₂ 5 + log₂ x³", T_PL], ["log₂ 5 + 3 log₂ x", E_FR]],
          chk: { q: "Expand log₃ (x²/7).", o: ["2 log₃ x − log₃ 7", "2 log₃ x + log₃ 7", "2 log₃ (x/7)", "log₃ x − 2 log₃ 7"], a: 0, why: "Divide becomes minus, and the exponent 2 comes to the front of log₃ x." } },
        { hw: "6.5 · Honors · Log properties", t: "Make one log", rule: "Go in reverse. A number in front goes back up first. Then plus becomes times, minus becomes divide.", prob: "log₆ 4 + log₆ 9",
          steps: [["log₆ 4 + log₆ 9", "Same base, so make one log"], ["log₆ (4 · 9)", "Plus becomes times"], ["log₆ 36", "Work out the inside"], ["2", "Work out log₆ 36: 6 to what power?"]],
          chk: { q: "Write 2 ln x + ln 5 as one log.", o: ["ln (5x²)", "ln (10x)", "ln (x² + 5)", "ln (25x²)"], a: 0, why: "The 2 goes back up to make x², then plus becomes times." } }],
      lt: [
        () => { const u = ri(2, 9), r = maybe(" + ", " · "); return lt("log₂ (" + u + "x) = log₂ " + u + r[0] + "log₂ x", r[1], T_PL + "."); },
        () => { const u = ri(2, 9), r = maybe(" − ", " ÷ "); return lt("log₃ (x/" + u + ") = log₃ x" + r[0] + "log₃ " + u, r[1], D_MI + "."); },
        () => { const m = pick([3, 5, 7]), r = maybe(m + " ln x", "ln (" + m + "x)"); return lt("ln x" + pw(m) + " = " + r[0], r[1], E_FR + "."); },
        () => { const u = ri(2, 9), v = ri(3, 9), r = maybe(u * v, u + v); return lt("log " + u + " + log " + v + " = log " + r[0], r[1], "Plus becomes times: " + u + " · " + v + " = " + u * v + "."); },
        () => { const v = ri(2, 6), k = ri(3, 6), r = maybe(k, v * k - v); return lt("log₅ " + v * k + " − log₅ " + v + " = log₅ " + r[0], r[1], "Minus becomes divide: " + v * k + " ÷ " + v + " = " + k + "."); },
        () => { const u = ri(2, 9), r = maybe("log₂ " + u + " + log₂ x", "log₂ (" + u + " + x)"); return lt("log₂ (" + u + "x) = " + r[0], r[1], "The plus goes between two logs, not inside one."); }],
      steps: [[/^Times becomes plus/, "Times becomes plus"], [/^Divide becomes minus/, "Divide becomes minus"], [/^The exponent comes/, "Exponent to the front"], [/^The number in front goes/, "Number back up as exponent"], [/^Plus becomes times/, "Plus becomes times"], [/^Minus becomes divide/, "Minus becomes divide"],
        [/^Work out the inside/, 1], [/to what power\?$/, "Work out the number log"]],
      wrong: { 6501: ["Divide becomes minus", "Exponent to the front"], 6502: ["Times becomes plus", "Exponent to the front"], 6503: ["Work out the number log", "Multiply the two logs"], 6504: ["Exponent to the front", "Add the insides"], 6505: ["Add the insides", "Exponent to the front"] } },

    { key: "xlsolve", sec: "H7", tag: "Log equations", hw: "6.6",
      rule: "Get <b>one log alone</b>, then <b>write it as a power</b>: the base stays. Last, <b>check</b>: a log needs a <b>positive inside</b>, so drop any x that breaks that.",
      ex: "log₂ (x + 3) = 4<br>x + 3 = 2" + sp("4") + " = 16<br>x = 13", gen: xlsolve,
      lessons: [
        { hw: "6.6 · Honors · Log equations", t: "Write it as a power", rule: "With one log alone, the base stays the base and the other side becomes the exponent.", prob: "log₂ (x + 3) = 4",
          steps: [["log₂ (x + 3) = 4", "One log: look at its base"], ["x + 3 = 2" + sp("4") + " = 16", POWF], ["x = 13", "Subtract 3 from both sides"], ["log₂ 16 = 4", CHK]],
          chk: { q: "Solve log₃ (x − 1) = 2.", o: ["x = 10", "x = 9", "x = 7", "x = 8"], a: 0, why: "x − 1 = 3² = 9, so x = 10." } },
        { hw: "6.6 · Honors · Log equations", t: "Check the inside", rule: "Two logs added become one log. You may get two answers. Drop any answer that makes an inside negative or 0.", prob: "log₂ x + log₂ (x − 2) = 3",
          steps: [["log₂ x + log₂ (x − 2) = 3", "Two logs added: make one log"], ["log₂ (x(x − 2)) = 3", "Plus becomes times inside"], ["x(x − 2) = 2³ = 8", POWF], ["x² − 2x − 8 = 0", "Multiply out, subtract 8 from both sides"], ["(x − 4)(x + 2) = 0: x = 4 or −2", "Multiply to −8, add to −2, flip signs"], ["x = 4", "Check: −2 makes an inside negative"]],
          chk: { q: "You get x = 5 or x = −3 from log x + log (x − 2) = log 15. What is the answer?", o: ["x = 5", "x = −3", "x = 5 or x = −3", "No solution"], a: 0, why: "x = −3 makes the inside negative, so drop it." } }],
      lt: [
        () => { const t = pick(LP.filter(z => z[0] !== z[1] && !(z[0] === 2 && z[1] === 4) && !(z[0] === 4 && z[1] === 2))), P = Math.pow(t[0], t[1]), r = maybe(P, t[0] * t[1]); return lt("If " + LG(t[0]) + " x = " + t[1] + ", then x = " + r[0], r[1], "x = " + t[0] + pw(t[1]) + " = " + P + "."); },
        () => { const h = ri(1, 9), x = h + nzr(-3, 3); return lt("x = " + N(x) + " is allowed in log₂ (x − " + h + ")", x > h, "The inside is " + N(x - h) + "."); },
        () => { const h = ri(4, 9), x = -ri(1, 9); if(x + h === 0) return lt("x = " + N(x) + " is allowed in ln (x + " + h + ")", false, "The inside is 0; a log needs a positive inside."); return lt("x = " + N(x) + " is allowed in ln (x + " + h + ")", x + h > 0, "The inside is " + N(x + h) + "."); },
        () => { const u = ri(2, 9), r = maybe(u, -u); return lt("If ln (x + 1) = ln " + (u + 1) + ", then x = " + N(r[0]), r[1], "The insides are equal: x + 1 = " + (u + 1) + "."); },
        tf("", "A log needs a positive inside", "The inside of a log can be negative", "No power of a positive base is negative or 0."),
        () => { const k = ri(1, 9), r = maybe("subtract " + k, "write it as a power"); return lt("In log₂ x + " + k + " = " + (k + 3) + ", the easiest first step is: " + r[0], r[1], "Get the log alone first."); },
        tf("", "A negative x is fine if the inside is positive", "A negative x is never allowed in a log equation", "Check the inside, not x. In log (x + 5), x = −2 gives 3.")],
      steps: [[/^Write it as a power/, "Write it as a power"], [/^Check/, "Is the inside positive?"], [/^Same log, so/, "Set the insides equal"], [/^Plus becomes times/, "Make one log"], [/^Multiply out/, 1], [/^Multiply to/, "X method, then opposites"], ...BOTH],
      wrong: { 6621: ["Set it equal to 0", "Square root both sides"], 6622: ["Set it equal to 0", "Square root both sides"], 6623: ["Write it as a power", "Square root both sides"], 6624: ["Add the insides", "Square root both sides"] } }
  ] };
  function safe(kind){ for(;;){ try { return series(kind); } catch(e){ if(e !== RETRY) throw e; } } }
  (window.RRFin = window.RRFin || { units: [] }).units.push(U);
  if(typeof module !== "undefined") module.exports = U;
})();
