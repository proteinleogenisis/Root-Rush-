(function(){
  "use strict";
  // Sheet mode, part 1: fvert (#7,8), ftrans (#1-6,47,48), ffac (#9-12), fqsol (#13-16), fzero (#45,46).
  // Every generator copies the real review sheet (see fin/SHEET.md). Checked by fin/check-s1.mjs.
  const G = {};
  const M = "−", SUP = ["", "", "²", "³", "⁴", "⁵"];
  const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuf = a => { a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const nzr = (a, b) => { let n = 0; while(!n) n = ri(a, b); return n; };
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while(b){ const t = a % b; a = b; b = t; } return a; };
  const N = v => v < 0 ? M + (-v) : "" + v;
  const PN = v => v < 0 ? "(" + N(v) + ")" : "" + v;
  const SG = v => v < 0 ? " " + M + " " + (-v) : " + " + v;
  const cx = v => v === 1 ? "" : v === -1 ? M : N(v);
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const RETRY = { retry: 1 };
  const PF = { sq: x => x * x, abs: Math.abs, lin: x => x };

  function poly(ts){
    let s = "";
    ts.forEach(function(t){
      const c = t[0], e = t[1]; if(!c) return;
      const ab = Math.abs(c), body = e === 0 ? "" + ab : (ab === 1 ? "" : ab) + "x" + (e > 1 ? SUP[e] : "");
      s += s ? (c < 0 ? " " + M + " " : " + ") + body : (c < 0 ? M : "") + body;
    });
    return s || "0";
  }
  const fk = f => [-3, -2, -1, 0, 1, 2, 3, 0.5, 2.5].map(x => Math.round(f(x) * 1e6) / 1e6).join(",");
  const cd = (s, k) => ({ s: s, k: k === undefined ? s : k });
  function choose(R, cands, fill){
    const seen = new Set([R.k]), texts = new Set([R.s]), out = [];
    const take = o => { if(!o || seen.has(o.k) || texts.has(o.s)) return; seen.add(o.k); texts.add(o.s); out.push(o.s); };
    shuf(cands.filter(Boolean)).forEach(o => { if(out.length < 3) take(o); });
    for(let i = 0; i < 300 && out.length < 3; i++) take(fill());
    if(out.length < 3) throw RETRY;
    return out;
  }
  function build(fn){
    for(let i = 0; i < 300; i++){
      let p;
      try { p = fn(); } catch(e){ if(e !== RETRY) throw e; continue; }
      const all = [p.c].concat(p.w);
      if(p.w.length === 3 && new Set(all).size === 4 && all.every(s => typeof s === "string" && s && !/undefined|NaN/.test(s))) return p;
    }
    throw new Error("s1: could not build a question");
  }
  // ---------- shared pieces ----------
  function inner(h){ return h === 0 ? "x" : h > 0 ? "x − " + h : "x + " + (-h); }
  function fmtF(P, a, h, k){
    const ac = cx(a); let body;
    if(P === "sq") body = h ? ac + "(" + inner(h) + ")²" : ac + "x²";
    else if(P === "abs") body = ac + "|" + inner(h) + "|";
    else body = h ? (a === 1 ? inner(h) : ac + "(" + inner(h) + ")") : ac + "x";
    return body + (k ? SG(k) : "");
  }
  const gv = (P, a, h, k) => x => a * PF[P](x - h) + k;
  function graphViz(P, a, h, k, o){
    o = o || {}; const y = gv(P, a, h, k);
    const v = { t: "graph", f: P, a: a, h: h, k: k, pts: [[h, k], [h - 1, y(h - 1)], [h + 1, y(h + 1)]] };
    if(o.from) v.from = o.from; if(o.axis) v.axis = 1; return v;
  }
  // factor pairs the student tries first: product = top, sum is not bot, never the answer
  function xtries(top, bot, ans){
    const cand = [], t = Math.abs(top);
    for(let d = 1; d <= t; d++){
      if(t % d) continue; const e = t / d; if(d > e) break;
      (top > 0 ? [[d, e], [-d, -e]] : [[d, -e], [-d, e]]).forEach(function(pr){
        const u = pr[0], v = pr[1];
        if(top > 0 && Math.sign(u) !== Math.sign(bot)) return;
        if(u + v === bot) return;
        if((u === ans[0] && v === ans[1]) || (u === ans[1] && v === ans[0])) return;
        cand.push(pr);
      });
    }
    return shuf(cand).slice(0, 2).sort((p, q) => Math.abs(p[0]) - Math.abs(q[0])).map(p => [N(p[0]), N(p[1])]);
  }
  const mulP = (a, b) => { const r = new Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { r[i + j] += x * y; })); return r; };
  const trim = a => { a = a.slice(); while(a.length > 1 && a[0] === 0) a.shift(); return a; };
  const cdp = (s, arr) => cd(s, trim(arr).join(","));
  const bs = (A, B) => "(" + (A === 1 ? "" : A === -1 ? M : A) + "x" + SG(B) + ")";
  const lin = (A, B) => ({ s: bs(A, B), p: [A, B] });
  function prodC(ls, pre, prePoly){
    // ls: linear brackets; equal neighbours print as a square
    let s = pre || "", arr = prePoly || [1];
    for(let i = 0; i < ls.length; i++){
      arr = mulP(arr, ls[i].p);
      if(i + 1 < ls.length && ls[i + 1].s === ls[i].s){ s += ls[i].s + "²"; arr = mulP(arr, ls[i + 1].p); i++; }
      else s += ls[i].s;
    }
    return cdp(s, arr);
  }
  const frs = (n, d) => { const g = gcd(n, d); n /= g; d /= g; if(d < 0){ n = -n; d = -d; } return d === 1 ? N(n) : N(n) + "/" + d; };

  // ================= fvert (#7, #8) =================
  G.fvert = function(){
    return build(function(){
      const n = pick([7, 8]), nm = pick(["g", "g", "g", "f", "h"]);
      const a = pick([-2, -1, -1, 1, 1, 2, 3]), h = nzr(-5, 5), k = n === 7 ? ri(-6, 6) : nzr(-6, 6);
      const b = -2 * a * h, c = a * h * h + k;
      if(Math.abs(b) > 16 || Math.abs(c) > 30) throw RETRY;
      const V = (x, y) => "(" + N(x) + ", " + N(y) + ")";
      const vs = (x, y, ax, L) => "Vertex " + V(x, y) + "; axis " + (L || "x") + " = " + N(ax);
      const R = vs(h, k, h), gf = x => a * x * x + b * x + c;
      let ex, cands, walk, why;
      if(n === 7){
        ex = nm + "(x) = " + poly([[a, 2], [b, 1], [c, 0]]);
        cands = [vs(-h, gf(-h), -h), vs(2 * h, gf(2 * h), 2 * h), vs(h, c, h), vs(k, h, k), vs(h, k, k), vs(h, k, k, "y"), vs(-h, k, -h)];
        const X = "(" + N(h) + ")", ap = cx(a), bs0 = Math.abs(b) === 1 ? "" : "" + Math.abs(b);
        const parts = [{ s: ap }, { s: "x", to: X }, { s: "²" }, { s: (b < 0 ? " " + M + " " : " + ") + bs0 }, { s: "x", to: X }];
        if(c) parts.push({ s: SG(c) });
        if(!ap) parts.shift();
        const aT = ap + X + "²", bT = (b < 0 ? M : "") + bs0 + X, ta = a * h * h, tb = b * h;
        walk = [
          [ex, "The function to work on"],
          ["a = " + N(a) + ", b = " + N(b), "Read a and b from the function", { t: "calc", rows: [["a", N(a)], ["b", N(b)]] }],
          ["x = " + M + PN(b) + " ÷ (2 · " + PN(a) + ")", "Put a and b into x = −b ÷ 2a", { t: "plug", parts: [{ s: "x = " + M }, { s: "b", to: PN(b) }, { s: " ÷ (2 · " }, { s: "a", to: PN(a) }, { s: ")" }], key: [["a", N(a)], ["b", N(b)]] }],
          ["x = " + N(h), "Work out the bottom, then divide", { t: "calc", rows: [["2 · " + PN(a), N(2 * a)], [M + PN(b) + " ÷ " + PN(2 * a), N(h)]] }],
          [nm + "(" + N(h) + ") = " + parts.map(p => p.to || p.s).join(""), "Put x = " + N(h) + " into " + nm + " to get y", { t: "plug", parts: parts, key: [["x", N(h)]] }],
          [nm + "(" + N(h) + ") = " + N(k), "Work out each piece, then add", { t: "calc", rows: [[aT, N(ta)], [bT, N(tb)], [N(ta) + SG(tb) + (c ? SG(c) : ""), N(k)]] }],
          [R, "The axis is the vertical line through the vertex", graphViz("sq", a, h, k, { axis: 1 })]
        ];
        why = "x = −b ÷ 2a gives the vertex's x. Put it in " + nm + " for y.";
      } else {
        ex = nm + "(x) = " + fmtF("sq", a, h, k);
        cands = [vs(-h, k, -h), vs(h, -k, h), vs(k, h, k), vs(h, k, k, "y"), vs(h, k, k), vs(-h, -k, -h), vs(h, k, h, "y")];
        walk = [
          [ex, "The function to work on"],
          ["h = " + N(h) + ", k = " + N(k), "Flip the sign inside for h; k is the end", { t: "calc", rows: [["h", N(h)], ["k", N(k)]] }],
          ["Vertex " + V(h, k), "The vertex is (h, k)", { t: "plug", parts: [{ s: "(" }, { s: "h", to: N(h) }, { s: ", " }, { s: "k", to: N(k) }, { s: ")" }], key: [["h", N(h)], ["k", N(k)]] }],
          [R, "The axis is the vertical line x = h", graphViz("sq", a, h, k, { axis: 1 })]
        ];
        why = "In a(x − h)² + k the vertex is (h, k). Flip the sign inside for h.";
      }
      const fill = () => cd(vs(h + pick([-2, -1, 1, 2]), k + pick([-2, -1, 1, 2, 3]), h + pick([-1, 1, 2])));
      return { _n: n, q: "Find the vertex and the axis of symmetry.", ex: ex, c: R, w: choose(cd(R), cands.map(s => cd(s)), fill), why: why, walk: walk };
    });
  };

  // ================= ftrans =================
  function descr(a, h, k){
    const p = [];
    if(a < 0) p.push("reflected over the x-axis");
    if(Math.abs(a) > 1) p.push("stretched by " + Math.abs(a));
    if(h) p.push((h > 0 ? "right " : "left ") + Math.abs(h));
    if(k) p.push((k > 0 ? "up " : "down ") + Math.abs(k));
    return cap(p.join(", "));
  }
  const rangeS = (a, k) => a > 0 ? N(k) + " ≤ y < ∞" : M + "∞ < y ≤ " + N(k);
  const DOM = M + "∞ < x < ∞";
  const PNAME = { sq: "x²", abs: "|x|", lin: "x" };

  function ftransDD(n){
    const nm = pick(["g", "g", "j", "h"]);
    let P, a, h, k;
    if(n === 1){ P = pick(["sq", "sq", "abs"]); a = pick([-3, -2, -2, 2, 3]); h = nzr(-5, 5); k = 0; }
    else if(n === 2){ P = pick(["abs", "abs", "sq"]); a = 1; h = nzr(-5, 5); k = 0; }
    else if(n === 5){ P = pick(["sq", "sq", "abs"]); a = 1; h = nzr(-4, 4); k = nzr(-5, 5); }
    else { P = pick(["sq", "sq", "abs"]); a = pick([-3, -2, -2, -1]); h = nzr(-4, 4); k = 0; }
    const ex = nm + "(x) = " + fmtF(P, a, h, k), mode = pick(["desc", "dr"]);
    const par = PNAME[P], walk = [];
    if(mode === "desc"){
      const R = descr(a, h, k);
      const cs = [[a, -h, k], [a, h, -k], [-a, h, k], [a, k, h], [a, -h, -k], [Math.sign(a), h, k], [Math.sign(a) * (Math.abs(a) + 1), h, k], [Math.sign(a) * 2, h, k]];
      const cands = cs.map(s => { const t = (s[0] === 0 || s[0] === undefined) ? "" : descr(s[0], s[1], s[2]); return t ? cd(t) : null; });
      walk.push([ex, "Compare " + nm + " with the parent " + par]);
      if(a !== 1){
        const ph = a < 0 ? (Math.abs(a) > 1 ? "reflected over the x-axis, stretched by " + Math.abs(a) : "reflected over the x-axis") : "stretched by " + a;
        walk.push(["a = " + N(a) + ": " + ph, a === -1 ? "A minus in front flips it over" : a < 0 ? "Minus flips it; the size stretches it" : "The number in front stretches it", graphViz(P, a, 0, 0, { from: [1, 0, 0] })]);
      }
      if(h) walk.push([inner(h) + ": " + (h > 0 ? "right " : "left ") + Math.abs(h), "Inside, the move is opposite the sign", graphViz(P, a, h, 0, { from: [a, 0, 0] })]);
      if(k) walk.push([(k > 0 ? "+ " : M + " ") + Math.abs(k) + ": " + (k > 0 ? "up " : "down ") + Math.abs(k), "The number at the end moves it up or down", graphViz(P, a, h, k, { from: [a, h, 0] })]);
      walk.push([R, "Put the moves together", graphViz(P, a, h, k, {})]);
      return { _n: n, q: "Describe the transformation of " + nm + " from its parent function.", ex: ex, c: R, w: choose(cd(R), cands, () => cd(descr(pick([-3, -2, -1, 1, 2, 3]), ri(-5, 5), ri(-5, 5)))), why: "Number in front: flip and stretch. Inside the bracket: left or right. Number at the end: up or down.", walk: walk, words: 1 };
    }
    const R = DOM + ", " + rangeS(a, k);
    const cands = [DOM + ", " + rangeS(-a, k), DOM + ", " + rangeS(a, -k), DOM + ", " + rangeS(a, h), DOM + ", " + (a > 0 ? N(k) + " < y < ∞" : M + "∞ < y < " + N(k)), N(h) + " ≤ x < ∞, " + rangeS(a, k), DOM + ", " + rangeS(-a, -k), M + "∞ < x < ∞, " + M + "∞ < y < ∞"].map(s => cd(s));
    // Dec 16 (student: "a simpler pattern"): three looks instead of a vertex: the shape, a minus in front, the number at the end.
    const g = () => Object.assign(graphViz(P, a, h, k), { pts: [[h, k]] }), up = a > 0, shape = P === "sq" ? "A square" : "Absolute value";
    walk.push([ex, "Look at three things: shape, front, end"]);
    walk.push([DOM, shape + " takes any x", g()]);
    walk.push([up ? "No minus in front: opens up" : "Minus in front: opens down", up ? "So y goes up to ∞" : "So y goes down to " + M + "∞", g()]);
    walk.push([rangeS(a, k), (k ? "The number at the end is " + N(k) : "No number at the end means 0") + ": y " + (up ? "starts" : "stops") + " there", g()]);
    walk.push([R, "Domain and range together", g()]);
    return { _n: n, q: "State the domain and range of " + nm + ".", ex: ex, c: R, w: choose(cd(R), cands, () => cd(DOM + ", " + rangeS(pick([-1, 1]), ri(-6, 6)))), why: shape + " takes any x. " + (up ? "No minus in front: y goes up from " : "Minus in front: y goes down from ") + N(k) + (k ? ", the number at the end." : " (no number at the end)."), walk: walk, words: 1 };
  }

  // g from words: #3 (f = a parent) and #4 (f = a shifted function, stretch then shift)
  const MV = { reflect: "reflected over the x-axis", right: "moved right ", left: "moved left ", up: "moved up ", down: "moved down " };
  function mvWords(m){ return m.t === "stretch" ? "stretched vertically by " + m.m : MV[m.t] + (m.d || ""); }
  function ftransWords(n){
    const wr = [];
    if(n === 3){
      const P = pick(["lin", "lin", "sq", "abs"]);
      const mv = [pick([{ t: "reflect" }, { t: "reflect" }, { t: "stretch", m: pick([2, 3]) }]), { t: pick(["right", "left", "up", "down"]), d: ri(1, 5) }];
      return wordsBuild(3, P, 1, 0, 0, mv);
    }
    const P = pick(["abs", "sq"]), h0 = nzr(-4, 4), k0 = nzr(-4, 4), m = pick([2, 3]), kk = nzr(-4, 4), K = m * k0 + kk;
    if(K === 0) throw RETRY;
    const f0 = fmtF(P, 1, h0, k0), A = m, R = "g(x) = " + fmtF(P, A, h0, K);
    const st = (a, h, k) => cd("g(x) = " + fmtF(P, a, h, k), fk(gv(P, a, h, k)));
    const cands = [st(m, h0, k0 + kk), st(1, h0, k0 + kk), st(m, h0, m * k0 - kk), st(m, -h0, K), st(m, h0, m * (k0 + kk)), st(1, h0, m * k0 + kk), st(m, h0, m * k0)];
    const part = fmtF(P, 1, h0, 0), out0 = fmtF(P, m, h0, 0), up = kk > 0;
    const walk = [
      ["f(x) = " + f0, "The function f we start with", graphViz(P, 1, h0, k0, {})],
      [m + "f(x) = " + m + "(" + f0 + ")", "Stretch by " + m + ": multiply all of f(x) by " + m, graphViz(P, m, h0, m * k0, { from: [1, h0, k0] })],
      [m + "f(x) = " + out0 + SG(m * k0), "Multiply " + m + " by each part inside", { t: "arrows", a: ["" + m], b: [part, N(k0)], out: [out0, N(m * k0)] }],
      [m + "f(x) " + (up ? "+" : M) + " " + Math.abs(kk) + " = " + out0 + SG(m * k0) + SG(kk), (up ? "Up " : "Down ") + Math.abs(kk) + ": " + (up ? "add " : "subtract ") + Math.abs(kk) + " at the end", graphViz(P, m, h0, K, { from: [m, h0, m * k0] })],
      [out0 + SG(m * k0) + SG(kk) + " = " + out0 + SG(K), "Add the plain numbers", { t: "calc", rows: [[N(m * k0) + SG(kk), N(K)]] }],
      [R, "Write it as g(x)", graphViz(P, m, h0, K, {})]
    ];
    return { _n: 4, q: "Write g(x) if f is stretched vertically by " + m + ", then moved " + (up ? "up " : "down ") + Math.abs(kk) + ".", ex: "f(x) = " + f0, c: R, w: choose(cd(R, fk(gv(P, A, h0, K))), cands, () => st(pick([1, 2, 3, 4]), ri(-4, 4), ri(-6, 6))), why: "Stretch all of f first (" + m + " times each part), then move it " + (up ? "up " : "down ") + Math.abs(kk) + ".", walk: walk };
  }
  function wordsBuild(n, P, a0, h0, k0, mv){
    let st = { a: a0, h: h0, k: k0 }, head = "f", arg = "x", tail = "";
    const f0 = fmtF(P, a0, h0, k0);
    const walk = [["f(x) = " + f0, "The function f we start with", graphViz(P, a0, h0, k0, {})]];
    mv.forEach(function(m){
      let cap2; const was = [st.a, st.h, st.k];
      if(m.t === "reflect"){ st = { a: -st.a, h: st.h, k: -st.k }; head = "−f"; cap2 = "Reflect over the x-axis: a minus in front"; }
      else if(m.t === "stretch"){ st = { a: m.m * st.a, h: st.h, k: m.m * st.k }; head = m.m + "f"; cap2 = "Stretch by " + m.m + ": multiply f(x) by " + m.m; }
      else if(m.t === "right"){ st = { a: st.a, h: st.h + m.d, k: st.k }; arg = "x − " + m.d; cap2 = "Right " + m.d + ": replace x with x − " + m.d; }
      else if(m.t === "left"){ st = { a: st.a, h: st.h - m.d, k: st.k }; arg = "x + " + m.d; cap2 = "Left " + m.d + ": replace x with x + " + m.d; }
      else if(m.t === "up"){ st = { a: st.a, h: st.h, k: st.k + m.d }; tail = " + " + m.d; cap2 = "Up " + m.d + ": add " + m.d + " at the end"; }
      else { st = { a: st.a, h: st.h, k: st.k - m.d }; tail = " " + M + " " + m.d; cap2 = "Down " + m.d + ": subtract " + m.d + " at the end"; }
      walk.push([head + "(" + arg + ")" + tail + " = " + fmtF(P, st.a, st.h, st.k), cap2, graphViz(P, st.a, st.h, st.k, { from: was })]);
    });
    const A = st.a, H = st.h, K = st.k, R = "g(x) = " + fmtF(P, A, H, K);
    walk.push([R, "Write it as g(x)", graphViz(P, A, H, K, {})]);
    const s = (a, h, k) => (a === 0 ? null : cd("g(x) = " + fmtF(P, a, h, k), fk(gv(P, a, h, k))));
    const cands = [s(1, H, K), s(-A, H, K), s(A, -H, K), s(A, H, -K), s(A, 0, H), s(A, 0, -H), s(A, K, 0), s(A, -K, 0), s(1, H, 0)];
    return { _n: n, q: "Write g(x) if f is " + mvWords(mv[0]) + ", then " + (mv[1].t === "left" || mv[1].t === "right" || mv[1].t === "up" || mv[1].t === "down" ? mvWords(mv[1]) : mvWords(mv[1])) + ".", ex: "f(x) = " + f0, c: R, w: choose(cd(R, fk(gv(P, A, H, K))), cands, () => s(pick([-3, -2, -1, 1, 2, 3]), ri(-5, 5), ri(-5, 5))), why: "Do the moves in order: " + mvWords(mv[0]) + ", then " + mvWords(mv[1]) + ".", walk: walk };
  }
  function polyStr(coefs, exps){ return poly(coefs.map((c, i) => [c, exps[i]])); }
  function ftransPoly(n){
    if(n === 47){
      const exps = pick([[3, 1, 0], [3, 2, 0], [4, 2, 0], [5, 3, 0], [4, 1, 0]]);
      const c1 = pick([1, 1, 2, 3, -1, -2]), c2 = nzr(-6, 6), c3 = nzr(-9, 9), k = nzr(-6, 6);
      if(c3 + k === 0) throw RETRY;
      const f = polyStr([c1, c2, c3], exps), R = "g(x) = " + polyStr([c1, c2, c3 + k], exps), up = k > 0;
      const cands = [polyStr([c1, c2, c3 - k], exps), polyStr([c1, c2 + k, c3], exps), polyStr([c1 + k, c2, c3], exps), polyStr([c1, c2, k], exps), polyStr([c1, c2, c3 * k], exps), polyStr([c1, c2, c3 + 2 * k], exps)].map(t => cd("g(x) = " + t));
      const walk = [
        ["g(x) = f(x)" + SG(k), (up ? "Up " : "Down ") + Math.abs(k) + " means " + (up ? "add " : "subtract ") + Math.abs(k) + (up ? " to f(x)" : " from f(x)")],
        ["g(x) = " + f + SG(k), "Write out f(x), then " + (up ? "add " : "subtract ") + Math.abs(k), { t: "plug", parts: [{ s: "g(x) = " }, { s: "f(x)", to: "(" + f + ")" }, { s: SG(k) }], key: [["f(x)", f]] }],
        [R, "Combine the plain numbers", { t: "like", rows: [{ terms: [N(c3), N(k)], sum: N(c3 + k) }] }]
      ];
      return { _n: 47, q: "Let f(x) = " + f + ". Write g(x) as a polynomial.", ex: "g(x) = f(x)" + SG(k), c: R, w: choose(cd(R), cands, () => cd("g(x) = " + polyStr([c1, c2, c3 + ri(-6, 6)], exps))), why: (up ? "Up " : "Down ") + Math.abs(k) + " changes only the plain number: " + N(c3) + SG(k) + " = " + N(c3 + k) + ".", walk: walk };
    }
    const a = pick([-1, -2, 2, 3, -3, 0.5, -0.5, -0.5]), den = Math.abs(a) === 0.5 ? 2 : 1;
    const exps = pick([[5, 3, 1], [4, 2, 1], [3, 2, 1], [4, 3, 1], [3, 1, 0], [4, 2, 0]]);
    const mx = Math.abs(a) === 3 ? 3 : 4;
    const u = [nzr(-mx, mx), nzr(-mx, mx), nzr(-mx, mx)], cf = u.map(v => v * den), cg = cf.map(v => a * v);
    const aS = a === -1 ? M : a === 0.5 ? "½" : a === -0.5 ? M + "½" : N(a), aA = a === -1 ? "−1" : a === 0.5 ? "½" : a === -0.5 ? "−½" : N(a);
    const f = polyStr(cf, exps), R = "g(x) = " + polyStr(cg, exps);
    const T = (c, e) => poly([[c, e]]);
    const flipOne = cg.map((_, i) => polyStr(cg.map((v, j) => j === i ? -v : v), exps));
    const cands = [polyStr(cf.map(v => -a * v), exps), polyStr([cg[0], cf[1], cf[2]], exps), polyStr([cg[0], cg[1], cf[2]], exps)].concat(flipOne);
    if(Math.abs(a) >= 2 && cf.every(v => v % Math.abs(a) === 0)) cands.push(polyStr(cf.map(v => (a < 0 ? -1 : 1) * v / Math.abs(a)), exps));
    if(Math.abs(a) === 0.5) cands.push(polyStr(cf.map(v => (a < 0 ? -2 : 2) * v), exps));
    const capt = a === -1 ? "−f(x) flips f over the x-axis" : a === -0.5 ? "Minus flips it; ½ shrinks it" : a === 0.5 ? "½ shrinks f vertically" : a < 0 ? "Minus flips it; " + Math.abs(a) + " stretches it" : a + " stretches f vertically";
    const walk = [
      ["g(x) = " + aS + "f(x)", capt],
      ["g(x) = " + aS + "(" + f + ")", "Write f(x) in brackets", { t: "plug", parts: [{ s: "g(x) = " + aS }, { s: "f(x)", to: "(" + f + ")" }], key: [["f(x)", f]] }],
      [R, "Multiply every term by " + aA, { t: "arrows", a: [aA], b: cf.map((c, i) => T(c, exps[i])), out: cg.map((c, i) => T(c, exps[i])) }]
    ];
    return { _n: 48, q: "Let f(x) = " + f + ". Write g(x) as a polynomial.", ex: "g(x) = " + aS + "f(x)", c: R, w: choose(cd(R), cands.map(t => cd("g(x) = " + t)), () => cd("g(x) = " + polyStr(cg.map(v => v + pick([-2, -1, 1, 2])), exps))), why: "Multiply every term of f by " + aA + ".", walk: walk };
  }
  G.ftrans = function(){
    return build(function(){
      const n = pick([1, 2, 3, 4, 5, 6, 47, 48]);
      if(n === 3 || n === 4) return ftransWords(n);
      if(n === 47 || n === 48) return ftransPoly(n);
      return ftransDD(n);
    });
  };

  // ================= ffac (#9-12) =================
  function xViz(top, bot, l, r, topL, botL, tries){
    const v = { t: "x", top: N(top), bot: N(bot), l: N(l), r: N(r) };
    if(topL) v.topL = topL; if(botL) v.botL = botL; if(tries && tries.length) v.tries = tries; return v;
  }
  function fac9(){
    const u0 = nzr(-8, 8), v0 = nzr(-8, 8);
    if(u0 === v0 || u0 === -v0 || Math.abs(u0 * v0) > 40) throw RETRY;
    const u = Math.min(u0, v0), v = Math.max(u0, v0), b = u + v, c = u * v;
    const ex = poly([[1, 2], [b, 1], [c, 0]]), R = "(x" + SG(u) + ")(x" + SG(v) + ")";
    const L = (A, B) => lin(A, B), P = (a, b2) => prodC([L(1, a), L(1, b2)]);
    const cands = [P(-u, -v), P(u, -v), P(-u, v)]; if(u + 1 && v - 1) cands.push(P(u + 1, v - 1)); if(u - 1 && v + 1) cands.push(P(u - 1, v + 1));
    xtries(c, b, [u, v]).forEach(function(t){ cands.push(P(+t[0].replace(M, "-"), +t[1].replace(M, "-"))); });
    const walk = [
      [ex, "The trinomial to factor"],
      [N(u) + " · " + PN(v) + " = " + N(c) + " and " + N(u) + " + " + PN(v) + " = " + N(b), "Two numbers: multiply to c, add to b", xViz(c, b, u, v, "c", "b", xtries(c, b, [u, v]))],
      [R, "Each number goes in a bracket with x", { t: "arrows", a: ["x", N(u)], b: ["x", N(v)], out: ["x²", cx(v) + "x", cx(u) + "x", N(c)] }]
    ];
    return { _n: 9, q: "Factor completely.", ex: ex, c: R, w: choose(cdp(R, [1, b, c]), cands, () => P(ri(-8, 8) || 1, ri(-8, 8) || 2)), why: "Multiply to " + N(c) + ", add to " + N(b) + ": " + N(u) + " and " + N(v) + ".", walk: walk };
  }
  function fac10(){
    const a = pick([2, 2, 2, 3, 3, 5]), p = nzr(-6, 6), q = nzr(-5, 5);
    if(gcd(a, p) !== 1 || Math.abs(a * p * q) > 45 || a * q + p === 0) throw RETRY;
    const m = a * q, b = m + p, c = p * q, ac = a * c;
    const ex = poly([[a, 2], [b, 1], [c, 0]]), R = bs(a, p) + bs(1, q), tb = poly([[a, 2], [m, 1], [p, 1], [c, 0]]);
    const ax = a + "x", br = "(x" + SG(q) + ")";
    const cands = [prodC([lin(a, -p), lin(1, -q)]), prodC([lin(a, q), lin(1, p)]), prodC([lin(a, p), lin(1, -q)]), prodC([lin(a, -p), lin(1, q)]), prodC([lin(1, p), lin(a, q)]), prodC([lin(1, m), lin(1, p)]), prodC([lin(a, -q), lin(1, -p)])];
    const g1 = poly([[a, 2], [m, 1]]), g2 = poly([[p, 1], [c, 0]]), sec = p === 1 ? "" : p === -1 ? M : N(p);
    const walk = [
      [ex, "The trinomial to factor; a is not 1"],
      ["a · c = " + a + " · " + PN(c) + " = " + N(ac), "Multiply a and c", { t: "calc", rows: [[a + " · " + PN(c), N(ac)]] }],
      [N(m) + " · " + PN(p) + " = " + N(ac) + " and " + N(m) + " + " + PN(p) + " = " + N(b), "Two numbers: multiply to a · c, add to b", xViz(ac, b, m, p, "a · c", "b", xtries(ac, b, [m, p]))],
      [tb, "Split the middle term using the X numbers", { t: "like", rows: [{ terms: [cx(m) + "x", cx(p) + "x"], sum: cx(b) + "x" }] }],
      [ax + br + (p < 0 ? " " + M + " " : " + ") + (Math.abs(p) === 1 ? "" : Math.abs(p)) + br, "Take out what each pair shares", { t: "groups", g: [{ from: g1, f: ax }, { from: g2, f: sec || "1" }], inside: br, out: R }],
      [R, "The shared bracket and the leftovers", { t: "arrows", a: [ax, N(p)], b: ["x", N(q)], out: [a + "x²", cx(m) + "x", cx(p) + "x", N(c)] }]
    ];
    walk[4][2].g[1].f = p === 1 ? "1" : p === -1 ? "−1" : N(p);
    return { _n: 10, q: "Factor completely.", ex: ex, c: R, w: choose(cdp(R, [a, b, c]), cands, () => prodC([lin(pick([1, a]), ri(-6, 6) || 1), lin(1, ri(-5, 5) || 1)])), why: "a · c = " + N(ac) + ". " + N(m) + " and " + N(p) + " multiply to " + N(ac) + " and add to " + N(b) + ".", walk: walk };
  }
  function fac11(){
    const u = pick([1, 1, 1, 2, 3]), n = u === 1 ? ri(2, 9) : ri(1, 7);
    if(gcd(u, n) !== 1) throw RETRY;
    const ex = poly([[u * u, 2], [-n * n, 0]]), ux = (u === 1 ? "" : u) + "x", R = bs(u, n) + bs(u, -n);
    const cands = [prodC([lin(u, -n), lin(u, -n)]), prodC([lin(u, n), lin(u, n)]), prodC([lin(u, n * n), lin(u, -n * n)]), prodC([lin(u, n), lin(1, -n)]), prodC([lin(1, n), lin(1, -n)])];
    const t = (c, e) => poly([[c, e]]);
    const walk = [
      [ex, "A square minus a square"],
      [u * u + "x² = " + ux + " · " + ux + " and " + n * n + " = " + n + " · " + n, "Find what is squared in each part", { t: "calc", rows: [[ux + " · " + ux, t(u * u, 2)], [n + " · " + n, N(n * n)]] }],
      [R, "Plus in one bracket, minus in the other", { t: "arrows", a: [ux, N(n)], b: [ux, N(-n)], out: [t(u * u, 2), t(-u * n, 1), t(u * n, 1), N(-n * n)] }]
    ];
    walk[1][0] = (u === 1 ? "x²" : u * u + "x²") + " = " + ux + " · " + ux + " and " + n * n + " = " + n + " · " + n;
    return { _n: 11, q: "Factor completely.", ex: ex, c: R, w: choose(cdp(R, mulP([u, n], [u, -n])), cands, () => prodC([lin(u, ri(-9, 9) || 2), lin(u, ri(-9, 9) || 3)])), why: "A square minus a square: (" + ux + " + " + n + ")(" + ux + " − " + n + ").", walk: walk };
  }
  function fac12(){
    const type = pick(["A1", "A1", "A2", "B1", "B1", "B2"]);
    const hasX = type[1] === "1", isB = type[0] === "B";
    let g, r, n;
    if(!isB){ g = hasX ? pick([1, 2, 3, 3, 4]) : ri(2, 5); r = pick([2, 3, 5, 6, 7, 10]); if(g * r > 30) throw RETRY; }
    else { g = hasX ? pick([1, 2, 3, 4]) : ri(2, 5); n = ri(2, 5); if(g * n * n > 50 || (hasX && n > 4)) throw RETRY; }
    const sq = isB ? n * n : r, e = hasX ? 3 : 2, e2 = hasX ? 1 : 0;
    const ex = poly([[g, e], [-g * sq, e2]]);
    const gs = hasX ? (g === 1 ? "" : g) + "x" : "" + g, gArr = hasX ? [g, 0] : [g];
    const t1 = poly([[g, e]]), t2 = poly([[-g * sq, e2]]), gp = gs.length > 1 ? "(" + gs + ")" : gs;
    const gcfViz = { t: "gcf", g: gs, terms: [t1, t2], parts: ["x²", N(-sq)] };
    const divRows = { t: "calc", rows: [[t1 + " ÷ " + gp, "x²"], [t2 + " ÷ " + gp, N(-sq)]] };
    const gl = hasX ? "3 and 9 share a number, x is in both terms" : "";
    const walk = [[ex, hasX ? "Look for what both terms share" : "Look for a number both terms share"]];
    walk.push([hasX ? "GCF = " + gs : "GCF = " + g, "Pull out the biggest thing both terms share", gcfViz]);
    walk[1][0] = "GCF = " + gs;
    walk.push([t1 + " ÷ " + gp + " = x² and " + t2 + " ÷ " + gp + " = " + N(-sq), "Divide each term by the GCF", divRows]);
    const mk = (s, arr) => cdp(s, arr);
    let R, cands;
    const sqA = [1, 0, -sq], gw = n => mulP(gArr, n);
    if(!isB){
      R = gs + "(x² − " + sq + ")";
      const s = Math.floor(Math.sqrt(sq));
      walk.push([R, "Write the GCF out front, the rest inside", { t: "arrows", a: [gs], b: ["x²", N(-sq)], out: [t1, t2] }]);
      walk.push([R + ": " + sq + " is not a perfect square", "Check what is left: it cannot factor", { t: "calc", rows: [[s + " · " + s, "" + s * s], [(s + 1) + " · " + (s + 1), "" + (s + 1) * (s + 1)]] }]);
      cands = [mk(gs + "(x² − " + g * sq + ")", gw([1, 0, -g * sq])), mk(gs + "(x² + " + sq + ")", gw([1, 0, sq])), mk(gs + "(x − " + sq + ")", gw([1, -sq])), mk(sq + (hasX ? "x" : "") + "(x² − " + g + ")", mulP(hasX ? [sq, 0] : [sq], [1, 0, -g])), hasX ? mk("x(" + g + "x² − " + sq + ")", mulP([1, 0], [g, 0, -sq])) : null];
      cands.push(mk(gs + "(x − " + sq + ")(x + " + sq + ")", gw([1, 0, -sq * sq])));
    } else {
      R = gs + "(x + " + n + ")(x − " + n + ")";
      walk.push([gs + "(x² − " + sq + ")", "Write the GCF out front, the rest inside", { t: "arrows", a: [gs], b: ["x²", N(-sq)], out: [t1, t2] }]);
      walk.push([gs + "(x² − " + sq + ") = " + R, "x² − " + sq + " is a square minus a square", { t: "arrows", a: ["x", N(n)], b: ["x", N(-n)], out: ["x²", N(-n) + "x", N(n) + "x", N(-sq)] }]);
      cands = [mk(gs + "(x − " + n + ")²", gw(mulP([1, -n], [1, -n]))), mk(gs + "(x + " + n + ")²", gw(mulP([1, n], [1, n]))), mk(gs + "(x + " + sq + ")(x − " + sq + ")", gw([1, 0, -sq * sq])), mk((hasX ? "" : "") + (hasX ? (g === 1 ? "" : g) : g) + "(x + " + n + ")(x − " + n + ")", mulP(hasX ? [g] : [g], [1, 0, -sq])), mk("(x + " + n + ")(x − " + n + ")", sqA)];
      if(hasX) cands[3] = mk((g === 1 ? "" : g) + "(x + " + n + ")(x − " + n + ")", mulP([g], [1, 0, -sq]));
      if(!hasX) cands[3] = mk("(x + " + n + ")(x − " + n + ")", sqA);
    }
    const key = trim(mulP(gArr.length === 2 ? gArr : gArr, sqA)).join(",");
    void gl;
    return { _n: 12, q: "Factor completely.", ex: ex, c: R, w: choose(cd(R, key), cands, () => mk(gs + "(x² − " + ri(2, 12) + ")", gw([1, 0, -ri(2, 12)]))), why: isB ? "Pull out " + gs + ", then x² − " + sq + " is a square minus a square." : "Pull out " + gs + ". What is left, x² − " + sq + ", does not factor.", walk: walk };
  }
  G.ffac = function(){
    return build(function(){
      const n = pick([9, 10, 11, 12]);
      return n === 9 ? fac9() : n === 10 ? fac10() : n === 11 ? fac11() : fac12();
    });
  };

  // ================= fqsol (#13-16) =================
  const rootCd = (nu, de) => ({ v: nu / de, s: frs(nu, de) });
  function setCd(r1, r2){
    const a = [r1, r2].sort((p, q) => p.v - q.v);
    return cd("x = " + a[0].s + " or x = " + a[1].s, a.map(r => r.v.toFixed(6)).join("|"));
  }
  function qs13(){
    const u0 = nzr(-8, 8), v0 = nzr(-8, 8);
    if(u0 === v0 || u0 === -v0 || Math.abs(u0 * v0) > 40) throw RETRY;
    const u = Math.min(u0, v0), v = Math.max(u0, v0), b = u + v, c = u * v, moved = Math.random() < 0.7, Rt = -c;
    const lhs = poly([[1, 2], [b, 1]]), zero = poly([[1, 2], [b, 1], [c, 0]]) + " = 0", ex = moved ? lhs + " = " + N(Rt) : zero;
    const r1 = -u, r2 = -v, ans = setCd(rootCd(r1, 1), rootCd(r2, 1));
    const S = (p, q) => setCd(rootCd(p, 1), rootCd(q, 1));
    const cands = [S(u, v), S(-u, v), S(u, -v), S(r1 + 1, r2 - 1)];
    if(moved) cands.push(S(Rt, Rt - b), S(0, -b));
    const br = "(x" + SG(u) + ")(x" + SG(v) + ")";
    const walk = [[ex, moved ? "The equation; the right side is not 0" : "The equation is already equal to 0"]];
    if(moved) walk.push([zero, (Rt > 0 ? "Subtract " : "Add ") + Math.abs(Rt) + " on both sides", { t: "both", l: lhs, r: N(Rt), op: (Rt > 0 ? "− " : "+ ") + Math.abs(Rt), l2: poly([[1, 2], [b, 1], [c, 0]]), r2: "0" }]);
    walk.push([N(u) + " · " + PN(v) + " = " + N(c) + " and " + N(u) + " + " + PN(v) + " = " + N(b), "Two numbers: multiply to c, add to b", xViz(c, b, u, v, "c", "b", xtries(c, b, [u, v]))]);
    walk.push([br + " = 0", "Each number goes in a bracket with x", { t: "arrows", a: ["x", N(u)], b: ["x", N(v)], out: ["x²", cx(v) + "x", cx(u) + "x", N(c)] }]);
    walk.push(["x" + SG(u) + " = 0 or x" + SG(v) + " = 0", "One of the brackets must equal 0", { t: "split", from: br + " = 0", l: ["x" + SG(u) + " = 0", "x = " + N(r1)], r: ["x" + SG(v) + " = 0", "x = " + N(r2)] }]);
    walk.push([ans.s, "Solve each one. Both work in the equation", { t: "check", rows: [r1, r2].map(z => ({ x: N(z), l: "(" + N(z) + ")²" + (b < 0 ? " − " : " + ") + (Math.abs(b) === 1 ? "" : Math.abs(b)) + "(" + N(z) + ")" + (moved ? "" : SG(c)) + " = " + (moved ? N(Rt) : "0"), r: moved ? N(Rt) : "0", ok: 1 })) }]);
    return { _n: 13, q: "Solve by factoring.", ex: ex, c: ans.s, w: choose(ans, cands, () => S(ri(-9, 9), ri(-9, 9))), why: "Get 0 on one side, factor, and set each bracket to 0.", walk: walk };
  }
  function qs14(){
    const a = pick([2, 2, 2, 3, 3, 5]), p = nzr(-6, 6), q = nzr(-5, 5);
    if(gcd(a, p) !== 1 || Math.abs(a * p * q) > 45 || a * q + p === 0) throw RETRY;
    const m = a * q, b = m + p, c = p * q, ac = a * c;
    const ex = poly([[a, 2], [b, 1], [c, 0]]) + " = 0", ax = a + "x", br = "(x" + SG(q) + ")";
    const ans = setCd(rootCd(-p, a), rootCd(-q, 1)), S = (r1, r2) => setCd(r1, r2);
    const cands = [S(rootCd(p, a), rootCd(q, 1)), S(rootCd(-p, 1), rootCd(-q, 1)), S(rootCd(p, a), rootCd(-q, 1)), S(rootCd(-p, a), rootCd(q, 1)), S(rootCd(-a, p), rootCd(-q, 1))];
    const g1 = poly([[a, 2], [m, 1]]), g2 = poly([[p, 1], [c, 0]]), prod = bs(a, p) + bs(1, q);
    const walk = [
      [ex, "The equation is already equal to 0"],
      ["a · c = " + a + " · " + PN(c) + " = " + N(ac), "Multiply a and c", { t: "calc", rows: [[a + " · " + PN(c), N(ac)]] }],
      [N(m) + " · " + PN(p) + " = " + N(ac) + " and " + N(m) + " + " + PN(p) + " = " + N(b), "Two numbers: multiply to a · c, add to b", xViz(ac, b, m, p, "a · c", "b", xtries(ac, b, [m, p]))],
      [poly([[a, 2], [m, 1], [p, 1], [c, 0]]) + " = 0", "Split the middle term using the X numbers", { t: "like", rows: [{ terms: [cx(m) + "x", cx(p) + "x"], sum: cx(b) + "x" }] }],
      [ax + br + (p < 0 ? " " + M + " " : " + ") + (Math.abs(p) === 1 ? "" : Math.abs(p)) + br + " = 0", "Take out what each pair shares", { t: "groups", g: [{ from: g1, f: ax }, { from: g2, f: p === 1 ? "1" : p === -1 ? "−1" : N(p) }], inside: br, out: prod }],
      [ax + SG(p) + " = 0 or x" + SG(q) + " = 0", "Each bracket can be 0", { t: "split", from: prod + " = 0", l: [ax + SG(p) + " = 0", "x = " + frs(-p, a)], r: ["x" + SG(q) + " = 0", "x = " + N(-q)] }],
      [ans.s, "Solve each: " + ax + " = " + N(-p) + ", so x = " + frs(-p, a), { t: "both", l: ax, r: N(-p), op: "÷ " + a, l2: "x", r2: frs(-p, a) }]
    ];
    return { _n: 14, q: "Solve by factoring.", ex: ex, c: ans.s, w: choose(ans, cands, () => S(rootCd(ri(-6, 6), pick([1, a])), rootCd(ri(-5, 5), 1))), why: "Factor with the X, then set each bracket to 0.", walk: walk };
  }
  function qs15(){
    const a = ri(2, 5), irr = Math.random() < 0.25;
    let r, s;
    if(irr){ s = pick([2, 3, 5, 6, 7, 10]); } else { r = ri(2, 7); s = r * r; }
    const Nn = a * s; if(Nn > 100) throw RETRY;
    const ex = a + "x² " + M + " " + Nn + " = 0", ans = irr ? "x = ±√" + s : "x = ±" + r;
    const v1 = irr ? Math.sqrt(s) : r, pm = (txt, v) => cd(txt, "±" + v.toFixed(6)), one = (txt, v) => cd(txt, v.toFixed(6));
    const cands = irr ? [one("x = √" + s, v1), one("x = " + M + "√" + s, -v1), pm("x = ±" + s, s), pm("x = ±√" + Nn, Math.sqrt(Nn))] : [one("x = " + r, r), one("x = " + M + r, -r), pm("x = ±" + s, s), pm("x = ±√" + Nn, Math.sqrt(Nn))];
    const walk = [
      [ex, "Get x² alone, then use a square root"],
      [a + "x² = " + Nn, "Add " + Nn + " to both sides", { t: "both", l: a + "x² " + M + " " + Nn, r: "0", op: "+ " + Nn, l2: a + "x²", r2: "" + Nn }],
      ["x² = " + s, "Divide both sides by " + a, { t: "both", l: a + "x²", r: "" + Nn, op: "÷ " + a, l2: "x²", r2: "" + s }],
      ["x = ±√" + s, irr ? "Square root both sides: plus or minus" : "Square root both sides: plus or minus", { t: "both", l: "x²", r: "" + s, op: "√", l2: "x", r2: "±√" + s }]
    ];
    if(!irr) walk.push([ans, "√" + s + " = " + r + ", because " + r + " · " + r + " = " + s, { t: "calc", rows: [[r + " · " + r, "" + s]] }]);
    return { _n: 15, q: "Solve using square roots.", ex: ex, c: ans, w: choose(pm(ans, v1), cands, () => { const q = ri(2, 14); return pm("x = ±" + q, q); }), why: "Get x² alone, then take the square root of both sides: plus or minus.", walk: walk };
  }
  function qs16(){
    const h = nzr(-6, 6), s = pick([2, 3, 5, 6, 7, 10, 11]);
    const ex = "(" + inner(h) + ")² = " + s, R = "x = " + N(h) + " ± √" + s;
    const cands = ["x = " + N(-h) + " ± √" + s, "x = ±√" + s, "x = " + N(h) + " ± " + s, "x = " + N(h) + " + √" + s, "x = " + N(-h) + " ± " + s, "x = " + N(-h) + " − √" + s];
    const walk = [
      [ex, "The squared bracket is already alone"],
      [inner(h) + " = ±√" + s, "Square root both sides: plus or minus", { t: "both", l: "(" + inner(h) + ")²", r: "" + s, op: "√", l2: inner(h), r2: "±√" + s }],
      [R, (h > 0 ? "Add " : "Subtract ") + Math.abs(h) + " on both sides", { t: "both", l: inner(h), r: "±√" + s, op: (h > 0 ? "+ " : "− ") + Math.abs(h), l2: "x", r2: N(h) + " ± √" + s }]
    ];
    return { _n: 16, q: "Solve using square roots.", ex: ex, c: R, w: choose(cd(R), cands.map(t => cd(t)), () => cd("x = " + N(ri(-6, 6)) + " ± √" + ri(2, 11))), why: "Square root both sides (plus or minus), then move the number across.", walk: walk };
  }
  G.fqsol = function(){
    return build(function(){
      const n = pick([13, 14, 15, 16]);
      return n === 13 ? qs13() : n === 14 ? qs14() : n === 15 ? qs15() : qs16();
    });
  };

  // ================= fzero (#45, #46) =================
  function zl(list){ return list.map(N).join(", "); }
  function z45(){
    const yes = Math.random() < 0.5, nz = ri(2, 3), u = shuf([-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6]).slice(0, nz);
    const touch = u[0], cross = (yes ? u.slice(1) : u).slice().sort((p, q) => p - q);
    const xs = r => "x = " + N(r), la = l => l.length < 3 ? l.join(" and ") : l.slice(0, -1).join(", ") + " and " + l[l.length - 1];
    const zs = (yes ? [[touch, 2]] : []).concat(cross.map(r => [r, 1])).sort((p, q) => p[0] - q[0]);
    const exd = (cross.length ? "Crosses the x-axis at " + la(cross.map(xs)) + "." : "") + (yes ? " Touches the x-axis at " + xs(touch) + " and turns." : " It never touches and turns.");
    const ex = exd.trim(), all = zs.map(z => z[0]);
    const R = yes ? "Yes, " + xs(touch) + " is repeated" : "No repeated real solution";
    const cands = yes ? ["No repeated real solution"].concat(cross.map(r => "Yes, " + xs(r) + " is repeated"), touch !== 0 ? ["Yes, " + xs(-touch) + " is repeated"] : []) : all.map(r => "Yes, " + xs(r) + " is repeated");
    const fullViz = { t: "graph", zeros: zs, lead: 1 };
    const walk = [[ex, "Look where it meets the x-axis"]];
    if(yes){
      walk.push(["Crosses at " + la(cross.map(xs)), "A crossing shows a factor used once", fullViz]);
      walk.push(["Touches at " + xs(touch) + " and turns", "A bounce shows a squared factor", fullViz]);
      walk.push([R, "Bounce means a repeated zero", fullViz]);
    } else {
      walk.push(["Crosses at " + la(cross.map(xs)), "Every zero is a crossing, used once", fullViz]);
      walk.push([R, "No bounce, so nothing is repeated", fullViz]);
    }
    return { _n: 45, q: "Read the graph description. Does f(x) = 0 have a repeated real solution?", ex: ex, c: R, w: choose(cd(R), cands.map(t => cd(t)), () => cd("Yes, " + xs(ri(-9, 9)) + " is repeated")), why: yes ? "The graph bounces at " + xs(touch) + ", so that zero is repeated." : "The graph only crosses, so no zero is repeated.", walk: walk, words: 1, _zs: zs };
  }
  function z46(){
    const m = pick([2, 2, 1]), u0 = nzr(-7, 7), v0 = nzr(-7, 7);
    if(u0 === v0 || u0 === -v0 || Math.abs(u0 * v0) > 40) throw RETRY;
    const r1 = Math.min(u0, v0), r2 = Math.max(u0, v0), b = -(r1 + r2), c = r1 * r2, nm = pick(["h", "h", "f", "g"]);
    const ex = nm + "(x) = " + poly([[1, 2 + m], [b, 1 + m], [c, m]]);
    const gs = m === 2 ? "x²" : "x", T = e => poly([[1, e]]);
    const terms = [poly([[1, 2 + m]]), poly([[b, 1 + m]]), poly([[c, m]])], parts = ["x²", cx(b) + "x", N(c)];
    const zsorted = [r1, r2, 0].sort((p, q) => p - q);
    const lab = list => list.map(z => N(z) + (z === 0 && m === 2 ? " (repeated)" : "")).join(", ");
    const R = lab(zsorted) + (m === 1 ? " (none repeated)" : "");
    const wr = [];
    wr.push(zl([r1, r2].sort((p, q) => p - q)));
    wr.push(lab([-r1, -r2, 0].sort((p, q) => p - q)) + (m === 1 ? " (none repeated)" : ""));
    wr.push(lab([-r1, r2, 0].sort((p, q) => p - q)) + (m === 1 ? " (none repeated)" : ""));
    wr.push(m === 2 ? zl(zsorted) + " (none repeated)" : zsorted.map(z => N(z) + (z === 0 ? " (repeated)" : "")).join(", "));
    wr.push(zsorted.map((z, i) => N(z) + (z === r2 ? " (repeated)" : "")).join(", ") + (m === 1 ? "" : ""));
    const f1 = "x" + SG(-r1), f2 = "x" + SG(-r2), br = "(" + f1 + ")(" + f2 + ")";
    const zs = [[0, m], [r1, 1], [r2, 1]].sort((p, q) => p[0] - q[0]), zv = { t: "graph", zeros: zs, lead: 1 };
    const walk = [
      [ex, m === 2 ? "Every term has x² in it" : "Every term has an x in it"],
      [nm + "(x) = " + gs + "(x² " + (b < 0 ? M : "+") + " " + (Math.abs(b) === 1 ? "" : Math.abs(b)) + "x " + (c < 0 ? M : "+") + " " + Math.abs(c) + ")", "Pull out the GCF " + gs, { t: "gcf", g: gs, terms: terms, parts: parts }],
      [N(-r1) + " · " + PN(-r2) + " = " + N(c) + " and " + N(-r1) + " + " + PN(-r2) + " = " + N(b), "Two numbers: multiply to c, add to b", xViz(c, b, -r1, -r2, "c", "b", xtries(c, b, [-r1, -r2]))],
      [nm + "(x) = " + gs + br, "Each number goes in a bracket with x", { t: "arrows", a: ["x", N(-r1)], b: ["x", N(-r2)], out: ["x²", cx(-r2) + "x", cx(-r1) + "x", N(c)] }],
      [gs + " = 0 or " + f1 + " = 0 or " + f2 + " = 0", "Set each factor equal to 0", { t: "split", from: gs + br + " = 0", l: [gs + " = 0", "x = 0"], m: [f1 + " = 0", "x = " + N(r1)], r: [f2 + " = 0", "x = " + N(r2)] }],
      [R, m === 2 ? "x² is squared, so 0 is repeated" : "Each factor appears once, so none repeat", zv]
    ];
    void T;
    return { _n: 46, q: "Find the zeros by factoring. Say which one is repeated.", ex: ex, c: R, w: choose(cd(R), wr.map(t => cd(t)), () => cd(lab([ri(-8, 8), ri(-8, 8), 0].sort((p, q) => p - q)) + (m === 1 ? " (none repeated)" : ""))), why: m === 2 ? "x² is a factor, so 0 is a repeated zero." : "Pull out x, then factor. No factor repeats.", walk: walk };
  }
  G.fzero = function(){
    return build(function(){ return pick([45, 46]) === 45 ? z45() : z46(); });
  };

  Object.assign((typeof window !== "undefined" ? (window.RRSheet = window.RRSheet || {}) : {}), G);
  if(typeof module !== "undefined") module.exports = G;
})();
