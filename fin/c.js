(function(){
  "use strict";
  // ---------- helpers (all prefixed fc_) ----------
  const FC_M = "−";
  const FC_SUP = ["", "", "²", "³", "⁴"];
  function fc_ri(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }
  function fc_nzr(a, b){ let n = 0; while(!n) n = fc_ri(a, b); return n; }
  function fc_pick(a){ return a[Math.floor(Math.random() * a.length)]; }
  function fc_half(){ return Math.random() < 0.5; }
  function fc_shuf(a){ a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function fc_gcd(a, b){ a = Math.abs(a); b = Math.abs(b); while(b){ const t = a % b; a = b; b = t; } return a; }
  function fc_n(n){ return n < 0 ? FC_M + (-n) : "" + n; }
  function fc_sg(b){ return b < 0 ? " " + FC_M + " " + (-b) : " + " + b; }
  function fc_poly(c, v){
    v = v || "x"; let s = ""; const d = c.length - 1;
    for(let i = 0; i < c.length; i++){
      const k = c[i], e = d - i; if(!k) continue;
      const ab = Math.abs(k);
      const body = e === 0 ? "" + ab : (ab === 1 ? "" : ab) + v + (e > 1 ? FC_SUP[e] : "");
      if(!s) s = (k < 0 ? FC_M : "") + body; else s += (k < 0 ? " " + FC_M + " " : " + ") + body;
    }
    return s || "0";
  }
  function fc_ev(c, x){ let r = 0; for(const k of c) r = r * x + k; return r; }
  function fc_mul(a, b){ const r = new Array(a.length + b.length - 1).fill(0); for(let i = 0; i < a.length; i++) for(let j = 0; j < b.length; j++) r[i + j] += a[i] * b[j]; return r; }
  function fc_eqa(a, b){ if(a.length !== b.length) return false; for(let i = 0; i < a.length; i++) if(a[i] !== b[i]) return false; return true; }
  const FC_PTS = [-3, -2, -1, 0, 1, 2, 3, 4, 5, 0.5, -1.5, 7];
  function fc_same(f, g){ for(const x of FC_PTS){ const a = f.v(x), b = g.v(x); if(Math.abs(a - b) > 1e-6 * (1 + Math.abs(a))) return false; } return true; }
  // monomial prefix item: g * x^m
  function fc_mon(g, m){ return { raw: (g === 1 ? "" : g) + (m ? "x" : ""), c: m ? [g, 0] : [g] }; }
  // product of factor items (arrays or {raw,c}); repeated parenthesized factors get an exponent
  function fc_fo(items, v){
    let c = [1]; const parts = [];
    items.forEach(function(it){
      const arr = Array.isArray(it) ? it : it.c; c = fc_mul(c, arr);
      parts.push(it.raw !== undefined && !Array.isArray(it) ? { t: it.raw, raw: 1 } : { t: "(" + fc_poly(arr, v) + ")" });
    });
    let s = "", i = 0;
    while(i < parts.length){
      if(parts[i].raw){ s += parts[i].t; i++; continue; }
      let j = i; while(j < parts.length && !parts[j].raw && parts[j].t === parts[i].t) j++;
      const n = j - i; s += parts[i].t + (n > 1 ? FC_SUP[n] : ""); i = j;
    }
    return { s: s, v: function(x){ return fc_ev(c, x); }, c: c };
  }
  // choose 3 wrong answers: candidates first (shuffled), then fillers; reject anything equivalent to the right answer
  function fc_cho(R, cands, fill, eq){
    eq = eq || fc_same;
    const out = [], seen = {}; seen[R.s] = 1;
    function take(o){ if(!o || seen[o.s] || eq(o, R)) return; seen[o.s] = 1; out.push(o.s); }
    fc_shuf(cands).forEach(function(o){ if(out.length < 3) take(o); });
    for(let i = 0; i < 400 && out.length < 3; i++) take(fill());
    return out.slice(0, 3);
  }
  function fc_eqSet(a, b){
    const x = a.set.slice().sort(function(p, q){ return p - q; }), y = b.set.slice().sort(function(p, q){ return p - q; });
    if(x.length !== y.length) return false;
    for(let i = 0; i < x.length; i++) if(Math.abs(x[i] - y[i]) > 1e-9) return false;
    return true;
  }
  function fc_ltExp(P, items, v){
    const fo = fc_fo(items, v), t = fc_eqa(fo.c, P);
    return { s: fc_poly(P, v) + " = " + fo.s, t: t,
      why: t ? "Multiplying the factors back gives " + fc_poly(P, v) + "." : "Multiplying the factors gives " + fc_poly(fo.c, v) + ", not " + fc_poly(P, v) + "." };
  }
  function fc_sgx(k, v){ return (k < 0 ? " " + FC_M + " " : " + ") + (Math.abs(k) === 1 ? "" : Math.abs(k)) + (v || "x"); }
  function fc_lead(){
    for(;;){
      const p = fc_ri(1, 4), r = fc_ri(1, 4); if(p === 1 && r === 1) continue;
      const q = fc_nzr(-6, 6), s = fc_nzr(-6, 6);
      if(fc_gcd(p, q) !== 1 || fc_gcd(r, s) !== 1) continue;
      if(p * s + q * r === 0) continue;
      if(p < r || (p === r && q < s)) return [r, s, p, q];
      return [p, q, r, s];
    }
  }
  function fc_srt(a, b){ return a[1] <= b[1] ? [a, b] : [b, a]; }

  // ---------- skill 1: factor quadratics ----------
  function fc_ffac(t){
    let fam;
    if(t === 0) fam = fc_pick(["pp", "pp", "ds"]);
    else if(t === 1) fam = fc_pick(["mix", "mix", "gcf", "gcfds"]);
    else fam = fc_pick(["lead", "lead", "lead", "gx3", "gxds", "gxtri"]);
    let P, R, cands, walk, why;
    const fill = function(){ return fc_fo([[1, fc_nzr(-9, 9)], [1, fc_nzr(-9, 9)]]); };
    if(fam === "pp"){
      const r = fc_ri(1, 8), s = fc_ri(r + 1, 9); P = [1, r + s, r * s];
      R = fc_fo([[1, r], [1, s]]);
      let u = 0; const pr = [];
      for(let d = 1; d * d <= r * s; d++) if((r * s) % d === 0 && !(d === r && (r * s) / d === s)) pr.push([d, r * s / d]);
      const o = pr.length ? fc_pick(pr) : [r + 1, s - 1]; u = o;
      cands = [fc_fo([[1, -r], [1, -s]]), fc_fo([[1, u[0]], [1, u[1]]]), fc_fo([[1, r + 1], [1, s - 1]]), fc_fo([[1, r], [1, -s]])];
      walk = [[fc_poly(P), "Need two numbers"], [r + " · " + s + " = " + r * s, "They multiply to c"], [r + " + " + s + " = " + (r + s), "They add to b"], [R.s, "Write the factors"]];
      why = r + " · " + s + " = " + r * s + " and " + r + " + " + s + " = " + (r + s) + ".";
    } else if(fam === "ds"){
      const k = fc_ri(2, 10); P = [1, 0, -k * k];
      R = fc_fo([[1, k], [1, -k]]);
      cands = [fc_fo([[1, -k], [1, -k]]), fc_fo([[1, k], [1, k]]), fc_fo([[1, k * k], [1, -1]]), fc_fo([[1, -k * k], [1, 1]])];
      walk = [[fc_poly(P), "Two terms with a minus: check for squares"], ["x² " + FC_M + " " + k + "²", k * k + " is " + k + "², so a = x, b = " + k], [R.s, "a² " + FC_M + " b² = (a + b)(a " + FC_M + " b)"]];
      why = "x² " + FC_M + " " + k * k + " is a² " + FC_M + " b² with b = " + k + ".";
    } else if(fam === "mix"){
      let p, q; do { p = fc_nzr(-6, 6); q = fc_nzr(-6, 6); } while(Math.abs(p) === Math.abs(q) || (p > 0 && q > 0));
      const pq = fc_srt([1, p], [1, q]); P = [1, p + q, p * q];
      R = fc_fo(pq);
      const dv = []; const c = p * q;
      for(let d = 1; d <= Math.abs(c); d++) if(c % d === 0){ dv.push([d, c / d]); dv.push([-d, -c / d]); }
      const alt = dv.filter(function(o){ return o[0] + o[1] !== p + q; });
      const o = alt.length ? fc_pick(alt) : [p + 1, q - 1];
      cands = [fc_fo([[1, -p], [1, -q]]), fc_fo([[1, p], [1, -q]]), fc_fo([[1, -p], [1, q]]), fc_fo([[1, o[0]], [1, o[1]]]), fc_fo([[1, p + 1], [1, q - 1]])];
      walk = [[fc_poly(P), "Need two numbers"], [fc_n(p) + " · " + fc_n(q) + " = " + fc_n(p * q), "They multiply to c"], [fc_n(p) + " + " + fc_n(q) + " = " + fc_n(p + q), "They add to b"], [R.s, "Write the factors"]];
      why = fc_n(p) + " · " + fc_n(q) + " = " + fc_n(p * q) + " and " + fc_n(p) + " + " + fc_n(q) + " = " + fc_n(p + q) + ".";
    } else if(fam === "gcf"){
      const g = fc_ri(2, 4); let p, q; do { p = fc_nzr(-4, 4); q = fc_nzr(-4, 4); } while(p === q || p + q === 0);
      const pq = fc_srt([1, p], [1, q]); const T = [1, p + q, p * q]; P = T.map(function(k){ return g * k; });
      R = fc_fo([fc_mon(g, 0)].concat(pq));
      cands = [fc_fo(pq), fc_fo([fc_mon(g, 0), [1, -p], [1, -q]]), fc_fo([[g, p], [1, q]]), fc_fo([[1, g * p], [1, q]]), fc_fo([fc_mon(g, 0), [1, p], [1, -q]])];
      walk = [[fc_poly(P), "Every term divides by " + g], [g + "(" + fc_poly(T) + ")", "Pull the " + g + " out front"],
        [fc_n(p) + " · " + fc_n(q) + " = " + fc_n(p * q) + ", " + fc_n(p) + " + " + fc_n(q) + " = " + fc_n(p + q), "Inside: two numbers, times and plus"], [R.s, "Write the factors; the " + g + " stays in front"]];
      why = "Pull out " + g + ", then " + fc_n(p) + " · " + fc_n(q) + " = " + fc_n(p * q) + " and " + fc_n(p) + " + " + fc_n(q) + " = " + fc_n(p + q) + ".";
    } else if(fam === "gcfds"){
      const g = fc_ri(2, 4), k = fc_ri(2, 5); P = [g, 0, -g * k * k];
      R = fc_fo([fc_mon(g, 0), [1, k], [1, -k]]);
      cands = [fc_fo([[1, k], [1, -k]]), fc_fo([fc_mon(g, 0), [1, -k], [1, -k]]), fc_fo([fc_mon(g, 0), [1, k], [1, k]]), fc_fo([[g, k], [1, -k]])];
      walk = [[fc_poly(P), "Both terms divide by " + g], [g + "(x² " + FC_M + " " + k * k + ")", "Pull the " + g + " out front"], [g + "(x² " + FC_M + " " + k + "²)", k * k + " is " + k + "², so square minus square"],
        [g + "(x + " + k + ")(x " + FC_M + " " + k + ")", "a² − b² splits into (a + b)(a − b)"], [R.s, "The " + g + " stays in front, untouched"]];
      why = "Pull out " + g + ", then x² " + FC_M + " " + k * k + " = (x + " + k + ")(x " + FC_M + " " + k + ").";
    } else if(fam === "lead"){
      const L = fc_lead(), p = L[0], q = L[1], r = L[2], s = L[3];
      P = fc_mul([p, q], [r, s]);
      R = fc_fo([[p, q], [r, s]]);
      cands = [fc_fo([[p, -q], [r, -s]]), fc_fo([[p, s], [r, q]]), fc_fo([[p, q], [r, -s]]), fc_fo([[p, -q], [r, s]]), fc_fo([[p * r, q], [1, s]])];
      const ac = p * r * q * s, m = p * s, n = q * r;
      walk = [[fc_poly(P), "a · c = " + fc_n(ac)], [fc_n(m) + " · " + fc_n(n) + " = " + fc_n(ac) + ", " + fc_n(m) + " + " + fc_n(n) + " = " + fc_n(m + n), "Find the pair that adds to b"],
        [fc_poly([p * r, m, 0]) + fc_sgx(n) + fc_sg(q * s), "Split the middle term"], [R.s, "Group and factor"]];
      why = "a · c = " + fc_n(ac) + "; " + fc_n(m) + " and " + fc_n(n) + " add to " + fc_n(m + n) + ". Split the middle term and group.";
    } else if(fam === "gx3"){
      const g = fc_ri(2, 5), k = fc_pick([2, 3, 5, 6, 7]); P = [g, 0, -g * k, 0];
      R = fc_fo([fc_mon(g, 1), [1, 0, -k]]);
      cands = [fc_fo([fc_mon(g, 1), [1, 0, -g * k]]), fc_fo([fc_mon(g, 0), [1, 0, -k]]), fc_fo([fc_mon(1, 1), [g, 0, -k]]), fc_fo([fc_mon(g, 1), [1, 0, k]])];
      walk = [[fc_poly(P), "Both terms share " + g + "x"], [g + "x(x² " + FC_M + " " + k + ")", "Divide each term by " + g + "x"], [R.s, "x² " + FC_M + " " + k + " has no whole-number roots"]];
      why = "Both terms have " + g + "x. Dividing by it leaves x² " + FC_M + " " + k + ", which does not factor.";
    } else if(fam === "gxds"){
      const g = fc_ri(2, 4), k = fc_ri(2, 5); P = [g, 0, -g * k * k, 0];
      R = fc_fo([fc_mon(g, 1), [1, k], [1, -k]]);
      cands = [fc_fo([fc_mon(g, 1), [1, -k], [1, -k]]), fc_fo([fc_mon(g, 0), [1, k], [1, -k]]), fc_fo([fc_mon(1, 1), [1, k], [1, -k]]), fc_fo([fc_mon(g, 1), [1, k], [1, k]])];
      walk = [[fc_poly(P), "Both terms divide by " + g + "x"], [g + "x(x² " + FC_M + " " + k * k + ")", "Pull " + g + "x out front"], [g + "x(x² " + FC_M + " " + k + "²)", k * k + " is " + k + "², so square minus square"],
        [R.s, "Split into (x + " + k + ")(x − " + k + "); keep " + g + "x"]];
      why = "Pull out " + g + "x, then factor the difference of squares x² " + FC_M + " " + k * k + ".";
    } else {
      const g = fc_ri(2, 4); let p = fc_nzr(-5, 5), q = fc_half() ? p : fc_nzr(-5, 5);
      if(Math.abs(p + q) === 0 && p !== q) q = p;
      const pq = fc_srt([1, p], [1, q]); const T = [1, p + q, p * q, 0]; P = T.map(function(k){ return g * k; });
      R = fc_fo([fc_mon(g, 1)].concat(pq));
      cands = [fc_fo([fc_mon(g, 1), [1, -p], [1, -q]]), fc_fo([fc_mon(g, 0)].concat(pq)), fc_fo([fc_mon(1, 1)].concat(pq)), fc_fo([fc_mon(g, 1), [1, p], [1, -q]]), fc_fo([fc_mon(g, 1), [1, -p], [1, q]])];
      walk = [[fc_poly(P), "Pull out the GCF " + g + "x"], [g + "x(" + fc_poly([1, p + q, p * q]) + ")", "Divide each term by " + g + "x"], [R.s, fc_n(p) + " · " + fc_n(q) + " = " + fc_n(p * q) + ", sum " + fc_n(p + q)]];
      why = "Pull out " + g + "x, then " + fc_n(p) + " · " + fc_n(q) + " = " + fc_n(p * q) + " and " + fc_n(p) + " + " + fc_n(q) + " = " + fc_n(p + q) + ".";
    }
    const e = fc_poly(P);
    return { q: (t === 0 ? "Factor " : "Factor completely: ") + e, ex: e, c: R.s, w: fc_cho(R, cands, fill), why: why, walk: walk, _fam: fam };
  }

  // ---------- skill 2: solve quadratics (exact answers) ----------
  function fc_rd(n, d){ if(d < 0){ n = -n; d = -d; } const g = fc_gcd(n, d) || 1; return [n / g, d / g]; }
  function fc_nr(x){ return Array.isArray(x) ? fc_rd(x[0], x[1]) : [x, 1]; }
  function fc_rt(r){ return r[1] === 1 ? fc_n(r[0]) : fc_n(r[0]) + "/" + r[1]; }
  function fc_SO(a, b){
    a = fc_nr(a); b = fc_nr(b); const va = a[0] / a[1], vb = b[0] / b[1];
    if(Math.abs(va - vb) < 1e-12) return { s: "x = " + fc_rt(a), set: [va] };
    const L = va < vb ? [a, b] : [b, a];
    return { s: "x = " + fc_rt(L[0]) + " or x = " + fc_rt(L[1]), set: [L[0][0] / L[0][1], L[1][0] / L[1][1]] };
  }
  function fc_S1(a){ a = fc_nr(a); return { s: "x = " + fc_rt(a), set: [a[0] / a[1]] }; }
  function fc_SP(a){ a = fc_nr(a); const v = a[0] / a[1]; return { s: "x = ±" + fc_rt(a), set: [v, -v] }; }
  function fc_SR(k){ return { s: "x = ±√" + k, set: [Math.sqrt(k), -Math.sqrt(k)] }; }
  function fc_SH(h, k){ return { s: h ? "x = " + fc_n(h) + " ± √" + k : "x = ±√" + k, set: [h + Math.sqrt(k), h - Math.sqrt(k)] }; }
  function fc_SHk(h, k){ return { s: "x = " + fc_n(h) + " ± " + k, set: [h + k, h - k] }; }

  function fc_fqsol(t){
    let fam;
    if(t === 0) fam = fc_pick(["fac", "fac", "sq", "sqr"]);
    else if(t === 1) fam = fc_pick(["mv", "mv", "az", "gx"]);
    else fam = fc_pick(["lead", "lead", "lead", "hk", "hk", "ah"]);
    let eq, R, cands, walk, why;
    const fill = function(){ return fc_SO(fc_nzr(-9, 9), fc_nzr(-9, 9)); };
    const zs = function(a){ return "x " + (a < 0 ? FC_M + " " + (-a) : "+ " + a) + " = 0"; };
    if(fam === "fac"){
      let r, s; do { r = fc_nzr(-8, 8); s = fc_nzr(-8, 8); } while(r === s);
      eq = fc_poly([1, -(r + s), r * s]) + " = 0"; R = fc_SO(r, s);
      cands = [fc_SO(-r, -s), fc_SO(r, -s), fc_SO(-r, s), fc_SO(r + 1, s)];
      walk = [[eq, "Zero is already on one side"], ["(" + fc_poly([1, -r]) + ")(" + fc_poly([1, -s]) + ") = 0", "Factor"], [zs(-r) + " or " + zs(-s), "Set each factor to 0"], [R.s, "Solve each one"]];
      why = "Factors (x " + (r < 0 ? "+ " + (-r) : FC_M + " " + r) + ") and (x " + (s < 0 ? "+ " + (-s) : FC_M + " " + s) + ") are 0 at x = " + fc_n(r) + " and x = " + fc_n(s) + ".";
    } else if(fam === "sq"){
      const n = fc_ri(2, 10); eq = "x² = " + n * n; R = fc_SP(n);
      cands = [fc_S1(n), fc_SP(n * n), fc_SP([n, 2]), fc_S1(-n)];
      walk = [[eq, "x² is alone"], ["x = ±√" + n * n, "Take the square root, both signs"], [R.s, "√" + n * n + " = " + n]];
      why = "Both " + n + " and " + FC_M + n + " square to " + n * n + ".";
    } else if(fam === "sqr"){
      const k = fc_pick([2, 3, 5, 6, 7, 10, 11, 13]); eq = "x² = " + k; R = fc_SR(k);
      cands = [{ s: "x = √" + k, set: [Math.sqrt(k)] }, { s: "x = ±" + k, set: [k, -k] }, { s: "x = ±" + k + "/2", set: [k / 2, -k / 2] }, { s: "x = " + FC_M + "√" + k, set: [-Math.sqrt(k)] }];
      walk = [[eq, "x² is alone"], [R.s, "Square root, both signs"]];
      why = k + " is not a perfect square, so leave √" + k + " with ±.";
    } else if(fam === "mv"){
      let r, s; do { r = fc_nzr(-6, 6); s = fc_nzr(-6, 6); } while(r === s || r + s === 0);
      const b = -(r + s), d = -r * s;
      eq = fc_half() ? fc_poly([1, b, 0]) + " = " + fc_n(d) : "x² = " + fc_poly([-b, d]);
      R = fc_SO(r, s);
      cands = [fc_SO(d, d - b), fc_SO(-r, -s), fc_SO(r, -s), fc_SO(-r, s)];
      walk = [[eq, "Move everything to one side"], [fc_poly([1, b, -d]) + " = 0", "Zero on one side"], ["(" + fc_poly([1, -r]) + ")(" + fc_poly([1, -s]) + ") = 0", "Factor"], [R.s, "Set each factor to 0"]];
      why = "Move to get " + fc_poly([1, b, -d]) + " = 0, factor, and set each factor to 0.";
    } else if(fam === "az"){
      const a = fc_ri(2, 4), n = fc_ri(2, 5), m = a * n * n;
      eq = fc_half() ? a + "x² " + FC_M + " " + m + " = 0" : a + "x² = " + m;
      R = fc_SP(n);
      cands = [fc_S1(n), fc_SP(n * n), fc_SP([n, a]), fc_SP(a * n), fc_S1(-n)];
      walk = [[eq, "Get x² alone"], ["x² = " + n * n, "Divide both sides by " + a], ["x = ±√" + n * n, "Square root, both signs"], [R.s, "√" + n * n + " = " + n]];
      why = "Divide by " + a + " to get x² = " + n * n + ", then take ± the square root.";
    } else if(fam === "gx"){
      const tt = fc_nzr(-9, 9); eq = fc_poly([1, -tt, 0]) + " = 0"; R = fc_SO(0, tt);
      cands = [fc_S1(tt), fc_SO(0, -tt), fc_S1(-tt), fc_SO(1, tt)];
      walk = [[eq, "Zero is on one side"], ["x(" + fc_poly([1, -tt]) + ") = 0", "Pull out x"], ["x = 0 or " + zs(-tt), "Set each factor to 0"], [R.s, "Do not lose x = 0"]];
      why = "x is a factor, so x = 0 is a solution too.";
    } else if(fam === "lead"){
      let L, ok = false, q, s, p, r;
      while(!ok){ L = fc_lead(); p = L[0]; q = L[1]; r = L[2]; s = L[3]; ok = q * r !== p * s; }
      const P = fc_mul([p, q], [r, s]);
      eq = (q * s < 0 && fc_half()) ? fc_poly([P[0], P[1], 0]) + " = " + (-q * s) : fc_poly(P) + " = 0";
      R = fc_SO([-q, p], [-s, r]);
      cands = [fc_SO([q, p], [s, r]), fc_SO(-q, -s), fc_SO([-p, q], [-r, s]), fc_SO([q, p], [-s, r])];
      const f1 = fc_fo([[p, q], [r, s]]).s;
      walk = [[fc_poly(P) + " = 0", "Zero on one side"], [f1 + " = 0", "Factor"], [fc_poly([p, q]) + " = 0 or " + fc_poly([r, s]) + " = 0", "Set each factor to 0"], [R.s, "Solve each one"]];
      why = "Factor to " + f1 + ". Then " + fc_poly([p, q]) + " = 0 gives x = " + fc_rt(fc_rd(-q, p)) + ".";
    } else if(fam === "hk"){
      const h = fc_nzr(-8, 8), k = fc_pick([2, 3, 5, 6, 7, 10, 11]);
      eq = "(" + fc_poly([1, -h]) + ")² = " + k; R = fc_SH(h, k);
      cands = [fc_SH(-h, k), { s: "x = " + fc_n(h) + " + √" + k, set: [h + Math.sqrt(k)] }, fc_SHk(h, k), fc_SH(h, k + h > 1 ? k + 1 : k + 2)];
      walk = [[eq, "The square is alone"], [fc_poly([1, -h]) + " = ±√" + k, "Square root, both signs"], [R.s, "Add " + fc_n(h) + " to both sides"]];
      why = "Take ±√" + k + ", then " + (h > 0 ? "add " : "subtract ") + Math.abs(h) + ".";
    } else {
      const a = fc_ri(2, 4), h = fc_nzr(-5, 5), n = fc_ri(2, 4);
      eq = a + "(" + fc_poly([1, -h]) + ")² = " + a * n * n; R = fc_SO(h + n, h - n);
      cands = [fc_SO(-h + n, -h - n), fc_S1(h + n), fc_SO(h + a * n, h - a * n), fc_SO(h + n * n, h - n * n)];
      walk = [[eq, "Divide both sides by " + a], ["(" + fc_poly([1, -h]) + ")² = " + n * n, "Square alone"], [fc_poly([1, -h]) + " = ±" + n, "Square root, both signs"], [R.s, "Add " + fc_n(h) + " to both sides"]];
      why = "Divide by " + a + ", take ±" + n + ", then " + (h > 0 ? "add " : "subtract ") + Math.abs(h) + ".";
    }
    return { q: "Solve " + eq, ex: eq, c: R.s, w: fc_cho(R, cands, fill, fc_eqSet), why: why, walk: walk, _fam: fam };
  }

  // ---------- skill 3: cubes and grouping ----------
  function fc_fcube(t){
    const LET = ["x", "y", "c", "t", "m", "n", "p"];
    const v = t === 0 ? "x" : fc_pick(LET);
    const fam = t < 2 ? "cu" : fc_pick(["g1", "g1", "g2", "g2", "g3"]);
    let P, R, cands, walk, why;
    const fill = function(){ return fc_fo([[1, fc_nzr(-6, 6)], [1, fc_nzr(-6, 6), fc_ri(1, 20)]], v); };
    if(fam === "cu"){
      const m = t === 0 ? 1 : (fc_pick([1, 2, 2, 3, 3, 4])), k = fc_ri(1, 5), sg = fc_half() ? 1 : -1;
      P = [m * m * m, 0, 0, sg * k * k * k];
      R = fc_fo([[m, sg * k], [m * m, -sg * m * k, k * k]], v);
      cands = [fc_fo([[m, sg * k], [m * m, sg * m * k, k * k]], v), fc_fo([[m, sg * k], [m * m, -sg * m * k, -k * k]], v), fc_fo([[m, sg * k], [m, sg * k], [m, sg * k]], v),
        fc_fo([[m, -sg * k], [m * m, -sg * m * k, k * k]], v), fc_fo([[m, sg * k], [m * m, -sg * 2 * m * k, k * k]], v), fc_fo([[m, -sg * k], [m * m, sg * m * k, k * k]], v)];
      const a = m === 1 ? v : m + v, A = m === 1 ? v : "(" + m + v + ")";
      walk = [[fc_poly(P, v), "Both terms are perfect cubes"], [A + "³ " + (sg > 0 ? "+" : FC_M) + " " + k + "³", "Write it as a³ " + (sg > 0 ? "+" : FC_M) + " b³"],
        ["(a " + (sg > 0 ? "+" : FC_M) + " b)(a² " + (sg > 0 ? FC_M : "+") + " ab + b²)", "Same, Opposite, Always Positive"],
        ["(" + a + " " + (sg > 0 ? "+" : FC_M) + " " + k + ")(" + A + "² " + (sg > 0 ? FC_M : "+") + " " + A + "·" + k + " + " + k + "²)", "Plug in a = " + a + ", b = " + k],
        [R.s, "Work out each piece"]];
      why = "a = " + a + ", b = " + k + ". " + (sg > 0 ? "Sum" : "Difference") + " of cubes: (a " + (sg > 0 ? "+" : FC_M) + " b)(a² " + (sg > 0 ? FC_M : "+") + " ab + b²).";
    } else if(fam === "g1"){
      let a, k; do { a = fc_nzr(-5, 5); k = fc_ri(2, 4); } while(Math.abs(a) === k);
      P = [1, a, -k * k, -a * k * k];
      R = fc_fo([[1, a], [1, -k], [1, k]], v);
      cands = [fc_fo([[1, -a], [1, -k], [1, k]], v), fc_fo([[1, a], [1, -k], [1, -k]], v), fc_fo([[1, a], [1, k], [1, k]], v), fc_fo([[1, a], [1, 0, k * k]], v), fc_fo([[1, -a], [1, 0, k * k]], v)];
      const ba = "(" + fc_poly([1, a], v) + ")";
      walk = [[fc_poly(P, v), "Four terms: group in pairs"], [v + "²" + ba + " " + FC_M + " " + k * k + ba, "Factor each pair"], [ba + "(" + fc_poly([1, 0, -k * k], v) + ")", "Pull out the common factor"], [R.s, v + "² " + FC_M + " " + k * k + " is a difference of squares"]];
      why = "Group, factor out " + ba + ", then split " + v + "² " + FC_M + " " + k * k + " into (" + v + " + " + k + ")(" + v + " " + FC_M + " " + k + ").";
    } else if(fam === "g2"){
      let p, q; do { p = fc_ri(2, 4); q = fc_nzr(-5, 5); } while(fc_gcd(p, q) !== 1);
      const r = fc_ri(1, 5); P = [p, q, p * r, q * r];
      R = fc_fo([[p, q], [1, 0, r]], v);
      cands = [fc_fo([[p, q], [1, 0, -r]], v), fc_fo([[p, -q], [1, 0, r]], v), fc_fo([[p, q], [1, r]], v), fc_fo([[1, q], [p, 0, r]], v), fc_fo([[p, q], [1, 0, r]].map(function(x, i){ return i ? x : [p, q + 1]; }), v)];
      const ba = "(" + fc_poly([p, q], v) + ")";
      walk = [[fc_poly(P, v), "Group the first two, last two"], [v + "²" + ba + " + " + r + ba, "Factor each pair"], [R.s, "Pull out the common factor"]];
      why = "Group: " + v + "²" + ba + " + " + r + ba + ". Both pairs share " + ba + ".";
    } else {
      const a = fc_nzr(-6, 6), r = fc_ri(1, 6); P = [1, a, r, a * r];
      R = fc_fo([[1, a], [1, 0, r]], v);
      cands = [fc_fo([[1, -a], [1, 0, r]], v), fc_fo([[1, a], [1, 0, -r]], v), fc_fo([[1, a], [1, r]], v), fc_fo([[1, r], [1, 0, a]], v)];
      const ba = "(" + fc_poly([1, a], v) + ")";
      walk = [[fc_poly(P, v), "Group the first two, last two"], [v + "²" + ba + " + " + r + ba, "Factor each pair"], [R.s, "Pull out the common factor"]];
      why = "Group: " + v + "²" + ba + " + " + r + ba + ". Both pairs share " + ba + ".";
    }
    const e = fc_poly(P, v);
    return { q: "Factor completely: " + e, ex: e, c: R.s, w: fc_cho(R, cands, fill), why: why, walk: walk, _fam: fam };
  }

  // ---------- skill 4: zeros and repeats ----------
  function fc_zl(zs){
    const order = zs.slice().sort(function(a, b){ return a[0] === 0 ? -1 : b[0] === 0 ? 1 : a[0] - b[0]; });
    let c = [1], s = "";
    order.forEach(function(z){
      const r = z[0], m = z[1];
      for(let i = 0; i < m; i++) c = fc_mul(c, [1, -r]);
      s += (r === 0 ? "x" : "(" + fc_poly([1, -r]) + ")") + (m > 1 ? FC_SUP[m] : "");
    });
    return { s: s, c: c, zs: order };
  }
  function fc_zt(list){ const a = list.slice().sort(function(p, q){ return p - q; }); return { s: a.map(fc_n).join(", "), set: a }; }
  function fc_xo(r){ return { s: "x = " + fc_n(r), set: [r] }; }
  function fc_uniq(n, lo, hi, zeroOk){
    const out = [];
    while(out.length < n){ const r = zeroOk ? fc_ri(lo, hi) : fc_nzr(lo, hi); if(out.indexOf(r) < 0) out.push(r); }
    return out;
  }
  function fc_gdesc(cross, touch){
    const cs = cross.slice().sort(function(a, b){ return a - b; });
    const parts = [];
    if(cs.length) parts.push("Crosses the x-axis at " + cs.map(function(r){ return "x = " + fc_n(r); }).join(" and ") + ".");
    parts.push("Touches the x-axis at x = " + fc_n(touch) + " and turns.");
    return parts.join(" ");
  }
  function fc_fz(t){
    const style = t === 0 ? fc_pick(["z", "z", "rp", "gr", "yn"]) : t === 1 ? fc_pick(["z", "z", "rp", "yn"]) : fc_pick(["z", "z", "rp", "gr", "yn", "yn"]);
    const nm = fc_pick(["f", "g", "h"]);
    // build the zero list and whether to show it expanded
    let zs, expanded = false;
    if(style === "z"){
      if(t === 0){ const u = fc_uniq(2, -6, 6, fc_half()); zs = u.map(function(r){ return [r, 1]; }); }
      else if(t === 1){ const u = fc_uniq(2, -4, 4, false); zs = fc_half() ? [[0, 1], [u[0], 1], [u[1], 1]] : [[0, 1], [u[0], 2]]; expanded = true; }
      else if(fc_half()){ const u = fc_uniq(2, -5, 5, false); zs = [[0, 2], [u[0], 1], [u[1], 1]]; expanded = true; }
      else { const u = fc_uniq(3, -7, 7, false); zs = [[u[0], 2], [u[1], 1], [u[2], 1]]; }
    } else if(style === "rp"){
      if(t === 0){ const u = fc_uniq(2, -6, 6, false); zs = [[u[0], 2], [u[1], 1]]; }
      else if(t === 1){ const u = fc_uniq(2, -4, 4, false); zs = fc_half() ? [[0, 1], [u[0], 2]] : [[u[0], 2]]; expanded = true; }
      else { const u = fc_uniq(2, -5, 5, false); zs = fc_half() ? [[0, 2], [u[0], 1], [u[1], 1]] : [[u[0], 2], [u[1], 1], [fc_ri(-8, 8) === u[0] ? 9 : -9, 1]]; expanded = zs[0][0] === 0; }
    } else if(style === "yn"){
      const yes = fc_half();
      expanded = t > 0 && fc_half();
      const lim = expanded ? 3 : 6;
      if(yes){ const u = fc_uniq(2, -lim, lim, t > 0); zs = t === 1 && fc_half() ? [[u[0], 2]] : [[u[0], 2], [u[1], 1]]; if(t === 2 && !expanded && fc_half()) zs.push([fc_ri(7, 9) * (fc_half() ? 1 : -1), 1]); }
      else { const u = fc_uniq(t === 0 ? 2 : 3, -lim, lim, t > 0); zs = u.map(function(r){ return [r, 1]; }); }
    } else {
      const u = fc_uniq(3, -8, 8, true); const nc = t === 0 ? 1 : fc_ri(1, 2);
      return fc_fzGraph(u[0], u.slice(1, 1 + nc));
    }
    // a cubic with no x to pull out has 4 terms and needs grouping (removed): show those already factored
    if(expanded && zs.reduce(function(n, z){ return n + z[1]; }, 0) > 2 && !zs.some(function(z){ return z[0] === 0; })) expanded = false;
    const Z = fc_zl(zs), P = Z.c;
    const F = expanded ? fc_poly(P) : Z.s, ex = nm + "(x) = " + F;
    const dist = Z.zs.map(function(z){ return z[0]; });
    const rep = Z.zs.filter(function(z){ return z[1] > 1; }).map(function(z){ return z[0]; });
    const hasZero = dist.indexOf(0) >= 0;
    const wk = expanded ? [[ex, "Factor completely"], [nm + "(x) = " + Z.s, hasZero ? "Pull out the GCF, then factor" : "Factor the trinomial"]] : [[ex, "Already factored"]];
    if(style === "z"){
      const R = fc_zt(dist);
      const cands = [fc_zt(dist.map(function(r){ return -r; }))];
      dist.forEach(function(r, i){ if(r !== 0) cands.push(fc_zt(dist.map(function(q, j){ return j === i ? -q : q; }))); });
      if(hasZero && dist.length > 1) cands.push(fc_zt(dist.filter(function(r){ return r !== 0; })));
      const fill = function(){ return fc_zt(dist.map(function(r){ return r + fc_pick([-1, 1]); })); };
      const w = wk.concat([["Set each factor equal to 0", "Zero product rule"], [R.s, rep.length ? "A squared factor still gives one zero" : "Solve each factor"]]);
      return { q: "Find the zeros of " + ex, ex: ex, c: R.s, w: fc_cho(R, cands, fill, fc_eqSet), why: "Each factor equal to 0 gives a zero: " + R.s + ".", walk: w.slice(0, 5), _style: "z", _zs: zs };
    }
    if(style === "rp"){
      const r = rep[0], R = fc_xo(r);
      const others = dist.filter(function(d){ return d !== r; });
      const cands = others.map(fc_xo).concat(r !== 0 ? [fc_xo(-r)] : [], others.map(function(o){ return fc_xo(-o); }));
      const fill = function(){ return fc_xo(fc_ri(-9, 9)); };
      const w = wk.concat([[(r === 0 ? "x" : "(" + fc_poly([1, -r]) + ")") + "²", "This factor appears twice"], [R.s, "A squared factor means a repeated zero"]]);
      return { q: "Which zero of " + ex + " is repeated?", ex: ex, c: R.s, w: fc_cho(R, cands, fill, fc_eqSet), why: "The factor " + (r === 0 ? "x" : "(" + fc_poly([1, -r]) + ")") + " is squared, so x = " + fc_n(r) + " is repeated.", walk: w.slice(0, 5), words: 1, _style: "rp", _zs: zs };
    }
    // yes / no
    return fc_fzYN(ex, wk, dist, rep, zs);
  }
  function fc_fzYN(ex, wk, dist, rep, zs, graph){
    let R, cands;
    const yes = rep.length > 0;
    const mk = function(s, set){ return { s: s, set: set }; };
    if(yes){
      const r = rep[0]; R = mk("Yes, x = " + fc_n(r), [r]);
      cands = [mk("No", [])].concat(dist.filter(function(d){ return d !== r; }).map(function(d){ return mk("Yes, x = " + fc_n(d), [d]); }), r !== 0 ? [mk("Yes, x = " + fc_n(-r), [-r])] : []);
    } else {
      R = mk("No", []);
      cands = dist.map(function(d){ return mk("Yes, x = " + fc_n(d), [d]); }).concat(dist.map(function(d){ return mk("Yes, x = " + fc_n(-d), [-d]); }));
    }
    const fill = function(){ return mk("Yes, x = " + fc_n(fc_ri(-9, 9)), [99]); };
    const eqs = function(a, b){ return a.s === b.s; };
    const w = wk.concat(yes ? [["Look for a squared factor", "Squared factor = repeated zero"], [R.s, "That zero is repeated"]] : [["Every factor appears once", "No squared factor"], [R.s, "No repeated zero"]]);
    return { q: "Does " + (graph ? "f" : ex.split("(")[0]) + "(x) = 0 have a repeated real solution?", ex: ex, c: R.s, w: fc_cho(R, cands, fill, eqs), why: yes ? "The factor for x = " + fc_n(rep[0]) + " is squared, so it is repeated." : "Every zero comes from a factor that appears once, so none repeat.", walk: w.slice(0, 5), words: 1, _style: "yn", _zs: zs };
  }
  function fc_fzGraph(touch, cross){
    const ex = fc_gdesc(cross, touch);
    const dist = cross.concat([touch]);
    if(fc_half()){
      const R = fc_xo(touch);
      const cands = cross.map(fc_xo).concat([{ s: "None of them", set: [] }, { s: "All of them", set: [] }], touch !== 0 ? [fc_xo(-touch)] : []);
      const fill = function(){ return fc_xo(fc_ri(-9, 9)); };
      const eqs = function(a, b){ return a.s === b.s || (a.set.length === 1 && b.set.length === 1 && a.set[0] === b.set[0]); };
      return { q: "Read the graph description. Which zero is repeated?", ex: ex, c: R.s, w: fc_cho(R, cands, fill, eqs), why: "A graph that touches the axis and turns has a repeated zero: x = " + fc_n(touch) + ".",
        walk: [[ex, "Read what the graph does"], ["Crosses = one factor", "A crossing zero is not repeated"], ["Touches and turns = squared factor", "A touch means repeated"], [R.s, "The touch is the repeated zero"]], words: 1, _style: "gr", _zs: [[touch, 2]].concat(cross.map(function(r){ return [r, 1]; })) };
    }
    // graph yes/no, "crosses at" all zeros or one touching
    const allCross = fc_half();
    const zs = allCross ? dist.map(function(r){ return [r, 1]; }) : [[touch, 2]].concat(cross.map(function(r){ return [r, 1]; }));
    const rep = allCross ? [] : [touch];
    let d2;
    if(allCross){
      const cs = dist.slice().sort(function(a, b){ return a - b; });
      d2 = "Crosses the x-axis at " + cs.map(function(r){ return "x = " + fc_n(r); }).join(", ") + ". It never touches and turns.";
    } else d2 = ex;
    return fc_fzYN(d2, [[d2, "Read what the graph does"]], dist, rep, zs, true);
  }

  // ---------- skill objects ----------
  const SK = [];

  // === ffac ===
  SK.push({
    key: "ffac", tag: "Factor quadratics", hw: "#9-12",
    rule: "Pull out the <b>GCF</b> first. Then find two numbers that <b>multiply to c</b> and <b>add to b</b>. A difference of squares splits as a² − b² = (a + b)(a − b).",
    ex: "x² − 8x + 12<br>= (x − 2)(x − 6)",
    gen: fc_ffac,
    lessons: [
      { hw: "Final #9-12 · Factoring", t: "Find two numbers", rule: "Find two numbers that multiply to c and add to b. Those are the numbers in the factors.",
        prob: "x² − 8x + 12",
        steps: [["x² − 8x + 12", "c = 12 and b = −8"], ["−2 · −6 = 12", "They multiply to c"], ["−2 + −6 = −8", "They add to b"], ["(x − 2)(x − 6)", "Write the factors"], ["x² − 6x − 2x + 12 = x² − 8x + 12", "Multiply back to check"]],
        chk: { q: "Factor x² + 5x + 6", o: ["(x + 2)(x + 3)", "(x − 2)(x − 3)", "(x + 1)(x + 6)", "(x + 5)(x + 1)"], a: 0, why: "2 · 3 = 6 and 2 + 3 = 5." } },
      { hw: "Final #10 · When a is not 1", t: "Split the middle term", rule: "Multiply a · c. Find two numbers that multiply to a · c and add to b. Split the middle term, then group.",
        prob: "2x² − x − 6",
        steps: [["2x² − x − 6", "a · c = 2 · −6 = −12"], ["−4 · 3 = −12", "They multiply to −12"], ["−4 + 3 = −1", "They add to b = −1"], ["2x² − 4x + 3x − 6", "Split the middle term"], ["2x(x − 2) + 3(x − 2)", "Factor each pair"], ["(2x + 3)(x − 2)", "Pull out the common factor"]],
        chk: { q: "Factor 2x² + 7x + 3", o: ["(2x + 1)(x + 3)", "(2x + 3)(x + 1)", "(2x − 1)(x − 3)", "(2x + 7)(x + 3)"], a: 0, why: "a · c = 6. 1 and 6 add to 7. Split: 2x² + x + 6x + 3, then group." } }
    ],
    lt: [
      function(){ const p = fc_nzr(-7, 7), q = fc_nzr(-7, 7), P = [1, p + q, p * q]; const m = fc_half() ? [p, q] : fc_pick([[-p, -q], [p, -q], [-p, q]]); const r = fc_ltExp(P, [[1, m[0]], [1, m[1]]]); return { s: r.s, t: r.t, why: r.why }; },
      function(){ const k = fc_ri(2, 10), P = [1, 0, fc_half() ? -k * k : k * k]; const it = fc_half() ? [[1, k], [1, -k]] : fc_pick([[[1, -k], [1, -k]], [[1, k], [1, k]]]); const r = fc_ltExp(P, it); return { s: r.s, t: r.t, why: r.why }; },
      function(){ const g = fc_ri(2, 5), p = fc_nzr(-6, 6), q = fc_nzr(-6, 6), P = [1, p + q, p * q].map(function(k){ return g * k; }); const it = fc_half() ? [fc_mon(g, 0), [1, p], [1, q]] : fc_pick([[[1, p], [1, q]], [fc_mon(g, 0), [1, -p], [1, -q]], [[g, p], [1, q]]]); const r = fc_ltExp(P, it); return { s: r.s, t: r.t, why: r.why }; },
      function(){ const g = fc_ri(2, 5), k = fc_pick([2, 3, 5, 6, 7]), P = [g, 0, -g * k, 0]; const it = fc_half() ? [fc_mon(g, 1), [1, 0, -k]] : fc_pick([[fc_mon(g, 1), [1, 0, -g * k]], [fc_mon(g, 0), [1, 0, -k]]]); const r = fc_ltExp(P, it); return { s: r.s, t: r.t, why: r.why }; },
      function(){ const L = fc_lead(), p = L[0], q = L[1], r0 = L[2], s = L[3], P = fc_mul([p, q], [r0, s]); const it = fc_half() ? [[p, q], [r0, s]] : fc_pick([[[p, s], [r0, q]], [[p, -q], [r0, -s]]]); const r = fc_ltExp(P, it); return { s: r.s, t: r.t, why: r.why }; },
      function(){ const u = fc_nzr(-9, 9), v = fc_nzr(-9, 9), c = u * v, b = u + v; const bb = fc_half() ? b : b + fc_pick([-2, -1, 1, 2]); const t = u + v === bb; return { s: fc_n(u) + " and " + fc_n(v) + " multiply to " + fc_n(c) + " and add to " + fc_n(bb), t: t, why: "Their sum is " + fc_n(b) + " and their product is " + fc_n(c) + "." }; },
      function(){ const k = fc_ri(2, 9); const t = fc_half(); return { s: "x² " + (t ? FC_M : "+") + " " + k * k + " can be factored as (x + " + k + ")(x " + FC_M + " " + k + ")", t: t, why: t ? "Difference of squares: a² − b² = (a + b)(a − b)." : "A sum of squares does not factor into real linear factors." }; }
    ]
  });

  // === fqsol ===
  SK.push({
    key: "fqsol", tag: "Solve quadratics", hw: "#13-16",
    rule: "<b>Factor</b>: get 0 on one side, factor, set each factor to 0. <b>Square roots</b>: get the square alone, then take ±√. If a ≠ 1, split the middle term to factor.",
    ex: "x² + 6x = 16<br>(x − 2)(x + 8) = 0<br>x = 2 or x = −8",
    gen: fc_fqsol,
    lessons: [
      { hw: "Final #13-14 · Solve by factoring", t: "Zero on one side, then factor", rule: "Move every term to one side so it equals 0. Factor. Then set each factor to 0 and solve.",
        prob: "x² + 6x = 16",
        steps: [["x² + 6x = 16", "Not zero yet"], ["x² + 6x − 16 = 0", "Subtract 16 from both sides"], ["(x − 2)(x + 8) = 0", "Factor"], ["x − 2 = 0 or x + 8 = 0", "Set each factor to 0"], ["x = 2 or x = −8", "Solve each one"]],
        chk: { q: "Solve x² − 5x + 6 = 0", o: ["x = 2 or x = 3", "x = −2 or x = −3", "x = 1 or x = 6", "x = 5 or x = −6"], a: 0, why: "(x − 2)(x − 3) = 0, so x = 2 or x = 3." } },
      { hw: "Final #15-16 · Square roots", t: "Undo the square with ±√", rule: "Get the square alone. Take the square root of both sides and keep both signs, ±. Then undo any shift.",
        prob: "(x − 3)² = 7",
        steps: [["(x − 3)² = 7", "The square is already alone"], ["x − 3 = ±√7", "Square root, both signs"], ["x = 3 ± √7", "Add 3 to both sides"]],
        chk: { q: "Solve 2x² − 32 = 0", o: ["x = ±4", "x = 4", "x = ±16", "x = ±8"], a: 0, why: "2x² = 32, so x² = 16. Then x = ±4." } }
    ],
    lt: [
      function(){ const r = fc_nzr(-8, 8), s = fc_nzr(-8, 8), P = [1, -(r + s), r * s]; const z = fc_half() ? r : fc_pick([-r, r + 1, s + 2]); const e = fc_ev(P, z); return { s: "x = " + fc_n(z) + " is a solution of " + fc_poly(P) + " = 0", t: e === 0, why: "Plugging in gives " + fc_n(e) + (e === 0 ? ", which is 0." : ", not 0.") }; },
      function(){ const p = fc_nzr(-8, 8), q = fc_nzr(-8, 8); let a = [-p, -q]; if(!fc_half()) a = fc_pick([[p, -q], [-p, q], [p, q]]); const ok = fc_eqSet({ set: a }, { set: [-p, -q] }); return { s: "(" + fc_poly([1, p]) + ")(" + fc_poly([1, q]) + ") = 0 gives x = " + fc_n(a[0]) + " or x = " + fc_n(a[1]), t: ok, why: "Each factor equals 0 at x = " + fc_n(-p) + " and x = " + fc_n(-q) + "." }; },
      function(){ const n = fc_ri(2, 12), k = n * n, m = fc_half() ? n : fc_pick([k, n + 1, k / 2 | 0 || 1]); return { s: "x² = " + k + " means x = ±" + m, t: m * m === k, why: m * m === k ? m + "² = " + k + ", and both signs work." : m + "² = " + m * m + ", not " + k + "." }; },
      function(){ const a = fc_ri(2, 6), n = fc_ri(2, 9), m = fc_half() ? n : fc_pick([a * n, n * n, n + 1]); return { s: a + "x² − " + a * n * n + " = 0 gives x = ±" + m, t: a * m * m === a * n * n, why: "Divide by " + a + ": x² = " + n * n + ", so x = ±" + n + "." }; },
      function(){ const h = fc_nzr(-8, 8), k = fc_pick([2, 3, 5, 6, 7]), h2 = fc_half() ? h : -h; return { s: "(" + fc_poly([1, -h]) + ")² = " + k + " gives x = " + fc_n(h2) + " ± √" + k, t: h2 === h, why: "x " + (h > 0 ? FC_M : "+") + " " + Math.abs(h) + " = ±√" + k + ", so x = " + fc_n(h) + " ± √" + k + "." }; },
      function(){ const b = fc_ri(2, 9), d = fc_half() ? 0 : fc_ri(2, 20); return { s: "x(x + " + b + ") = " + d + ", so x = " + d + " or x + " + b + " = " + d, t: d === 0, why: "The zero product rule only works when the product is 0." }; },
      function(){ const k = fc_ri(-9, 9); return { s: "x² = " + fc_n(k) + " has no real solution", t: k < 0, why: k < 0 ? "A square is never negative." : k === 0 ? "x = 0 works." : "x = ±√" + k + " works." }; }
    ]
  });

  // === fcube ===
  SK.push({
    key: "fcube", tag: "Cubes and grouping", hw: "#41-44",
    rule: "<b>a³ ± b³ = (a ± b)(a² ∓ ab + b²)</b>: Same, Opposite, Always Positive. Four terms: <b>group</b> in pairs, pull out the common factor, then keep factoring.",
    ex: "x³ + 125<br>= (x + 5)(x² − 5x + 25)",
    gen: fc_fcube,
    lessons: [
      { hw: "Final #41-42 · Sum and difference of cubes", t: "Same, Opposite, Always Positive", rule: "Find a and b so the terms are a³ and b³. Then (a + b)(a² − ab + b²) for a sum, and (a − b)(a² + ab + b²) for a difference.",
        prob: "x³ + 125",
        steps: [["x³ + 125", "Both are cubes: x³ and 5³"], ["a = x, b = 5", "Name a and b"], ["(a + b)(a² − ab + b²)", "Sum of cubes pattern"], ["(x + 5)(x² − 5x + 25)", "Plug in a and b"]],
        chk: { q: "Factor y³ − 27", o: ["(y − 3)(y² + 3y + 9)", "(y + 3)(y² − 3y + 9)", "(y − 3)(y² − 3y + 9)", "(y − 3)³"], a: 0, why: "Difference of cubes: same sign first, opposite sign in the middle, last term positive." } },
      { hw: "Final #43-44 · Factor by grouping", t: "Group four terms in pairs", rule: "Split four terms into two pairs. Factor each pair. If both leave the same bracket, pull it out. Then check for more factoring.",
        prob: "x³ − 8x² − 4x + 32",
        steps: [["x³ − 8x² − 4x + 32", "Four terms: group in pairs"], ["x²(x − 8) − 4(x − 8)", "Factor each pair"], ["(x − 8)(x² − 4)", "Pull out the common bracket"], ["(x − 8)(x − 2)(x + 2)", "x² − 4 is a difference of squares"]],
        chk: { q: "Factor x³ + 3x² + 2x + 6", o: ["(x + 3)(x² + 2)", "(x + 3)(x² − 2)", "(x − 3)(x² + 2)", "(x + 2)(x² + 3)"], a: 0, why: "x²(x + 3) + 2(x + 3) = (x + 3)(x² + 2)." } }
    ],
    lt: [
      function(){ const k = fc_ri(1, 6), s = fc_half() ? 1 : -1, P = [1, 0, 0, s * k * k * k]; const m = fc_half() ? -s * k : s * k; const it = [[1, s * k], [1, m, k * k]]; const r = fc_ltExp(P, it); return { s: r.s, t: r.t, why: r.why }; },
      function(){ const k = fc_ri(1, 6), s = fc_half() ? 1 : -1, P = [1, 0, 0, s * k * k * k]; const it = fc_half() ? [[1, s * k], [1, -s * k, k * k]] : fc_pick([[[1, s * k], [1, s * k], [1, s * k]], [[1, s * k], [1, -s * k, -k * k]]]); const r = fc_ltExp(P, it); return { s: r.s, t: r.t, why: r.why }; },
      function(){ const m = fc_ri(2, 3), k = fc_ri(1, 4), v = fc_pick(["x", "y", "t"]), P = [m * m * m, 0, 0, -k * k * k]; const it = fc_half() ? [[m, -k], [m * m, m * k, k * k]] : [[m, -k], [m, m * k, k * k]]; const r = fc_ltExp(P, it, v); return { s: r.s, t: r.t, why: r.why }; },
      function(){ const k = fc_ri(1, 5), P = [1, 0, 0, k * k * k]; const it = fc_half() ? [[1, k], [1, k], [1, k]] : [[1, k], [1, -k, k * k]]; const r = fc_ltExp(P, it); return { s: r.s, t: r.t, why: r.why }; },
      function(){ let a, k; do { a = fc_nzr(-5, 5); k = fc_ri(2, 4); } while(Math.abs(a) === k); const P = [1, a, -k * k, -a * k * k]; const it = fc_half() ? [[1, a], [1, -k], [1, k]] : fc_pick([[[1, -a], [1, -k], [1, k]], [[1, a], [1, -k], [1, -k]]]); const r = fc_ltExp(P, it); return { s: r.s, t: r.t, why: r.why }; },
      function(){ const a = fc_nzr(-9, 9), m = fc_pick([2, 3, 4, 5, 7, 9, 16, 25]); const sq = Math.round(Math.sqrt(m)) * Math.round(Math.sqrt(m)) === m; return { s: "(x " + (a < 0 ? FC_M + " " + (-a) : "+ " + a) + ")(x² " + FC_M + " " + m + ") is completely factored", t: !sq, why: sq ? "x² − " + m + " is a difference of squares, so it splits more." : "x² − " + m + " does not split into whole-number factors." }; },
      function(){ const p = fc_ri(2, 4), q = fc_nzr(-5, 5), r = fc_ri(1, 6), P = [p, q, p * r, q * r]; const it = fc_half() ? [[p, q], [1, 0, r]] : fc_pick([[[p, q], [1, 0, -r]], [[p, -q], [1, 0, r]]]); const x = fc_ltExp(P, it, "y"); return { s: x.s, t: x.t, why: x.why }; }
    ]
  });

  // === fzero ===
  SK.push({
    key: "fzero", tag: "Zeros and repeats", hw: "#45-46",
    rule: "Factor, then set each factor to 0 to find the zeros. A factor that appears <b>twice</b> gives a <b>repeated</b> zero. On a graph, <b>touching and turning</b> means repeated; <b>crossing</b> means not.",
    ex: "h(x) = x⁴ − 9x³ + 18x²<br>= x²(x − 3)(x − 6)<br>zeros: 0 (repeated), 3, 6",
    gen: fc_fz,
    lessons: [
      { hw: "Final #46 · Zeros by factoring", t: "Factor, then set each factor to 0", rule: "Pull out the GCF, factor the rest, and set each factor to 0. A squared factor gives a repeated zero.",
        prob: "h(x) = x⁴ − 9x³ + 18x²",
        steps: [["x⁴ − 9x³ + 18x²", "Pull out the GCF x²"], ["x²(x² − 9x + 18)", "Factor the trinomial"], ["x²(x − 3)(x − 6)", "Multiply to 18, add to 9"], ["x² = 0, x − 3 = 0, x − 6 = 0", "Set each factor to 0"], ["Zeros: 0 (repeated), 3, 6", "x² gives the zero 0 twice"]],
        chk: { q: "Which zero of f(x) = x²(x − 5) is repeated?", o: ["x = 0", "x = 5", "x = −5", "None of them"], a: 0, why: "x² is a squared factor, so x = 0 is repeated." } },
      { hw: "Final #45 · Read a graph", t: "Cross or touch?", rule: "Where a graph crosses the x-axis, the zero is not repeated. Where it touches the axis and turns around, the zero is repeated.",
        prob: "Crosses at −3, touches at 2",
        steps: [["Crosses at x = −3", "One factor (x + 3)"], ["Touches at x = 2 and turns", "Squared factor (x − 2)²"], ["Repeated zero: x = 2", "Touch and turn means repeated"]],
        chk: { q: "A graph crosses at −1 and touches at 4. Which zero is repeated?", o: ["x = 4", "x = −1", "x = 1", "x = −4"], a: 0, why: "The graph touches the axis at 4 and turns, so 4 is repeated." } }
    ],
    lt: [
      function(){ const p = fc_nzr(-7, 7), q = fc_nzr(-7, 7); let a = [-p, -q]; if(!fc_half()) a = fc_pick([[p, -q], [-p, q], [p, q]]); const ok = fc_eqSet({ set: a }, { set: [-p, -q] }); return { s: "The zeros of (" + fc_poly([1, p]) + ")(" + fc_poly([1, q]) + ") are " + fc_n(a[0]) + " and " + fc_n(a[1]), t: ok, why: "Each factor equals 0 at x = " + fc_n(-p) + " and x = " + fc_n(-q) + "." }; },
      function(){ const u = fc_uniq(3, -7, 7, true), m = [2, 1, 1].sort(function(){ return Math.random() - 0.5; }); const zs = u.map(function(r, i){ return [r, m[i]]; }); const Z = fc_zl(zs); const z = fc_pick(zs); return { s: "In f(x) = " + Z.s + ", x = " + fc_n(z[0]) + " is a repeated zero", t: z[1] > 1, why: z[1] > 1 ? "That factor is squared." : "That factor appears only once." }; },
      function(){ const u = fc_uniq(2, -6, 6, true), m = [fc_pick([1, 2]), 1]; const zs = [[u[0], m[0]], [u[1], 1]]; const Z = fc_zl(zs); return { s: "The graph of f(x) = " + Z.s + " crosses the x-axis at x = " + fc_n(u[0]), t: m[0] % 2 === 1, why: m[0] % 2 === 1 ? "The factor appears once, so the graph crosses." : "The factor is squared, so the graph touches and turns." }; },
      function(){ const touch = fc_half(); const r = fc_ri(-6, 6); return { s: "The graph " + (touch ? "touches the x-axis at x = " + fc_n(r) + " and turns" : "crosses the x-axis at x = " + fc_n(r)) + ", so " + fc_n(r) + " is a repeated zero", t: touch, why: touch ? "Touch and turn means a repeated zero." : "A crossing zero is not repeated." }; },
      function(){ const r = fc_nzr(-6, 6), s = fc_nzr(-6, 6), P = [1, -(r + s), r * s, 0]; const z = fc_half() ? 0 : fc_pick([r, s, -r, 1]); const e = fc_ev(P, z); return { s: "x = " + fc_n(z) + " is a zero of " + fc_poly(P), t: e === 0, why: "f(" + fc_n(z) + ") = " + fc_n(e) + (e === 0 ? ", so yes." : ", not 0.") }; },
      function(){ const u = fc_uniq(fc_pick([2, 3]), -6, 6, true); const zs = u.map(function(r){ return [r, 1]; }); const Z = fc_zl(zs); const c = fc_pick([2, 3]); return { s: "f(x) = " + Z.s + " has " + c + " different zeros", t: c === u.length, why: "It has " + u.length + " different factors, so " + u.length + " zeros." }; },
      function(){ const a = fc_nzr(-6, 6), b = fc_nzr(-6, 6), rep = fc_half() ? a : b; const P = fc_mul([1, -a], [1, -rep]); return { s: fc_poly(P) + " = 0 has a repeated real solution", t: a === rep, why: a === rep ? "It factors as (x " + (a < 0 ? "+ " + (-a) : FC_M + " " + a) + ")²." : "It has two different solutions: " + fc_n(a) + " and " + fc_n(rep) + "." }; }
    ]
  });

  const U = { skills: SK };
  (window.RRFin = window.RRFin || { units: [] }).units.push(U);
  if(typeof module !== "undefined") module.exports = U;
})();
