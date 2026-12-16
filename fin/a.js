(function(){
  // Unit A: parent functions, vertex and axis, transformations.
  const FA_SUP = ["", "", "²", "³", "⁴", "⁵"];
  function fa_ri(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }
  function fa_pick(a){ return a[Math.floor(Math.random() * a.length)]; }
  function fa_shuf(a){ a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function fa_n(v){ return v < 0 ? "−" + (-v) : "" + v; }
  function fa_pp(v){ return v < 0 ? "(" + fa_n(v) + ")" : "" + v; }
  function fa_sg(v){ return v < 0 ? " − " + (-v) : " + " + v; }
  function fa_w(c, cands, fill){ const out = []; cands.concat(fill || []).forEach(s => { if (out.length < 3 && s !== c && out.indexOf(s) < 0) out.push(s); }); return out; }
  function fa_cap(s){ return s.charAt(0).toUpperCase() + s.slice(1); }
  function fa_astr(a){ return a === 1 ? "" : a === -1 ? "−" : a === 0.5 ? "½" : a === -0.5 ? "−½" : fa_n(a); }
  function fa_poly(cs){
    let s = "";
    for (let d = cs.length - 1; d >= 0; d--){
      const c = cs[d]; if (!c) continue;
      const m = Math.abs(c);
      const term = d === 0 ? "" + m : (m === 1 ? "" : "" + m) + "x" + (d > 1 ? FA_SUP[d] : "");
      if (s === "") s = (c < 0 ? "−" : "") + term; else s += (c < 0 ? " − " : " + ") + term;
    }
    return s || "0";
  }
  function fa_pe(cs, x){ let v = 0; for (let d = 0; d < cs.length; d++) v += (cs[d] || 0) * Math.pow(x, d); return v; }

  // ---------- parent functions ----------
  const FA_PAR = [
    { k: "lin", eq: "f(x) = x", nm: "Linear", sh: "Straight line through the origin", f: x => x, w: x => fa_n(x), pr: "abs", dr: 0 },
    { k: "quad", eq: "f(x) = x²", nm: "Quadratic", sh: "U-shaped parabola with its bottom at (0, 0)", f: x => x * x, w: x => fa_pp(x) + "²", pr: "abs", dr: 1 },
    { k: "abs", eq: "f(x) = |x|", nm: "Absolute value", sh: "V shape with its point at (0, 0)", f: Math.abs, w: x => "|" + fa_n(x) + "|", pr: "quad", dr: 1 },
    { k: "sqrt", eq: "f(x) = √x", nm: "Square root", sh: "Half of a sideways parabola starting at (0, 0)", f: x => x >= 0 ? Math.sqrt(x) : NaN, w: x => "√" + x, pr: "cbrt", dr: 2 },
    { k: "cub", eq: "f(x) = x³", nm: "Cubic", sh: "S-shaped curve, flat at (0, 0), through (1, 1) and (−1, −1)", f: x => x * x * x, w: x => fa_pp(x) + "³", pr: "cbrt", dr: 0 },
    { k: "cbrt", eq: "f(x) = ∛x", nm: "Cube root", sh: "Sideways S, steep at (0, 0), through (1, 1) and (−1, −1)", f: Math.cbrt, w: x => "∛(" + fa_n(x) + ")", pr: "cub", dr: 0 }
  ];
  const FA_BY = {}; FA_PAR.forEach(p => FA_BY[p.k] = p);
  const FA_DRS = ["Domain: all real numbers; Range: all real numbers", "Domain: all real numbers; Range: y ≥ 0", "Domain: x ≥ 0; Range: y ≥ 0", "Domain: x ≥ 0; Range: all real numbers"];
  const FA_PTS = {
    lin: [[-2, -2], [-3, -3], [-4, -4], [-5, -5]],
    quad: [[3, 9], [-3, 9], [-2, 4], [4, 16]],
    abs: [[-3, 3], [-5, 5], [-4, 4], [-6, 6]],
    sqrt: [[4, 2], [9, 3], [16, 4], [25, 5]],
    cub: [[2, 8], [-2, -8], [3, 27], [-3, -27]],
    cbrt: [[8, 2], [-8, -2], [27, 3], [-27, -3]]
  };
  function fa_others(P){ return [FA_BY[P.pr]].concat(fa_shuf(FA_PAR.filter(o => o !== P && o.k !== P.pr))); }

  function fa_genPar(tier){
    const vs = tier === 0 ? ["e2n", "n2e"] : tier === 1 ? ["n2s", "s2n", "e2s"] : ["dr", "thru", "dr", "e2s", "s2n"];
    const v = fa_pick(vs), P = fa_pick(FA_PAR), O = fa_others(P);
    const base = { _k: P.k, _v: v };
    const shapeWalk = [[P.eq, "Start with the equation"], [P.nm + " parent function", "Name it from its power or root"], [P.sh, "This is its graph shape"]];
    if (v === "e2n") return Object.assign(base, { q: "Name this parent function", ex: P.eq, c: P.nm, w: O.slice(0, 3).map(o => o.nm), words: 1, why: P.eq.slice(7) + " is the " + P.nm.toLowerCase() + " parent function.", walk: shapeWalk });
    if (v === "n2e") return Object.assign(base, { q: "Which equation is the " + P.nm.toLowerCase() + " parent function?", ex: P.nm, c: P.eq, w: O.slice(0, 3).map(o => o.eq), why: "The " + P.nm.toLowerCase() + " parent is " + P.eq + ".", walk: [[P.nm, "Start with the name"], [P.eq, "Match it to its equation"], [P.sh, "Check it against its graph shape"]] });
    if (v === "n2s") return Object.assign(base, { q: "Which shape is the graph of the " + P.nm.toLowerCase() + " parent function?", ex: P.nm + ": " + P.eq, c: P.sh, w: O.slice(0, 3).map(o => o.sh), words: 1, why: P.nm + " looks like this: " + P.sh.toLowerCase() + ".", walk: shapeWalk });
    if (v === "s2n") return Object.assign(base, { q: "Which parent function has this graph?", ex: P.sh, c: P.nm, w: O.slice(0, 3).map(o => o.nm), words: 1, why: P.sh + " is the " + P.nm.toLowerCase() + " parent.", walk: [[P.sh, "Read the shape"], [P.eq, "Match it to an equation"], [P.nm, "Name it"]] });
    if (v === "e2s") return Object.assign(base, { q: "Which shape is the graph of this parent function?", ex: P.eq, c: P.sh, w: O.slice(0, 3).map(o => o.sh), words: 1, why: P.eq.slice(7) + " graphs as: " + P.sh.toLowerCase() + ".", walk: shapeWalk });
    if (v === "dr") {
      const c = FA_DRS[P.dr];
      return Object.assign(base, { q: "Find the domain and range of the parent function", ex: P.eq, c, w: FA_DRS.filter(s => s !== c), words: 1, why: P.nm + ": " + c.toLowerCase().replace("domain", "domain").replace("range", "range") + ".",
        walk: [[P.eq, "Start with the parent"], [P.dr === 2 || P.dr === 3 ? "Square root needs x ≥ 0" : "Any x works", "Check which x values are allowed"], [P.dr === 0 ? "Outputs reach every number" : "Outputs are never negative", "Check which y values come out"], [c, "Write both"]] });
    }
    // thru: which parent passes through a point
    const pt = fa_pick(FA_PTS[P.k]), ps = "(" + fa_n(pt[0]) + ", " + fa_n(pt[1]) + ")";
    const bad = O.filter(o => { const y = o.f(pt[0]); return !(Math.abs(y - pt[1]) < 1e-9); });
    return Object.assign(base, { q: "Which parent function passes through " + ps + "?", ex: ps, _pt: pt, c: P.eq, w: bad.slice(0, 3).map(o => o.eq), why: P.w(pt[0]) + " = " + fa_n(pt[1]) + ", so " + ps + " is on " + P.eq.slice(7) + ".",
      walk: [[ps, "Plug x into each parent"], [P.w(pt[0]) + " = " + fa_n(pt[1]), "Only one parent gives this y"], [P.eq, "That parent has the point"]] });
  }

  // ---------- vertex and axis ----------
  function fa_vf(a, h, k){ return fa_astr(a) + "(x" + (h < 0 ? " + " + (-h) : " − " + h) + ")²" + (k ? fa_sg(k) : ""); }
  function fa_vs(x, y){ return "(" + fa_n(x) + ", " + fa_n(y) + ")"; }
  function fa_genVert(tier){
    const form = tier === 0 ? "v" : tier === 1 ? fa_pick(["v", "s"]) : fa_pick(["v", "s", "s", "s"]);
    const ask = tier === 2 ? fa_pick(["vtx", "axis", "both"]) : fa_pick(["vtx", "axis"]);
    let a, h, k;
    if (form === "v") { a = tier === 0 ? 1 : fa_pick([2, 3, -1, -2, -3]); h = fa_pick([-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]); k = fa_pick([-7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8]); }
    else { a = tier === 1 ? 1 : fa_pick([-1, 2, -2]); h = fa_pick([-3, -2, -1, 1, 2, 3]); k = fa_pick([-4, -3, -2, -1, 0, 0, 1, 2, 3, 4]); }
    const b = -2 * a * h, c = a * h * h + k;
    const g = x => a * x * x + b * x + c;
    const ex = "g(x) = " + (form === "v" ? fa_vf(a, h, k) : fa_poly([c, b, a]));
    const V = fa_vs(h, k), A = "x = " + fa_n(h);
    let wv;
    if (form === "v") wv = [[-h, k], [h, -k], [-h, -k], [k, h], [h, a * k]];
    else wv = [[-h, g(-h)], [h, c], [2 * h, g(2 * h)], [-h, c], [h, -k], [-h, k]];
    const wvs = wv.filter(p => !(p[0] === h && p[1] === k));
    const vstr = wvs.map(p => fa_vs(p[0], p[1]));
    const vfill = [fa_vs(h, k + 1), fa_vs(h + 1, k), fa_vs(h, k - 1)];
    const wa = form === "v" ? ["x = " + fa_n(-h), "x = " + fa_n(k), "y = " + fa_n(k), "y = " + fa_n(h)] : ["x = " + fa_n(-h), "x = " + fa_n(2 * h), "y = " + fa_n(k), "x = " + fa_n(c)];
    const afill = ["x = " + fa_n(h + 1), "x = " + fa_n(h - 1), "x = " + fa_n(h + 2)];
    const wk = form === "v"
      ? [[ex, "Vertex form is a(x − h)² + k"], ["x " + (h < 0 ? "+ " + (-h) : "− " + h) + " → h = " + fa_n(h), "Flip the sign inside to get h"], ["k = " + fa_n(k), "k is the number added at the end"]]
      : [[ex, "Standard form: a = " + fa_n(a) + ", b = " + fa_n(b)], ["x = −b/(2a) = −" + fa_pp(b) + "/(2·" + fa_pp(a) + ") = " + fa_n(h), "Axis of symmetry"], ["g(" + fa_n(h) + ") = " + fa_n(g(h)), "Plug x back in for y"]];
    const o = { _form: form, _ask: ask, _a: a, _h: h, _k: k };
    if (ask === "vtx") { wk.push([V, "The vertex is (h, k)"]); return Object.assign(o, { q: "Find the vertex of the graph", ex, c: V, w: fa_w(V, vstr, vfill), why: "The vertex is " + V + ".", walk: wk }); }
    if (ask === "axis") { wk.push([A, "The axis goes through the vertex x"]); return Object.assign(o, { q: "Find the axis of symmetry", ex, c: A, w: fa_w(A, wa, afill), why: "The axis is the vertical line through the vertex: " + A + ".", walk: wk }); }
    const c2 = "Vertex " + V + "; axis " + A;
    const w1 = wvs.length ? "Vertex " + fa_vs(wvs[0][0], wvs[0][1]) + "; axis x = " + fa_n(wvs[0][0]) : "Vertex " + fa_vs(h + 1, k) + "; axis x = " + fa_n(h + 1);
    const w2 = "Vertex " + V + "; axis " + (wa[0] !== A ? wa[0] : afill[0]);
    const w3 = "Vertex " + (wvs.length > 1 ? fa_vs(wvs[1][0], wvs[1][1]) : fa_vs(h, k + 1)) + "; axis " + A;
    wk.push([c2, "Vertex and axis together"]);
    return Object.assign(o, { q: "Find the vertex and the axis of symmetry", ex, c: c2, w: fa_w(c2, [w1, w2, w3], ["Vertex " + fa_vs(h, k + 2) + "; axis " + A, "Vertex " + V + "; axis x = " + fa_n(h + 3)]), words: 1, why: "Vertex " + V + ", and the axis is x = " + fa_n(h) + ".", walk: wk });
  }

  // ---------- transformations ----------
  const FA_PF = { lin: x => x, quad: x => x * x, abs: Math.abs };
  function fa_inner(h){ return h === 0 ? "x" : "x" + (h > 0 ? " − " + h : " + " + (-h)); }
  function fa_core(P, h){
    if (P === "quad") return h === 0 ? "x²" : "(" + fa_inner(h) + ")²";
    if (P === "abs") return "|" + fa_inner(h) + "|";
    return h === 0 ? "x" : "(" + fa_inner(h) + ")";
  }
  function fa_gs(P, a, h, k, nm){
    let core = fa_core(P, h);
    if (P === "lin" && a === 1 && k === 0 && h !== 0) core = fa_inner(h);
    return (nm || "g") + "(x) = " + fa_astr(a) + core + (k ? fa_sg(k) : "");
  }
  function fa_ev(P, s, x){ return s.a * FA_PF[P]((s.ry ? -1 : 1) * (x - s.h)) + s.k; }
  function fa_same(P, r, s){ for (let x = -3.5; x <= 3.5; x += 0.5) if (Math.abs(fa_ev(P, r, x) - fa_ev(P, s, x)) > 1e-9) return false; return true; }
  function fa_desc(s){
    const parts = [];
    if (s.ry) parts.push("reflect over the y-axis");
    if (s.a < 0) parts.push("reflect over the x-axis");
    const m = Math.abs(s.a);
    if (m > 1) parts.push("vertical stretch by " + m); else if (m < 1) parts.push("vertical shrink by 1/" + Math.round(1 / m));
    const tr = [];
    if (s.h) tr.push(Math.abs(s.h) + (s.h > 0 ? " right" : " left"));
    if (s.k) tr.push(Math.abs(s.k) + (s.k > 0 ? " up" : " down"));
    if (tr.length) parts.push("translate " + tr.join(" and "));
    return parts.length ? fa_cap(parts.join(", ")) : "No change";
  }
  function fa_cond(s){
    const parts = [];
    if (s.a < 0) parts.push("reflected over the x-axis");
    const m = Math.abs(s.a);
    if (m > 1) parts.push("stretched vertically by " + m);
    const tr = [];
    if (s.h) tr.push((s.h > 0 ? "right " : "left ") + Math.abs(s.h));
    if (s.k) tr.push((s.k > 0 ? "up " : "down ") + Math.abs(s.k));
    if (tr.length) parts.push("shifted " + tr.join(" and "));
    return parts.length === 1 ? parts[0] : parts.length === 2 ? parts[0] + " and " + parts[1] : parts[0] + ", " + parts[1] + ", and " + parts[2];
  }
  function fa_alts(r, intOnly){
    const F = [], S = [];
    const f = o => F.push(Object.assign({}, r, o)), s = o => S.push(Object.assign({}, r, o));
    if (r.h) f({ h: -r.h });
    if (r.k) f({ k: -r.k });
    if (r.h !== r.k && (r.h || r.k)) f({ h: r.k, k: r.h });
    if (!intOnly && Math.abs(r.a) !== 1) f({ a: (r.a < 0 ? -1 : 1) / Math.abs(r.a) });
    if (!intOnly && r.a < 0) f({ a: -r.a, ry: true });
    s({ a: -r.a });
    s({ a: Math.abs(r.a) === 1 ? r.a * 2 : (r.a < 0 ? -1 : 1) });
    if (!r.h) { s({ h: 2 }); s({ h: -3 }); }
    if (!r.k) { s({ k: 2 }); s({ k: -3 }); }
    return { first: F, second: S };
  }
  function fa_pickAlts(P, r, intOnly, fmt){
    const al = fa_alts(r, intOnly), right = fmt(r), out = [], seen = [right];
    const tryit = s => { const d = fmt(s); if (out.length < 3 && seen.indexOf(d) < 0 && !fa_same(P, r, s)) { seen.push(d); out.push(d); } };
    fa_shuf(al.first).concat(fa_shuf(al.second)).forEach(tryit);
    let guard = 0;
    while (out.length < 3 && guard++ < 300) tryit(Object.assign({}, r, { h: fa_ri(-5, 5), k: fa_ri(-5, 5), a: fa_pick(intOnly ? [-3, -2, -1, 1, 2, 3] : [-2, -1, 1, 2]) }));
    return out;
  }
  function fa_state(tier, intOnly){
    const nm = tier === 0 ? 1 : tier === 1 ? 2 : (Math.random() < 0.7 ? 3 : 4);
    const mv = fa_shuf(["r", "s", "h", "k"]).slice(0, nm);
    let a = 1, h = 0, k = 0;
    if (mv.indexOf("r") >= 0) a = -1;
    if (mv.indexOf("s") >= 0) a = (a < 0 ? -1 : 1) * (intOnly ? fa_pick([2, 3]) : fa_pick([2, 3, 0.5]));
    if (mv.indexOf("h") >= 0) h = fa_pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
    if (mv.indexOf("k") >= 0) k = fa_pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
    return { a, h, k, ry: false };
  }
  function fa_parts(P, s){
    const w = [];
    w.push(["Parent: " + (P === "quad" ? "x²" : P === "abs" ? "|x|" : "x"), "Start with the parent"]);
    if (s.a < 0) w.push(["a = " + fa_n(s.a) + " is negative", "Negative a reflects over the x-axis"]);
    if (Math.abs(s.a) > 1) w.push(["|a| = " + Math.abs(s.a), "Bigger than 1: vertical stretch"]);
    if (Math.abs(s.a) < 1) w.push(["|a| = 1/" + Math.round(1 / Math.abs(s.a)), "Between 0 and 1: vertical shrink"]);
    if (s.h) w.push(["(" + fa_inner(s.h) + ")", s.h > 0 ? "x minus a number moves right" : "x plus a number moves left"]);
    if (s.k) w.push([(s.k > 0 ? "+ " : "− ") + Math.abs(s.k) + " at the end", s.k > 0 ? "Plus at the end moves up" : "Minus at the end moves down"]);
    return w;
  }

  function fa_genTrans(tier){
    const vs = tier === 0 ? ["desc", "write"] : tier === 1 ? ["desc", "write", "dr", "polyk"] : ["desc", "write", "dr", "ofunc", "polyk", "polya", "polya"];
    const v = fa_pick(vs);
    if (v === "desc") {
      const P = fa_pick(["quad", "abs"]), s = fa_state(tier, false), c = fa_desc(s);
      const walk = fa_parts(P, s); const ex = fa_gs(P, s.a, s.h, s.k);
      walk[0] = [ex, "Compare with the parent " + (P === "quad" ? "x²" : "|x|")]; walk.push([c, "Put the moves together"]);
      return { _v: v, _P: P, _s: s, q: "Describe the transformation of g from the parent f(x) = " + (P === "quad" ? "x²" : "|x|"), ex, c, w: fa_pickAlts(P, s, false, fa_desc), words: 1, why: c + ".", walk };
    }
    if (v === "write") {
      const P = fa_pick(["lin", "quad", "abs"]), s = fa_state(tier, true), c = fa_gs(P, s.a, s.h, s.k);
      const pe = P === "quad" ? "x²" : P === "abs" ? "|x|" : "x";
      const walk = [["f(x) = " + pe, "Start with the parent"]];
      if (s.a !== 1) walk.push([fa_gs(P, s.a, 0, 0), "Multiply by a: reflect or stretch"]);
      if (s.h) walk.push([fa_gs(P, s.a, s.h, 0), s.h > 0 ? "Right " + s.h + ": use x − " + s.h : "Left " + (-s.h) + ": use x + " + (-s.h)]);
      if (s.k) walk.push([c, s.k > 0 ? "Up " + s.k + ": add " + s.k + " at the end" : "Down " + (-s.k) + ": subtract at the end"]);
      else if (walk.length < 2 || walk[walk.length - 1][0] !== c) walk.push([c, "Final rule"]);
      return { _v: v, _P: P, _s: s, q: "Let f(x) = " + pe + ". Write g(x) when g is f " + fa_cond(s), ex: "f(x) = " + pe, c, w: fa_pickAlts(P, s, true, o => fa_gs(P, o.a, o.h, o.k)), why: "Apply each move to the parent: " + c.slice(7) + ".", walk };
    }
    if (v === "dr") {
      const P = fa_pick(["quad", "abs"]);
      const a = tier === 1 ? fa_pick([1, -1]) : fa_pick([2, 3, -1, -2, -3]);
      const h = fa_pick([-4, -3, -2, -1, 1, 2, 3, 4]), k = fa_pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
      const ex = fa_gs(P, a, h, k), dir = a > 0 ? "y ≥ " : "y ≤ ", odir = a > 0 ? "y ≤ " : "y ≥ ";
      const mk = (d, r) => "Domain: " + d + "; Range: " + r;
      const c = mk("all real numbers", dir + fa_n(k));
      const cand = [mk("all real numbers", odir + fa_n(k)), mk("all real numbers", dir + fa_n(-k)), mk("all real numbers", dir + fa_n(h)), mk("x ≥ " + fa_n(h), dir + fa_n(k)), mk("all real numbers", odir + fa_n(-k))];
      return { _v: v, _P: P, _a: a, _h: h, _k: k, q: "State the domain and range of g", ex, c, w: fa_w(c, cand, [mk("all real numbers", dir + fa_n(k + 1)), mk("all real numbers", dir + fa_n(k - 1))]), words: 1, why: "The vertex height is " + fa_n(k) + " and it opens " + (a > 0 ? "up" : "down") + ".",
        walk: [[ex, "Compare with a·parent(x − h) + k"], ["Domain: all real numbers", "Any x can go in"], [(a > 0 ? "a > 0: opens up" : "a < 0: opens down") + ", vertex height " + fa_n(k), a > 0 ? "Positive a: y has a minimum" : "Negative a: y has a maximum"], [c, "Write both"]] };
    }
    if (v === "ofunc") {
      const P = fa_pick(["abs", "quad"]), h0 = fa_pick([-3, -2, -1, 1, 2, 3]), k0 = fa_pick([-4, -3, -2, -1, 1, 2, 3]);
      const a = fa_pick([2, 3, -1, -2, -3]), k = fa_pick([-4, -3, -2, 2, 3, 4, 5]);
      const K = a * k0 + k, fs = fa_gs(P, 1, h0, k0, "f");
      const fmt = o => fa_gs(P, o.a, o.h, o.K);
      const c = fmt({ a, h: h0, K });
      const cands = [{ a, h: h0, K: k0 + k }, { a, h: h0, K: a * k0 - k }, { a, h: h0, K: a * k0 }, { a, h: h0, K: k }, { a: -a, h: h0, K }, { a, h: -h0, K }].filter(o => {
        for (let x = -3.5; x <= 3.5; x += 0.5) if (Math.abs(o.a * FA_PF[P](x - o.h) + o.K - (a * FA_PF[P](x - h0) + K)) > 1e-9) return true; return false; }).map(fmt);
      const sp = { a, h: 0, k: 0 };
      const phrase = fa_cond({ a, h: 0, k });
      const walk = [[fs, "Start with f"], ["" + (a < 0 ? "(" + fa_n(a) + ")" : a) + "·f(x) = " + fa_gs(P, a, h0, a * k0).slice(7), "Multiply every term by " + fa_n(a)], [fa_gs(P, a, h0, a * k0).slice(7) + (k > 0 ? " + " : " − ") + Math.abs(k), "Then " + (k > 0 ? "add " : "subtract ") + Math.abs(k)], [c, "Combine the constants"]];
      return { _v: v, _P: P, _a: a, _h0: h0, _k0: k0, _k: k, q: "Write g(x) when g is f " + phrase + ". " + fs, ex: fs, c, w: fa_w(c, cands, [fa_gs(P, a, h0, K + 1), fa_gs(P, a, h0, K - 1), fa_gs(P, a, h0 + 1, K)]), why: "g(x) = " + fa_astr(a) + "f(x)" + fa_sg(k) + ", and the stretch hits the whole f.", walk };
    }
    // polynomials
    if (v === "polyk") {
      const deg = tier === 1 ? 2 : 3, cs = [];
      do {
        cs.length = 0;
        for (let d = 0; d <= deg; d++) cs[d] = 0;
        cs[deg] = fa_pick([1, 1, 2, -1, 3]);
        for (let d = 0; d < deg; d++) cs[d] = Math.random() < 0.7 ? fa_ri(-6, 7) : 0;
      } while (cs.filter(x => x).length < 3 || !cs[0]);
      const k = fa_pick([-5, -4, -3, -2, 2, 3, 4, 5, 6]);
      const g = cs.slice(); g[0] += k;
      const cand = [];
      const push = arr => { if (arr.some((x, i) => x !== g[i])) cand.push(arr); };
      let t = cs.slice(); t[0] -= k; push(t);
      push(cs.slice());
      t = cs.slice(); t[0] += k; t[1] += k; push(t);
      t = cs.slice(); t[0] += k; t[deg] += k; push(t);
      t = cs.slice(); t[0] += k; t[1] = (t[1] || 0) - k; push(t);
      const c = "g(x) = " + fa_poly(g);
      const wr = cand.map(a2 => "g(x) = " + fa_poly(a2));
      const ex = "g(x) = f(x)" + fa_sg(k);
      const fs = fa_poly(cs);
      return { _v: v, _cs: cs, _k: k, q: "Let f(x) = " + fs + ". Write g(x) = f(x)" + fa_sg(k), ex, c, w: fa_w(c, wr, ["g(x) = " + fa_poly(g.map((x, i) => i === 0 ? x + 1 : x)), "g(x) = " + fa_poly(g.map((x, i) => i === 0 ? x - 1 : x)), "g(x) = " + fa_poly(g.map((x, i) => i === 0 ? x + 2 : x))]), why: "Adding " + fa_n(k) + " changes only the constant term.",
        walk: [["f(x) = " + fs, "Start with f"], [ex, "g adds " + fa_n(k) + " to f"], [fs + " " + (k > 0 ? "+ " : "− ") + Math.abs(k), "Write f, then add " + fa_n(k)], [c, "Combine the constant terms"]] };
    }
    // polya: g(x) = a f(x)
    const a = fa_pick([-0.5, -0.5, 0.5, 2, 3, -1, -2, -3]);
    const half = Math.abs(a) === 0.5;
    let degs = fa_shuf([0, 1, 2, 3, 4, 5]).slice(0, 3).sort((x, y) => y - x);
    const cs = [0, 0, 0, 0, 0, 0];
    degs.forEach(d => { cs[d] = (half ? 2 : 1) * fa_pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]); });
    const g = cs.map(x => x * a);
    const cand = [];
    const push = arr => { if (arr.every(Number.isInteger) && arr.some((x, i) => x !== g[i])) cand.push(arr); };
    degs.forEach(d => push(cs.map((x, i) => i === d ? x : x * a)));
    degs.forEach(d => push(cs.map((x, i) => i === d ? x * a : x)));
    push(cs.map(x => x / a));
    push(cs.slice());
    push(cs.map(x => x * Math.abs(a)));
    push(cs.map(x => x * (a < 0 ? -1 : 1)));
    const c = "g(x) = " + fa_poly(g), fs = fa_poly(cs), ex = "g(x) = " + fa_astr(a) + "f(x)";
    const walk = [["f(x) = " + fs, "Start with f"], [ex, "Multiply EVERY term by " + fa_astr(a || 1).replace(/^$/, "1")]];
    degs.forEach(d => { const t0 = fa_poly(cs.map((x, i) => i === d ? x : 0)), t1 = fa_poly(g.map((x, i) => i === d ? x : 0)); walk.push(["(" + fa_astr(a) + ")(" + t0 + ") = " + t1, "Multiply this term"]); });
    walk.push([c, "Put the terms together"]);
    return { _v: v, _cs: cs, _a: a, q: "Let f(x) = " + fs + ". Write " + ex, ex, c, w: fa_w(c, fa_shuf(cand).map(a2 => "g(x) = " + fa_poly(a2)), ["g(x) = " + fa_poly(g.map((x, i) => i === degs[0] ? x + 1 : x)), "g(x) = " + fa_poly(g.map((x, i) => i === degs[1] ? -x : x)), "g(x) = " + fa_poly(g.map((x, i) => i === degs[2] ? x + 2 : x))]), why: "Multiply every term of f by " + fa_astr(a || 1) + ".", walk };
  }

  // ---------- lightning helpers ----------
  function fa_tf(ts, fs, why){ const t = Math.random() < 0.5; return { s: t ? ts : fs, t, why }; }

  const U = { skills: [
    {
      key: "fpar", tag: "Parent functions", hw: "Review",
      rule: "Six parents: <b>x</b> line, <b>x²</b> parabola, <b>|x|</b> V, <b>√x</b> half parabola, <b>x³</b> S-curve flat at the origin, <b>∛x</b> sideways S.",
      ex: "|x| → V shape with its point at (0, 0)",
      gen: fa_genPar,
      lessons: [
        { hw: "Review · Parent functions", t: "Six parent shapes", rule: "Every graph in this unit starts from one of six parent functions. Learn each equation, its name and its shape.", prob: "Match each equation to a shape",
          steps: [["f(x) = x", "Straight line through the origin"], ["f(x) = x²", "U-shaped parabola, bottom at (0, 0)"], ["f(x) = |x|", "V shape, point at (0, 0)"], ["f(x) = √x", "Half of a sideways parabola"], ["f(x) = x³", "S-curve, flat at the origin"], ["f(x) = ∛x", "Sideways S, steep at the origin"]],
          chk: { q: "Which parent function is a V shape with its point at (0, 0)?", o: ["f(x) = |x|", "f(x) = x²", "f(x) = √x", "f(x) = x"], a: 0, why: "Absolute value makes a V with its point at the origin." } },
        { hw: "Review · Domain and range", t: "What goes in, what comes out", rule: "Look at the shape. <b>x² and |x|</b>: any x, y ≥ 0. <b>x, x³ and ∛x</b>: any x, any y. <b>√x</b>: x ≥ 0, y ≥ 0.", prob: "f(x) = √x",
          steps: [["f(x) = √x", "Start with the parent"], ["x ≥ 0", "No square root of a negative"], ["y ≥ 0", "A square root is never negative"], ["Domain: x ≥ 0; Range: y ≥ 0", "Write both"]],
          chk: { q: "Domain and range of f(x) = x²", o: ["Domain: all real numbers; Range: y ≥ 0", "Domain: x ≥ 0; Range: y ≥ 0", "Domain: all real numbers; Range: all real numbers", "Domain: x ≥ 0; Range: all real numbers"], a: 0, why: "Any x can be squared, but squares are never negative." } }
      ],
      lt: [
        () => { const P = fa_pick(FA_PAR), t = Math.random() < 0.5, Q = t ? P : fa_pick(FA_PAR.filter(o => o !== P)); return { s: P.eq.slice(7) + " is the " + Q.nm.toLowerCase() + " parent function", t, why: P.eq.slice(7) + " is the " + P.nm.toLowerCase() + " parent." }; },
        () => { const P = fa_pick(FA_PAR), t = Math.random() < 0.5, Q = t ? P : fa_pick(FA_PAR.filter(o => o !== P)); return { s: "The graph of " + P.eq.slice(7) + " is: " + Q.sh.toLowerCase(), t, why: P.eq.slice(7) + " looks like: " + P.sh.toLowerCase() + "." }; },
        () => { const P = fa_pick(FA_PAR), all = P.k !== "sqrt", t = Math.random() < 0.5, claimAll = t ? all : !all; return { s: "The domain of " + P.eq.slice(7) + " is " + (claimAll ? "all real numbers" : "x ≥ 0"), t, why: all ? "Any x works for " + P.eq.slice(7) + "." : "Square roots need x ≥ 0." }; },
        () => { const P = fa_pick(FA_PAR), allR = P.dr === 0 || P.dr === 3, t = Math.random() < 0.5, claimAll = t ? allR : !allR; return { s: "The range of " + P.eq.slice(7) + " is " + (claimAll ? "all real numbers" : "y ≥ 0"), t, why: allR ? P.eq.slice(7) + " reaches negative and positive outputs." : P.eq.slice(7) + " never outputs a negative." }; },
        () => { const P = fa_pick(FA_PAR), pt = fa_pick(FA_PTS[P.k]), t = Math.random() < 0.5, Q = t ? P : FA_BY[P.pr]; const ok = Math.abs(Q.f(pt[0]) - pt[1]) < 1e-9; return { s: "(" + fa_n(pt[0]) + ", " + fa_n(pt[1]) + ") is on the graph of " + Q.eq.slice(7), t: ok, why: Q.w(pt[0]) + " = " + (isNaN(Q.f(pt[0])) ? "no real value" : fa_n(Q.f(pt[0]))) + "." }; },
        () => { const A = fa_pick(FA_PAR), B = fa_pick(FA_PAR.filter(o => o !== A)), ok = A.dr !== 2 && A.dr !== 3 && B.dr !== 2 && B.dr !== 3; return { s: A.eq.slice(7) + " and " + B.eq.slice(7) + " both have domain all real numbers", t: ok, why: ok ? "Neither one limits x." : "√x needs x ≥ 0." }; },
        () => fa_tf("x³ and ∛x both pass through (1, 1) and (−1, −1)", "x² and x³ both pass through (−1, −1)", "x³ and ∛x share those points; x² gives (−1, 1).")
      ]
    },
    {
      key: "fvert", tag: "Vertex and axis", hw: "#7-8",
      rule: "Vertex form a(x − h)² + k: vertex <b>(h, k)</b>, axis <b>x = h</b>. Standard form ax² + bx + c: axis <b>x = −b/(2a)</b>, then plug in for y.",
      ex: "−x² + 2x − 1<br>x = −2/(2·(−1)) = 1<br>g(1) = 0 → vertex (1, 0)",
      gen: fa_genVert,
      lessons: [
        { hw: "Final #8 · Vertex form", t: "Read h and k", rule: "In a(x − h)² + k, the vertex is (h, k). The sign of h flips: x − 1 means h = 1.", prob: "g(x) = −(x − 1)² + 4",
          steps: [["g(x) = −(x − 1)² + 4", "Match a(x − h)² + k"], ["x − 1 → h = 1", "h is the opposite of the sign"], ["k = 4", "k is the number added at the end"], ["Vertex (1, 4)", "Vertex is (h, k)"], ["Axis x = 1", "The axis uses h"]],
          chk: { q: "Vertex of g(x) = (x + 3)² − 2", o: ["(−3, −2)", "(3, −2)", "(−3, 2)", "(−2, 3)"], a: 0, why: "x + 3 means h = −3, and k = −2." } },
        { hw: "Final #7 · Standard form", t: "x = −b/(2a), then plug in", rule: "From ax² + bx + c, find the axis x = −b/(2a). Put that x back into g to get the vertex y.", prob: "g(x) = −x² + 2x − 1",
          steps: [["a = −1, b = 2, c = −1", "Read a, b and c"], ["x = −b/(2a) = −2/(2·(−1))", "Use the axis formula"], ["x = −2/(−2) = 1", "Axis of symmetry is x = 1"], ["g(1) = −(1)² + 2(1) − 1 = 0", "Plug x in for y"], ["Vertex (1, 0)", "Write the vertex"]],
          chk: { q: "Axis of symmetry of g(x) = x² − 6x + 5", o: ["x = 3", "x = −3", "x = 6", "x = 5"], a: 0, why: "x = −(−6)/(2·1) = 3." } }
      ],
      lt: [
        () => { const h = fa_pick([-4, -3, -2, 2, 3, 5]), k = fa_pick([-3, -1, 2, 4]), t = Math.random() < 0.5, vx = t ? h : -h; return { s: "The vertex of (x" + (h < 0 ? " + " + (-h) : " − " + h) + ")²" + fa_sg(k) + " is " + fa_vs(vx, k), t, why: "The sign of h flips: h = " + fa_n(h) + ", k = " + fa_n(k) + "." }; },
        () => { const h = fa_pick([-5, -3, -2, 1, 4]), t = Math.random() < 0.5, ax = t ? h : -h; return { s: "The axis of symmetry of −2(x" + (h < 0 ? " + " + (-h) : " − " + h) + ")² + 3 is x = " + fa_n(ax), t, why: "The axis is x = h = " + fa_n(h) + "." }; },
        () => fa_tf("For ax² + bx + c, the axis of symmetry is x = −b/(2a)", "For ax² + bx + c, the axis of symmetry is x = b/(2a)", "The formula starts with a minus: x = −b/(2a)."),
        () => { const h = fa_pick([-3, -2, 1, 2, 3, 4]), b = -2 * h, t = Math.random() < 0.5, ax = t ? h : -h; return { s: "The axis of x²" + (b < 0 ? " − " + (-b) : " + " + b) + "x + 1 is x = " + fa_n(ax), t, why: "x = −" + fa_pp(b) + "/2 = " + fa_n(h) + "." }; },
        () => { const a = fa_pick([-3, -2, -1, 2, 3]), t = Math.random() < 0.5, claim = t ? (a > 0 ? "up" : "down") : (a > 0 ? "down" : "up"); return { s: fa_astr(a) + "(x − 1)² + 4 opens " + claim, t, why: a > 0 ? "Positive a opens up." : "Negative a opens down." }; },
        () => { const h = fa_pick([1, 2, 3]), k = fa_pick([-4, -3, -2, 0]), b = -2 * h, c = h * h + k, t = Math.random() < 0.5, y = t ? k : c; return { s: "The vertex of x²" + fa_sg(b) + "x" + (c ? fa_sg(c) : "") + " is " + fa_vs(h, y), t, why: "Axis x = " + h + ", then plug in to get y = " + fa_n(k) + "." }; },
        () => fa_tf("The vertex of a parabola always lies on its axis of symmetry", "The axis of symmetry of a parabola never touches the vertex", "The axis is the vertical line through the vertex.")
      ]
    },
    {
      key: "ftrans", tag: "Transformations", hw: "#1-6, 47-48",
      rule: "In a·f(x − h) + k: <b>x − h</b> moves right (x + 2 is LEFT), <b>+k</b> moves up, <b>a &lt; 0</b> reflects over the x-axis, |a| &gt; 1 stretches.",
      ex: "g(x) = −2(x − 4)²<br>Reflect over the x-axis, vertical stretch by 2, translate 4 right",
      gen: fa_genTrans,
      lessons: [
        { hw: "Final #1-6 · Describe it", t: "Read each move from g", rule: "Compare g to the parent. a is the reflect/stretch, (x − h) is left or right, and +k is up or down.", prob: "g(x) = −2(x − 4)²",
          steps: [["g(x) = −2(x − 4)²", "Compare with the parent x²"], ["a = −2", "Negative: reflect over the x-axis"], ["|a| = 2", "Bigger than 1: vertical stretch by 2"], ["x − 4", "Minus means move right 4"], ["Reflect over the x-axis, vertical stretch by 2, translate 4 right", "All three moves"]],
          chk: { q: "Describe g(x) = (x + 1)² − 3", o: ["Translate 1 left and 3 down", "Translate 1 right and 3 down", "Translate 1 left and 3 up", "Translate 3 left and 1 down"], a: 0, why: "x + 1 moves left 1. The − 3 moves down 3." } },
        { hw: "Final #4, #47-48 · Write g", t: "Build g, multiply every term", rule: "To write g, apply each move to f. For a·f(x), multiply EVERY term. For f(x) + k, add k only to the constant.", prob: "f(x) = 4x⁵ − 8x³ + 2x, g(x) = −½f(x)",
          steps: [["f(x) = 4x⁵ − 8x³ + 2x", "Start with f"], ["(−½)(4x⁵) = −2x⁵", "Multiply the first term"], ["(−½)(−8x³) = 4x³", "Multiply the second term"], ["(−½)(2x) = −x", "Multiply the third term"], ["g(x) = −2x⁵ + 4x³ − x", "Put the terms together"]],
          chk: { q: "f(x) = x³ + x + 3. Write g(x) = f(x) + 2", o: ["g(x) = x³ + x + 5", "g(x) = x³ + x + 1", "g(x) = x³ + 3x + 3", "g(x) = x³ + x + 3"], a: 0, why: "Add 2 to the constant only: 3 + 2 = 5." } },
        { hw: "Final #1-6 · Domain and range", t: "Domain and range in 3 looks", rule: "<b>1.</b> A square or | |: x is anything. <b>2.</b> No minus in front: y goes up. A minus: y goes down. <b>3.</b> The number at the end is where y starts or stops.", prob: "g(x) = (x + 3)² + 1",
          steps: [["g(x) = (x + 3)² + 1", "Skip the + 3: it only slides sideways"], ["−∞ < x < ∞", "A square takes any x"], ["No minus in front", "So y goes up to ∞"], ["1 ≤ y < ∞", "The number at the end is 1: y starts there"], ["−∞ < x < ∞, 1 ≤ y < ∞", "Domain and range together"]],
          chk: { q: "Domain and range of g(x) = −2(x − 4)² + 5", o: ["−∞ < x < ∞, −∞ < y ≤ 5", "−∞ < x < ∞, 5 ≤ y < ∞", "−∞ < x < ∞, −∞ < y ≤ 4", "−∞ < x < ∞, −∞ < y < 5"], a: 0, why: "Minus in front: y goes down. The end number is 5, and y can equal 5." } }
      ],
      lt: [
        () => { const h = fa_pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]), t = Math.random() < 0.5, dir = h > 0 ? "right" : "left", claim = t ? dir : (h > 0 ? "left" : "right"); return { s: "g(x) = |x" + (h > 0 ? " − " + h : " + " + (-h)) + "| moves the parent " + Math.abs(h) + " " + claim, t, why: "x " + (h > 0 ? "minus" : "plus") + " a number moves " + dir + "." }; },
        () => { const k = fa_pick([-4, -3, -2, 2, 3, 5]), t = Math.random() < 0.5, dir = k > 0 ? "up" : "down", claim = t ? dir : (k > 0 ? "down" : "up"); return { s: "g(x) = x²" + fa_sg(k) + " moves the parent " + Math.abs(k) + " " + claim, t, why: "A number added at the end moves the graph " + dir + " when positive." }; },
        () => { const a = fa_pick([-3, -2, -1, 2, 3]), h = fa_pick([2, 3, 4]); return { s: "g(x) = " + fa_astr(a) + "(x − " + h + ")² reflects the parent over the x-axis", t: a < 0, why: a < 0 ? "Negative a reflects over the x-axis." : "Positive a does not reflect." }; },
        () => { const m = fa_pick([2, 3, 4]), t = Math.random() < 0.5, shrink = !t; return { s: shrink ? "g(x) = " + m + "|x| is a vertical shrink" : "g(x) = " + m + "|x| is a vertical stretch", t, why: "a = " + m + " is bigger than 1, so it stretches." }; },
        () => { const k = fa_pick([-4, -3, -2, 1, 2, 3, 5]), a = fa_pick([-3, -2, -1, 2]), t = Math.random() < 0.5; const sign = a < 0 ? "≤" : "≥"; const claim = t ? sign : (a < 0 ? "≥" : "≤"); return { s: "The range of g(x) = " + fa_astr(a) + "(x + 2)²" + fa_sg(k) + " is y " + claim + " " + fa_n(k), t, why: (a < 0 ? "Minus in front: y goes down" : "No minus in front: y goes up") + " from " + fa_n(k) + ", so y " + sign + " " + fa_n(k) + "." }; },
        () => { const t = Math.random() < 0.5; return { s: t ? "If f(x) = 4x⁵ − 8x³ + 2x, then −½f(x) = −2x⁵ + 4x³ − x" : "If f(x) = 4x⁵ − 8x³ + 2x, then −½f(x) = −2x⁵ − 8x³ + 2x", t, why: "Multiply every term by −½: −2x⁵ + 4x³ − x." }; },
        () => { const t = Math.random() < 0.5; return { s: t ? "If f(x) = x³ + x + 3, then f(x) + 2 = x³ + x + 5" : "If f(x) = x³ + x + 3, then f(x) + 2 = x³ + 3x + 3", t, why: "Add 2 to the constant only: x³ + x + 5." }; }
      ]
    }
  ] };
  (window.RRFin = window.RRFin || { units: [] }).units.push(U);
  if (typeof module !== "undefined") module.exports = U;
})();
