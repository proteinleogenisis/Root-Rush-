(function(){
  "use strict";
  const G = {};
  const M = "−";
  const SUPD = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  const UF = { 2: "½", 3: "⅓", 4: "¼", 5: "⅕" };
  const TW = ["", "", "two", "three", "four", "five", "six", "seven", "eight", "nine"];

  // ---------- helpers ----------
  function ri(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(a){ return a[Math.floor(Math.random() * a.length)]; }
  function shuf(a){ a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function gcd(a, b){ a = Math.abs(a); b = Math.abs(b); while(b){ const t = a % b; a = b; b = t; } return a; }
  function num(n){ return n < 0 ? M + (-n) : "" + n; }
  function pf(v){ return v < 0 ? "(" + num(v) + ")" : "" + v; }
  function sup(n){ let s = ""; String(Math.abs(n)).split("").forEach(function(d){ s += SUPD[+d]; }); return (n < 0 ? "⁻" : "") + s; }
  function pw(s, e){ return e === 0 ? "" : e === 1 ? s : s + sup(e); }
  function frac(n, d){ if(d < 0){ n = -n; d = -d; } const g = gcd(n, d) || 1; n /= g; d /= g; return d === 1 ? num(n) : num(n) + "/" + d; }
  function sg(v){ return isFinite(v) ? String(+v.toFixed(6)) : "NaN"; }
  function sgf(f, xs){ return xs.map(function(x){ return sg(f(x)); }).join("|"); }
  function sset(a){ const u = []; a.map(function(v){ return +v.toFixed(6); }).sort(function(p, q){ return p - q; }).forEach(function(v){ if(u[u.length - 1] !== v) u.push(v); }); return u.join(","); }
  function rroot(n, a){ if(a < 0) return n % 2 ? -Math.pow(-a, 1 / n) : NaN; return Math.pow(a, 1 / n); }
  function sym(n){ return n === 2 ? "√" : n === 3 ? "∛" : n === 4 ? "∜" : sup(n) + "√"; }
  function radic(n, v){ return sym(n) + (v < 0 ? "(" + num(v) + ")" : v); }
  function rootName(n){ return n === 2 ? "square root" : n === 3 ? "cube root" : n + "th root"; }
  function term(b, v){ return b === 1 ? v : b === -1 ? M + v : num(b) + v; }
  function tail(k){ return k < 0 ? " " + M + " " + (-k) : " + " + k; }
  function lin(b, c, v){ v = v || "x"; return term(b, v) + (c ? tail(c) : ""); }
  function shiftX(h){ return h > 0 ? "x " + M + " " + h : h < 0 ? "x + " + (-h) : "x"; }
  function polyS(c){ // [1, b, c] quadratic in x
    let s = "x²";
    if(c[1]) s += (c[1] < 0 ? " " + M + " " : " + ") + (Math.abs(c[1]) === 1 ? "" : Math.abs(c[1])) + "x";
    if(c[2]) s += tail(c[2]);
    return s;
  }
  function retry(fn){ for(let i = 0; i < 300; i++){ const r = fn(); if(r) return r; } throw new Error("s3 generator failed"); }
  function pack(o){
    const seen = {}, sig = {}; seen[o.c] = 1; sig[o.csig] = 1;
    const out = [];
    function take(p){ if(!p || out.length >= 3) return; if(seen[p[0]] || sig[p[1]]) return; seen[p[0]] = 1; sig[p[1]] = 1; out.push(p[0]); }
    shuf(o.cands.filter(Boolean)).forEach(take);
    for(let i = 0; i < 200 && out.length < 3 && o.fill; i++) take(o.fill());
    if(out.length < 3) return null;
    const r = { _n: o._n, q: o.q, ex: o.ex, c: o.c, w: out, why: o.why, walk: o.walk };
    if(o.words) r.words = 1;
    return r;
  }
  function prodRows(fs){
    const rows = []; let acc = fs[0];
    for(let i = 1; i < fs.length; i++){ const nx = acc * fs[i]; rows.push([pf(acc) + " · " + pf(fs[i]), num(nx)]); acc = nx; }
    return rows;
  }
  function primeList(n){ const f = []; let d = 2; while(n > 1){ while(n % d === 0){ f.push(d); n /= d; } d++; } return f; }
  function both(l, r, op, l2, r2){ return { t: "both", l: l, r: r, op: op, l2: l2, r2: r2 }; }
  function roots(n, items, out, left){ const v = { t: "roots", n: n, items: items, out: out }; if(left) v.left = left; return v; }
  function calc(rows){ return { t: "calc", rows: rows }; }
  function rep(s, n){ const a = []; for(let i = 0; i < n; i++) a.push(s); return a; }
  function opAdd(k){ return k > 0 ? "− " + k : "+ " + (-k); } // undo "+ k"
  function undoCap(k){ return k > 0 ? "Subtract " + k + " from both sides" : "Add " + (-k) + " to both sides"; }
  function pfs(s){ return s.charAt(0) === M ? "(" + s + ")" : s; }
  function ordP(n){ return n === 3 ? "3rd" : n + "th"; }
  function twoLetters(){
    const pool = ["a", "b", "c", "m", "n", "p", "t", "x", "y", "z"]; const a = pick(pool); let b = pick(pool); while(b === a) b = pick(pool);
    return a < b ? [a, b] : [b, a];
  }
  function cof(c){ return c === 1 ? "" : "" + c; }
  function subst(b, c, x0){
    const bx = b === 1 ? "(" + num(x0) + ")" : b === -1 ? M + "(" + num(x0) + ")" : num(b) + "(" + num(x0) + ")";
    return bx + (c ? tail(c) : "");
  }
  const SX = [-3.5, -2, -0.5, 0.7, 1.5, 2.6, 4, 6.5, 9];

  // ================= froot (#49-55) =================
  function r4950(neg){
    let n, r;
    if(neg){ n = pick([3, 3, 5, 5, 7]); r = n === 3 ? ri(2, 5) : ri(2, 3); }
    else { n = pick([3, 4, 5, 6]); r = n === 3 ? ri(2, 5) : n === 4 ? ri(2, 4) : n === 5 ? ri(2, 5) : ri(2, 3); }
    const rv = neg ? -r : r, a = Math.pow(r, n) * (neg ? -1 : 1);
    const items = rep(num(rv), n);
    const c = num(rv);
    const cands = [];
    if(a % n === 0) cands.push([num(a / n), sg(a / n)]);
    cands.push([num(rv * n), sg(rv * n)]);
    if(neg) cands.push([num(r), sg(r)]); else cands.push([num(-r), sg(-r)]);
    if(n % 2 === 0) cands.push([num(Math.pow(r, n / 2)), sg(Math.pow(r, n / 2))]);
    cands.push([num(r * r), sg(r * r)]);
    const walk = [];
    walk.push([radic(n, a), neg ? "Odd root of a negative number: the answer is negative" : "Find the " + rootName(n) + " of " + a]);
    if(neg){
      walk.push([items.map(pfs).join(" · ") + " = " + num(a), "An odd number of minus signs multiplies to minus", calc(prodRows(rep(rv, n)))]);
      walk.push([sym(n) + "(" + items.map(pfs).join(" · ") + ") = " + num(rv), "One " + num(rv) + " comes out of the root, minus sign kept", roots(n, items, num(rv))]);
    } else {
      walk.push([items.join(" · ") + " = " + a, "Find " + n + " equal factors that multiply to " + a, calc(prodRows(rep(rv, n)))]);
      walk.push([sym(n) + "(" + items.join(" · ") + ") = " + num(rv), n + " equal factors under the " + rootName(n) + ": one comes out", roots(n, items, num(rv))]);
    }
    return pack({ _n: neg ? 50 : 49, q: "Find the nth root of a.", ex: "n = " + n + ", a = " + num(a), c: c, csig: sg(rv), cands: cands,
      fill: function(){ const v = rv + pick([-2, -1, 1, 2, 3]); return [num(v), sg(v)]; },
      why: pf(rv) + " used " + n + " times makes " + num(a) + ", so the " + rootName(n) + " of " + num(a) + " is " + num(rv) + ".", walk: walk });
  }
  function r51(){
    const r = pick([2, 2, 3, 3, 4]); const m = r === 2 ? ri(2, 6) : r === 3 ? ri(2, 4) : ri(2, 3);
    const p = ri(2, 5); if(gcd(p, r) !== 1) return null;
    const base = Math.pow(m, r), ans = Math.pow(m, p); if(ans > 130) return null;
    const cands = [[num(m * p), sg(m * p)], [num(base), sg(base)], [num(base * p), sg(base * p)], [num(Math.pow(m, p - 1)), sg(Math.pow(m, p - 1))], [num(m * r), sg(m * r)]];
    const ex = base + "<sup>" + p + "/" + r + "</sup>";
    const walk = [
      [ex, "Bottom " + r + " is the root, top " + p + " is the power"],
      [sym(r) + base + " = " + m, "Take the " + rootName(r) + " first", roots(r, rep("" + m, r), "" + m)],
      [pf(m) + sup(p) + " = " + ans, "Then raise " + m + " to the power " + p, calc(prodRows(rep(m, p)))],
      [ex + " = " + ans, "Root first, then power: the answer is " + ans, { t: "fexp", base: "" + base, p: "" + p, r: "" + r, root: "" + m, ans: "" + ans, neg: 0 }]
    ];
    return pack({ _n: 51, q: "Evaluate.", ex: ex, c: "" + ans, csig: sg(ans), cands: cands,
      fill: function(){ const v = ans + pick([-3, -2, 2, 3, 4]); return [num(v), sg(v)]; },
      why: "The " + rootName(r) + " of " + base + " is " + m + ", and " + m + " to the power " + p + " is " + ans + ".", walk: walk });
  }
  function r52(){
    const r = pick([3, 3, 3, 5]); const m = r === 3 ? ri(2, 4) : 2; const p = pick([2, 4]);
    const ans = Math.pow(m, p); if(ans > 100) return null;
    const base = -Math.pow(m, r);
    const ex = "(" + num(base) + ")<sup>" + num(-p) + "/" + r + "</sup>";
    const mv = 1 / ans;
    const cands = [[num(ans), sg(ans)], ["−1/" + ans, sg(-mv)], ["1/" + (m * p), sg(1 / (m * p))], [num(-ans), sg(-ans)], ["1/" + Math.pow(m, p - 1), sg(1 / Math.pow(m, p - 1))]];
    const walk = [
      [ex, "Exponent " + num(-p) + "/" + r + ": negative sign, root " + r + ", power " + p],
      [ex + " = 1/(" + num(base) + ")<sup>" + p + "/" + r + "</sup>", "Negative exponent: flip it under 1", { t: "flip", from: ex, stay: "1", move: "(" + num(base) + ")<sup>" + p + "/" + r + "</sup>", out: "1/(" + num(base) + ")<sup>" + p + "/" + r + "</sup>" }],
      [sym(r) + "(" + num(base) + ") = " + num(-m), "Bottom number " + r + " is the root: take it first", roots(r, rep(num(-m), r), num(-m))],
      [pf(-m) + sup(p) + " = " + ans, "Top number " + p + " is the power: raise " + num(-m) + " to it", calc(prodRows(rep(-m, p)))],
      [ex + " = 1/" + ans, "Put " + ans + " under the 1", { t: "fexp", base: num(base), p: "" + p, r: "" + r, root: num(-m), ans: "" + ans, neg: 1 }]
    ];
    return pack({ _n: 52, q: "Evaluate.", ex: ex, c: "1/" + ans, csig: sg(mv), cands: cands,
      fill: function(){ const v = ans + pick([2, 3, 5, 7]); return ["1/" + v, sg(1 / v)]; },
      why: "Flip to 1 over it, then the " + rootName(r) + " of " + num(base) + " is " + num(-m) + " and " + pf(-m) + sup(p) + " is " + ans + ".", walk: walk });
  }
  function dec(v){ return (v < 0 ? M : "") + Math.abs(v).toFixed(2); }
  function r53(){
    const n = pick([3, 5]); const b = ri(-12, 30); if(!b) return null;
    const k = ri(4, 40); const cc = b + k; if(cc < 1) return null;
    const v = Math.round(Math.pow(k, 1 / n) * 100) / 100;
    if(Math.abs(Math.pow(k, 1 / n) - Math.round(Math.pow(k, 1 / n))) < 0.02) return null;
    const ex = "x" + sup(n) + (b > 0 ? " + " + b : " " + M + " " + (-b)) + " = " + cc;
    function d(x){ const y = Math.round(x * 100) / 100; return ["x ≈ " + dec(y), sg(y)]; }
    const cands = [d(rroot(n, cc)), d(rroot(n, cc + b)), d(k / n), d(Math.sqrt(k))];
    const walk = [
      [ex, "Get x" + sup(n) + " alone first"],
      ["x" + sup(n) + " = " + k, undoCap(b), both("x" + sup(n) + (b > 0 ? " + " + b : " " + M + " " + (-b)), "" + cc, opAdd(b), "x" + sup(n), "" + k)],
      ["x = " + sym(n) + k, "Take the " + rootName(n) + " of both sides", both("x" + sup(n), "" + k, sym(n), "x", sym(n) + k)],
      ["x = " + k + "<sup>1/" + n + "</sup> ≈ " + dec(v), "Calculator: type " + k + " ^ (1/" + n + "), then round", calc([[k + "<sup>1/" + n + "</sup>", dec(v)]])]
    ];
    return pack({ _n: 53, q: "Solve for x. Round to two decimals.", ex: ex, c: "x ≈ " + dec(v), csig: sg(v), cands: cands,
      fill: function(){ return d(v + pick([-1, -0.5, 0.5, 1, 2])); },
      why: "x" + sup(n) + " = " + k + ", and the " + rootName(n) + " of " + k + " is about " + dec(v) + ".", walk: walk });
  }
  function r54(){
    const r = pick([2, 2, 3, 3, 4, -2, -3]); const R3 = Math.pow(Math.abs(r), 3);
    const a = ri(2, Math.min(14, Math.floor(400 / R3))); const cc = a * r * r * r;
    const cube = r * r * r;
    const cands = [["x = " + num(cube), sg(cube)], ["x = " + num(-r), sg(-r)], ["x = " + num(r * 3), sg(r * 3)]];
    if(cube % 3 === 0) cands.push(["x = " + num(cube / 3), sg(cube / 3)]);
    const items = rep(num(r), 3);
    const walk = [
      [a + "x³ = " + num(cc), "x³ is multiplied by " + a + ": divide that away first"],
      ["x³ = " + num(cube), "Divide both sides by " + a, both(a + "x³", num(cc), "÷ " + a, "x³", num(cube))],
      ["x = " + radic(3, cube), "Take the cube root of both sides", both("x³", num(cube), "∛", "x", radic(3, cube))],
      ["x = ∛(" + items.map(pfs).join(" · ") + ") = " + num(r), "3 equal factors: one comes out of the root", roots(3, items, num(r))]
    ];
    return pack({ _n: 54, q: "Solve for x.", ex: a + "x³ = " + num(cc), c: "x = " + num(r), csig: sg(r), cands: cands,
      fill: function(){ const v = r + pick([-2, -1, 1, 2]); return ["x = " + num(v), sg(v)]; },
      why: "Divide by " + a + " to get x³ = " + num(cube) + ", then the cube root is " + num(r) + ".", walk: walk });
  }
  function setS(a){ return a.filter(function(v, i){ return a.indexOf(v) === i; }).map(function(v){ return "x = " + num(v); }).join(" or "); }
  function r55(){
    const n = pick([2, 2, 4]); const m = n === 2 ? ri(2, 6) : ri(2, 3);
    const h = pick([-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7]);
    const k = Math.pow(m, n), hi = h + m, lo = h - m;
    const ex = "(" + shiftX(h) + ")" + sup(n) + " = " + k;
    const cands = [[setS([hi]), sset([hi])], [setS([lo]), sset([lo])], [setS([m, -m]), sset([m, -m])], [setS([-h + m, -h - m]), sset([-h + m, -h - m])], [setS([h + k, h - k]), sset([h + k, h - k])]];
    const nm = n === 2 ? "square" : "4th";
    const items = rep("" + m, n);
    const walk = [
      [ex, "Undo the " + (n === 2 ? "square" : "4th power") + " on the whole bracket first"],
      [shiftX(h) + " = ±" + sym(n) + k, "Take the " + nm + " root of both sides; add ±", both("(" + shiftX(h) + ")" + sup(n), "" + k, sym(n), shiftX(h), "±" + sym(n) + k)],
      [shiftX(h) + " = ±" + sym(n) + "(" + items.join(" · ") + ") = ±" + m, n + " equal factors: one comes out of the root", roots(n, items, "" + m)],
      [setS([hi, lo]), "Split into + and −, then solve each", { t: "split", from: shiftX(h) + " = ±" + m, l: [shiftX(h) + " = " + m, "x = " + num(hi)], r: [shiftX(h) + " = " + M + m, "x = " + num(lo)] }]
    ];
    return pack({ _n: 55, q: "Solve for x.", ex: ex, c: setS([hi, lo]), csig: sset([hi, lo]), cands: cands,
      fill: function(){ const a = hi + pick([-2, -1, 1, 2]), b = lo + pick([-2, -1, 1, 2]); return [setS([a, b]), sset([a, b])]; },
      why: "The root of both sides is ±" + m + ", so " + shiftX(h) + " = ±" + m + " and x = " + num(h) + " ± " + m + ".", walk: walk });
  }
  G.froot = function(){
    const k = pick([49, 50, 51, 52, 53, 54, 55]);
    return retry(function(){
      return k === 49 ? r4950(false) : k === 50 ? r4950(true) : k === 51 ? r51() : k === 52 ? r52() : k === 53 ? r53() : k === 54 ? r54() : r55();
    });
  };

  // ================= fprop (#56-63) =================
  function r56(){
    const b = pick([2, 3, 4, 5]); const p = pick([2, 3]), q = pick([2, 3]); const e = p * q;
    const val = Math.pow(b, e); if(val > 4096 || val < 64 || (b === 5 && e > 4) || (e === 9 && b !== 2)) return null;
    const ex = "(" + b + sup(p) + ")" + sup(q);
    const cands = [[String(Math.pow(b, p + q)), sg(Math.pow(b, p + q))], [String(b * e), sg(b * e)], [String(Math.pow(b, p) * q), sg(Math.pow(b, p) * q)], [String(Math.pow(b, p) + Math.pow(b, q)), sg(Math.pow(b, p) + Math.pow(b, q))], [String(b * p * q + b), sg(b * p * q + b)]];
    const copies = rep(b + sup(p), q).join(" · ");
    const exps = rep("" + p, q).join(" + ");
    const rows = []; let s = p; for(let i = 1; i < q; i++){ rows.push([s + " + " + p, "" + (s + p)]); s += p; }
    const walk = [
      [ex, "Outside " + q + ": use " + b + sup(p) + " " + TW[q] + " times"],
      [ex + " = " + copies + " = " + b + "<sup>" + exps + "</sup> = " + b + sup(e), "Same base: add the exponents", calc(rows)],
      [b + sup(e) + " = " + val, "Multiply " + TW[e] + " " + b + "s, one step at a time", calc(prodRows(rep(b, e)))]
    ];
    return pack({ _n: 56, q: "Evaluate.", ex: ex, c: "" + val, csig: sg(val), cands: cands,
      fill: function(){ const v = val + pick([-8, -2, 2, 8, 16]); return ["" + v, sg(v)]; },
      why: "Multiply the exponents: " + p + " · " + q + " = " + e + ", and " + b + sup(e) + " = " + val + ".", walk: walk });
  }
  function r57(){
    const d = pick([2, 2, 2, 3]); const b = d === 2 ? ri(2, 12) : ri(2, 5);
    const e2 = ri(d + 2, 9), e1 = e2 - d; const bd = Math.pow(b, d);
    const ex = b + sup(e1) + "/" + b + sup(e2);
    const cands = [["" + bd, sg(bd)], [M + bd, sg(-bd)], ["1/" + (b * d), sg(1 / (b * d))], [num(-d), sg(-d)], ["1/" + Math.pow(b, d + 1), sg(1 / Math.pow(b, d + 1))]];
    const rows = []; let acc = b; for(let i = 1; i < d; i++){ rows.push([acc + " · " + b, "" + (acc * b)]); acc *= b; }
    const walk = [
      [ex, "Same base on top and bottom"],
      [ex + " = " + b + "<sup>" + e1 + " " + M + " " + e2 + "</sup> = " + b + sup(-d), "Same base: subtract the exponents (top − bottom)", calc([[e1 + " " + M + " " + e2, num(-d)]])],
      [b + sup(-d) + " = 1/" + b + sup(d), "Negative exponent: move it to the bottom", { t: "flip", from: b + sup(-d), stay: "1", move: b + sup(d), out: "1/" + b + sup(d) }],
      ["1/" + b + sup(d) + " = 1/" + bd, "Work out " + b + sup(d) + " first", calc(rows)]
    ];
    return pack({ _n: 57, q: "Simplify.", ex: ex, c: "1/" + bd, csig: sg(1 / bd), cands: cands,
      fill: function(){ const v = bd + pick([-1, 1, 2, 5]); return ["1/" + v, sg(1 / v)]; },
      why: e1 + " " + M + " " + e2 + " = " + num(-d) + ", and " + b + sup(-d) + " = 1/" + bd + ".", walk: walk });
  }
  function r58(){
    const c = ri(2, 7), n = ri(2, 5); const L = pick(["a", "b", "m", "n", "t", "x", "y", "z", "k", "p"]);
    const ex = c + L + sup(-n);
    const bot = L + sup(n);
    const cands = [[c + bot, "up"], ["1/(" + c + bot + ")", "dn"], [M + c + bot, "neg"], [M + c + "/" + bot, "negd"], [c + "/" + L, "lost"]];
    const f = function(s){ return s; };
    // sigs by value at L=2 and L=3
    function v(fn){ return sg(fn(2)) + "|" + sg(fn(3)); }
    const sigs = { up: v(function(x){ return c * Math.pow(x, n); }), dn: v(function(x){ return 1 / (c * Math.pow(x, n)); }), neg: v(function(x){ return -c * Math.pow(x, n); }), negd: v(function(x){ return -c / Math.pow(x, n); }), lost: v(function(x){ return c / x; }) };
    const cs = cands.map(function(p){ return [p[0], sigs[p[1]]]; });
    const walk = [
      [ex, "The " + num(-n) + " belongs only to " + L + ", not the " + c],
      [L + sup(-n) + " = 1/" + bot, "Negative exponent: " + L + " goes to the bottom", { t: "flip", from: L + sup(-n), stay: "1", move: bot, out: "1/" + bot }],
      [ex + " = " + c + "/" + bot, "The " + c + " has no minus, so it stays on top", { t: "flip", from: ex, stay: "" + c, move: bot, out: c + "/" + bot }]
    ];
    void f;
    return pack({ _n: 58, q: "Simplify. Use positive exponents.", ex: ex, c: c + "/" + bot, csig: v(function(x){ return c / Math.pow(x, n); }), cands: cs,
      fill: function(){ const k = c + pick([1, 2, 3]); return [k + "/" + bot, v(function(x){ return k / Math.pow(x, n); })]; },
      why: "Only " + L + " has the negative exponent, so " + L + sup(n) + " moves to the bottom and the " + c + " stays on top.", walk: walk });
  }
  function r59(){
    const n = pick([2, 2, 3]); const c = n === 2 ? ri(2, 5) : ri(2, 4); const L = pick(["a", "b", "m", "n", "t", "x", "y", "z", "k", "p"]);
    const cn = Math.pow(c, n);
    const ex = "(" + c + L + ")" + sup(-n);
    function v(fn){ return sg(fn(2)) + "|" + sg(fn(3)); }
    const cands = [
      ["1/(" + c + L + sup(n) + ")", v(function(x){ return 1 / (c * Math.pow(x, n)); })],
      ["1/(" + (c * n) + L + sup(n) + ")", v(function(x){ return 1 / (c * n * Math.pow(x, n)); })],
      [cn + L + sup(n), v(function(x){ return cn * Math.pow(x, n); })],
      [c + "/" + L + sup(n), v(function(x){ return c / Math.pow(x, n); })],
      ["1/(" + cn + L + ")", v(function(x){ return 1 / (cn * x); })],
      [M + "1/(" + cn + L + sup(n) + ")", v(function(x){ return -1 / (cn * Math.pow(x, n)); })]
    ];
    const walk = [
      [ex, "The " + num(-n) + " goes on the whole bracket (" + c + L + ")"],
      [ex + " = 1/(" + c + L + ")" + sup(n), "Negative exponent: the whole bracket goes down", { t: "flip", from: ex, stay: "1", move: "(" + c + L + ")" + sup(n), out: "1/(" + c + L + ")" + sup(n) }],
      ["(" + c + L + ")" + sup(n) + " = " + c + sup(n) + L + sup(n) + " = " + cn + L + sup(n), "The power " + n + " goes on the " + c + " and on " + L, calc(prodRows(rep(c, n)))],
      [ex + " = 1/(" + cn + L + sup(n) + ")", "Put " + cn + L + sup(n) + " under the 1", { t: "flip", from: ex, stay: "1", move: cn + L + sup(n), out: "1/(" + cn + L + sup(n) + ")" }]
    ];
    return pack({ _n: 59, q: "Simplify. Use positive exponents.", ex: ex, c: "1/(" + cn + L + sup(n) + ")", csig: v(function(x){ return 1 / (cn * Math.pow(x, n)); }), cands: cands,
      fill: function(){ const k = cn + pick([1, 2, 5]); return ["1/(" + k + L + sup(n) + ")", v(function(x){ return 1 / (k * Math.pow(x, n)); })]; },
      why: "The exponent hits both the " + c + " and " + L + ": " + c + sup(n) + " = " + cn + ", then flip to the bottom.", walk: walk });
  }
  function r60(){
    const p = ri(2, 12), q = ri(2, 12); const N = p * q;
    const pr = primeList(N); const cnt = {}; pr.forEach(function(x){ cnt[x] = (cnt[x] || 0) + 1; });
    let k = 1, s = 1; Object.keys(cnt).forEach(function(x){ const e = cnt[x]; k *= Math.pow(+x, Math.floor(e / 2)); s *= Math.pow(+x, e % 2); });
    if(k < 2 || s < 2 || N > 120) return null;
    const ex = "√" + p + " · √" + q;
    function v(a, b){ return a * Math.sqrt(b); }
    const cands = [["√" + (p + q), sg(Math.sqrt(p + q))], [k * k + "√" + s, sg(v(k * k, s))], [k + "√" + (s * k), sg(v(k, s * k))], [s + "√" + k, sg(v(s, k))], ["" + N, sg(N)], [k + "√" + (s + 1), sg(v(k, s + 1))]];
    const walk = [
      [ex, "Multiply two square roots, then simplify"],
      [ex + " = √(" + p + " · " + q + ") = √" + N, "Multiply the numbers under one root", calc([[p + " · " + q, "" + N]])],
      ["√" + N + " = √(" + pr.join(" · ") + ")", "Break " + N + " into small factors", calc(prodRows(pr))],
      ["√(" + pr.join(" · ") + ") = " + k + "√" + s, "Each pair escapes the root; the rest stays inside", roots(2, pr.map(String), "" + k, "" + s)]
    ];
    return pack({ _n: 60, q: "Multiply and simplify.", ex: ex, c: k + "√" + s, csig: sg(v(k, s)), cands: cands,
      fill: function(){ const a = k + pick([1, 2]); return [a + "√" + s, sg(v(a, s))]; },
      why: p + " · " + q + " = " + N + ", and " + N + " = " + k * k + " · " + s + ", so √" + N + " = " + k + "√" + s + ".", walk: walk });
  }
  function r61(){
    const n = pick([3, 3, 4, 5]); const r = n === 3 ? ri(2, 5) : n === 4 ? ri(2, 3) : 2; const N = Math.pow(r, n);
    function isPow(x){ const t = Math.round(Math.pow(x, 1 / n)); return Math.pow(t, n) === x; }
    const ds = []; for(let a = 2; a < N; a++) if(N % a === 0 && !isPow(a) && !isPow(N / a)) ds.push(a);
    if(!ds.length) return null;
    let a = pick(ds), b = N / a; if(Math.random() < 0.5){ const t = a; a = b; b = t; }
    const ex = sym(n) + a + " · " + sym(n) + b;
    const rn = rootName(n);
    const cands = [["" + N, sg(N)], [sym(n) + (a + b), sg(rroot(n, a + b))], ["" + (r * n), sg(r * n)], ["" + (r + 1), sg(r + 1)]];
    const walk = [
      [ex, "Both are " + rootName(n) + "s, so combine them"],
      [ex + " = " + sym(n) + "(" + a + " · " + b + ") = " + sym(n) + N, "Multiply the numbers under one root", calc([[a + " · " + b, "" + N]])],
      [rep("" + r, n).join(" · ") + " = " + N, "Find " + n + " equal factors that make " + N, calc(prodRows(rep(r, n)))],
      [sym(n) + "(" + rep("" + r, n).join(" · ") + ") = " + r, n + " equal factors: one comes out of the root", roots(n, rep("" + r, n), "" + r)]
    ];
    void rn;
    return pack({ _n: 61, q: "Multiply and simplify.", ex: ex, c: "" + r, csig: sg(r), cands: cands,
      fill: function(){ const v = r + pick([2, 3, 4]); return ["" + v, sg(v)]; },
      why: a + " · " + b + " = " + N + ", and " + r + " used " + n + " times is " + N + ".", walk: walk });
  }
  function r62(){
    const k = ri(2, 6); const Ls = twoLetters(), L1 = Ls[0], L2 = Ls[1];
    const e1 = ri(2, 5), e2 = ri(3, 9); const o1 = e1 % 2, o2 = e2 % 2; if(!o1 && !o2) return null;
    const h1 = e1 >> 1, h2 = e2 >> 1;
    const lf = o1 && o2 ? L1 + L2 : o1 ? L1 : L2;
    const rad = "√" + (lf.length > 1 ? "(" + lf + ")" : lf);
    const ex = "√(" + k * k + pw(L1, e1) + pw(L2, e2) + ")";
    function mk(kk, a1, a2, withRad){ return kk + pw(L1, a1) + pw(L2, a2) + (withRad ? rad : ""); }
    const lfv = function(x, y){ return (o1 && o2) ? x * y : o1 ? x : y; };
    function sigOf(kk, a1, a2, withRad){ return [[2, 3], [1.5, 2.5]].map(function(xy){ return sg(kk * Math.pow(xy[0], a1) * Math.pow(xy[1], a2) * (withRad ? Math.sqrt(lfv(xy[0], xy[1])) : 1)); }).join("|"); }
    function cand(kk, a1, a2, w){ return [mk(kk, a1, a2, w), sigOf(kk, a1, a2, w)]; }
    const cands = [cand(k * k, h1, h2, true), cand(k, h1, h2, false), cand(k, e1 - o1, e2 - o2, true), cand(k, h1 + o1, h2 + o2, false), cand(k, h1, h2 + 1, true), cand(k, h1 + 1, h2, true)];
    const out = k + pw(L1, h1) + pw(L2, h2);
    const total = 2 + e1 + e2;
    const walk = [];
    walk.push([ex, "Variables are positive, so no bars needed"]);
    const itemsAll = [String(k), String(k)].concat(rep(L1, e1), rep(L2, e2));
    if(total <= 12){
      walk.push([k * k + pw(L1, e1) + pw(L2, e2) + " = " + itemsAll.join(" · "), "Write the number and letters as factors", calc([[k + " · " + k, "" + k * k]])]);
      walk.push(["√(" + itemsAll.join(" · ") + ") = " + mk(k, h1, h2, true), "Each pair escapes the root; leftovers stay inside", roots(2, itemsAll, out, lf)]);
    } else {
      walk.push([k + " · " + k + " = " + k * k, "Break the number into a pair", calc([[k + " · " + k, "" + k * k]])]);
      walk.push(["√(" + k + " · " + k + ") = " + k, "The pair escapes the root", roots(2, [String(k), String(k)], String(k))]);
      [[L1, e1], [L2, e2]].forEach(function(le){
        const L = le[0], e = le[1], h = e >> 1, od = e % 2;
        walk.push(["√(" + pw(L, e) + ") = " + pw(L, h) + (od ? "√" + L : ""), "Each pair of " + L + "'s escapes" + (od ? "; one " + L + " stays" : ""), roots(2, rep(L, e), pw(L, h), od ? L : "")]);
      });
      walk.push([k + " · " + pw(L1, h1) + " · " + pw(L2, h2) + rad + " = " + mk(k, h1, h2, true), "Put the pieces together"]);
    }
    return pack({ _n: 62, q: "Simplify. Variables are positive.", ex: ex, c: mk(k, h1, h2, true), csig: sigOf(k, h1, h2, true), cands: cands,
      fill: function(){ const kk = k + pick([1, 2, 3]); return cand(kk, h1, h2, true); },
      why: "Pairs come out of the root: " + out + " escapes and √" + (lf.length > 1 ? "(" + lf + ")" : lf) + " stays.", walk: walk });
  }
  function r63(){
    const m = ri(2, 5); const Ls = twoLetters(), L1 = Ls[0], L2 = Ls[1];
    const e1 = 3 * ri(1, 4), e2 = 3 * ri(1, 4);
    const ex = "∛(" + Math.pow(m, 3) + pw(L1, e1) + pw(L2, e2) + ")";
    function mk(kk, a1, a2){ return cof(kk) + pw(L1, a1) + pw(L2, a2); }
    function sigOf(kk, a1, a2){ return [[2, 3], [1.5, 2.5]].map(function(xy){ return sg(kk * Math.pow(xy[0], a1) * Math.pow(xy[1], a2)); }).join("|"); }
    function cand(kk, a1, a2){ return [mk(kk, a1, a2), sigOf(kk, a1, a2)]; }
    const g1 = e1 / 3, g2 = e2 / 3;
    const cands = [cand(m - 1, g1, g2), cand(m + 1, g1, g2), cand(m, e1, g2), cand(m, g1, e2 - 3), cand(m, g1 + 1, g2), cand(m * 3, g1, g2), cand(m, g1, g2 + 1)];
    if(e2 % 2 === 0) cands.push(cand(m, g1, e2 / 2));
    if((m * m * m) % 3 === 0) cands.push(cand(m * m * m / 3, g1, g2));
    const c = mk(m, g1, g2);
    const walk = [[ex, "Variables are positive, so no bars needed"]];
    const total = 3 + e1 + e2;
    walk.push([m * m * m + " = " + rep("" + m, 3).join(" · "), "Break the number into 3 equal factors", calc(prodRows([m, m, m]))]);
    if(total <= 12){
      const items = rep("" + m, 3).concat(rep(L1, e1), rep(L2, e2));
      walk.push(["∛(" + items.join(" · ") + ") = " + c, "Each group of 3 equal factors comes out once", roots(3, items, c)]);
    } else {
      walk.push(["∛(" + rep("" + m, 3).join(" · ") + ") = " + m, "A group of 3 equal factors comes out once", roots(3, rep("" + m, 3), "" + m)]);
      [[L1, e1], [L2, e2]].forEach(function(le){
        const L = le[0], e = le[1];
        walk.push(["∛(" + pw(L, e) + ") = " + pw(L, e / 3), "Each group of 3 " + L + "'s comes out once", roots(3, rep(L, e), pw(L, e / 3))]);
      });
      walk.push([m + " · " + pw(L1, g1) + " · " + pw(L2, g2) + " = " + c, "Put the pieces together"]);
    }
    return pack({ _n: 63, q: "Simplify. Variables are positive.", ex: ex, c: c, csig: sigOf(m, g1, g2), cands: cands,
      fill: function(){ return cand(m + pick([2, 3, 4]), g1, g2); },
      why: "Divide each exponent by 3 and take the cube root of " + m * m * m + ": that gives " + c + ".", walk: walk });
  }
  G.fprop = function(){
    const k = pick([56, 57, 58, 59, 60, 61, 62, 63]);
    return retry(function(){
      return k === 56 ? r56() : k === 57 ? r57() : k === 58 ? r58() : k === 59 ? r59() : k === 60 ? r60() : k === 61 ? r61() : k === 62 ? r62() : r63();
    });
  };

  // ================= frad (#64-67) =================
  function r64(){
    const t = pick([2, 3, 4, 5, -2, -3]); const a = ri(2, 7), b = ri(2, 5), c = ri(-9, 9); if(!c) return null;
    const cube = t * t * t; if((cube - c) % b) return null;
    const x = (cube - c) / b; if(Math.abs(x) > 70) return null;
    const inner = lin(b, c);
    const ex = a + "∛(" + inner + ") = " + num(a * t);
    function X(n, d){ return ["x = " + frac(n, d), sg(n / d)]; }
    const cands = [X(t - c, b), X(cube + c, b), X(cube - c, 1), X(t * t - c, b), X(-(cube - c), b)];
    const walk = [
      [ex, "Get the cube root alone first"],
      ["∛(" + inner + ") = " + num(t), "Divide both sides by " + a, both(a + "∛(" + inner + ")", num(a * t), "÷ " + a, "∛(" + inner + ")", num(t))],
      [pf(t) + "³ = " + num(cube), "Cube " + num(t) + " first, one multiplication at a time", calc(prodRows([t, t, t]))],
      [inner + " = " + num(cube), "Cube both sides to remove the cube root", both("∛(" + inner + ")", num(t), "cube", inner, num(cube))],
      [term(b, "x") + " = " + num(cube - c), undoCap(c), both(inner, num(cube), opAdd(c), term(b, "x"), num(cube - c))],
      ["x = " + num(x), "Divide both sides by " + b, both(term(b, "x"), num(cube - c), "÷ " + b, "x", num(x))]
    ];
    return pack({ _n: 64, q: "Solve. Check your answers.", ex: ex, c: "x = " + num(x), csig: sg(x), cands: cands,
      fill: function(){ const v = x + pick([-2, -1, 1, 2, 3]); return ["x = " + num(v), sg(v)]; },
      why: "Divide by " + a + ", cube both sides to get " + inner + " = " + num(cube) + ", then solve for x.", walk: walk });
  }
  function r65(){
    const x0 = ri(-4, 9); if(!x0) return null;
    const v = pick([1, 4, 9, 16, 25]);
    const b = ri(-6, 6), d = ri(-6, 6); if(!b || !d || Math.abs(b - d) < 2) return null;
    const c = v - b * x0, e = v - d * x0; if(!c || !e || Math.abs(c) > 25 || Math.abs(e) > 25) return null;
    const s = Math.sqrt(v);
    const L = lin(b, c), R = lin(d, e);
    const ex = "√(" + L + ") = √(" + R + ")";
    function X(n, dd){ return dd === 0 ? null : ["x = " + frac(n, dd), sg(n / dd)]; }
    const cands = [X(-x0, 1), X(e + c, b - d), X(e - c, b + d), X(e + c, b + d), ["No real solution", "none"]];
    const dx = Math.abs(d) === 1 ? "x" : Math.abs(d) + "x";
    const bd = b - d;
    const walk = [
      [ex, "Square roots on both sides: square both to remove them"],
      [L + " = " + R, "Square both sides to remove the roots", both("√(" + L + ")", "√(" + R + ")", "square", L, R)],
      [lin(bd, c) + " = " + num(e), (d < 0 ? "Add " : "Subtract ") + dx + (d < 0 ? " to" : " from") + " both sides", both(L, R, (d < 0 ? "+ " : "− ") + dx, lin(bd, c), num(e))],
      [term(bd, "x") + " = " + num(e - c), undoCap(c), both(lin(bd, c), num(e), opAdd(c), term(bd, "x"), num(e - c))],
      ["x = " + num(x0), "Divide both sides by " + num(bd), both(term(bd, "x"), num(e - c), "÷ " + (bd < 0 ? "(" + num(bd) + ")" : bd), "x", num(x0))],
      ["x = " + num(x0), "Check: put " + num(x0) + " into both square roots", { t: "check", rows: [{ x: num(x0), l: "√(" + subst(b, c, x0) + ") = √" + v + " = " + s, r: "√(" + subst(d, e, x0) + ") = √" + v + " = " + s, ok: 1 }] }]
    ];
    return pack({ _n: 65, q: "Solve. Check your answers.", ex: ex, c: "x = " + num(x0), csig: sg(x0), cands: cands,
      fill: function(){ const w = x0 + pick([-2, -1, 1, 2, 3]); return ["x = " + num(w), sg(w)]; },
      why: "Squaring gives " + L + " = " + R + ", so x = " + num(x0) + ", and both roots equal " + s + ".", walk: walk });
  }
  function r66(){
    const m = pick([2, 3, 4, 4, 5]); const cube = m * m * m; const ds = [];
    for(let b = 2; b <= cube; b++) if(cube % b === 0 && cube / b <= 70) ds.push(b);
    const b = pick(ds); const k = m * m, X = cube / b;
    const ex = "(" + b + "x)<sup>2/3</sup> = " + k;
    function S(vs){ return ["x = " + vs.map(function(v){ return v; }).join(""), ""]; }
    const cands = [["x = " + num(X), sg(X)], ["x = " + num(-X), sg(-X)], ["x = ±" + cube, "pm" + cube], ["x = ±" + frac(m, b), "pm" + sg(m / b)], ["x = ±" + frac(k, b), "pm" + sg(k / b)]];
    void S;
    const ks = k + "<sup>3/2</sup>";
    const walk = [
      [ex, "Undo the 2/3 power with the flipped power 3/2"],
      [b + "x = ±" + ks, "Raise both sides to the 3/2 power; keep ±", both("(" + b + "x)<sup>2/3</sup>", "" + k, "^(3/2)", b + "x", "±" + ks)],
      [b + "x = ±" + ks + " = ±" + cube, "Square root of " + k + " first, then cube it", { t: "fexp", base: "" + k, p: "3", r: "2", root: "" + m, ans: "" + cube, neg: 0 }],
      ["x = ±" + cube + "/" + b + " = ±" + X, "Divide both sides by " + b, both(b + "x", "±" + cube, "÷ " + b, "x", "±" + X)],
      ["x = ±" + X, "Check: both " + X + " and " + M + X + " give " + k, { t: "check", rows: [
        { x: "" + X, l: "(" + b + "(" + X + "))<sup>2/3</sup> = " + cube + "<sup>2/3</sup> = " + k, r: "" + k, ok: 1 },
        { x: M + X, l: "(" + b + "(" + M + X + "))<sup>2/3</sup> = (" + M + cube + ")<sup>2/3</sup> = " + k, r: "" + k, ok: 1 }] }]
    ];
    return pack({ _n: 66, q: "Solve. Check your answers.", ex: ex, c: "x = ±" + X, csig: "pm" + sg(X), cands: cands,
      fill: function(){ const v = X + pick([-2, -1, 1, 2, 4]); return ["x = ±" + v, "pm" + sg(v)]; },
      why: "Raise both sides to 3/2: " + b + "x = ±" + cube + ", so x = ±" + X + ".", walk: walk });
  }
  function r67(){
    const h = pick([-4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7]);
    const none = Math.random() < 0.18;
    const r1 = h + ri(1, 8), r2 = none ? h + ri(1, 8) : h - ri(1, 8);
    if(r1 === r2 || !r1 || !r2) return null;
    const b = r1 + r2 - 2 * h, c = h * h - r1 * r2;
    if(!b || !c || Math.abs(b) > 9 || Math.abs(c) > 45) return null;
    const bigR = Math.max(r1, r2), smR = Math.min(r1, r2);
    const L = lin(b, c), Rt = shiftX(h);
    const ex = "√(" + L + ") = " + Rt;
    const sqS = polyS([1, -2 * h, h * h]), quad = polyS([1, -2 * h - b, h * h - c]);
    const P = r1 * r2, S = r1 + r2;
    function F(r){ return r < 0 ? "(x + " + (-r) + ")" : "(x " + M + " " + r + ")"; }
    function row(r){
      const rad = b * r + c, s = Math.abs(r - h);
      const rhs = (r < 0 ? "(" + num(r) + ")" : "" + r) + (h > 0 ? " " + M + " " + h : " + " + (-h)) + " = " + num(r - h);
      return { x: num(r), l: "√(" + subst(b, c, r) + ") = √" + rad + " = " + s, r: rhs, ok: r - h >= 0 ? 1 : 0 };
    }
    const ans = none ? [bigR, smR] : [r1];
    const bad = none ? null : r2;
    const rows = none ? [row(bigR), row(smR)] : [row(r1), row(r2)];
    const cands = [];
    if(none){
      cands.push([setS([r1]), sset([r1])], [setS([r2]), sset([r2])], [setS([-r1, -r2]), sset([-r1, -r2])], ["No real solution", "none"], [setS([r1, -r2]), sset([r1, -r2])]);
    } else {
      cands.push([setS([r1, r2]), sset([r1, r2])], [setS([r2]), sset([r2])], ["No real solution", "none"], [setS([-r1]), sset([-r1])], [setS([r1, -r2]), sset([r1, -r2])]);
    }
    const walk = [
      [ex, "Square both sides, then solve and check"],
      [L + " = (" + Rt + ")²", "Square both sides", both("√(" + L + ")", Rt, "square", L, "(" + Rt + ")²")],
      [L + " = " + sqS, "Multiply (" + Rt + ")(" + Rt + ") with arrows", { t: "arrows", a: ["x", num(-h)], b: ["x", num(-h)], out: ["x²", term(-h, "x"), term(-h, "x"), num(h * h)] }],
      ["0 = " + quad, "Subtract " + L + " from both sides", both(L, sqS, "− (" + L + ")", "0", quad)],
      ["0 = " + F(smR) + F(bigR), "Two numbers: multiply to " + num(P) + ", add to " + num(-S), { t: "x", top: num(P), bot: num(-S), l: num(-bigR), r: num(-smR), topL: "c", botL: "b" }],
      ["x = " + num(smR) + " or x = " + num(bigR), "Set each bracket to 0 and solve", { t: "split", from: F(smR) + F(bigR) + " = 0", l: [(F(smR)).replace(/[()]/g, "") + " = 0", "x = " + num(smR)], r: [(F(bigR)).replace(/[()]/g, "") + " = 0", "x = " + num(bigR)] }],
      [setS(ans), none ? "Check: both answers work in the original" : "Check: " + num(bad) + " gives " + Math.abs(bad - h) + " and " + num(bad - h) + ", so drop it", { t: "check", rows: rows }]
    ];
    return pack({ _n: 67, q: "Solve. Check your answers.", ex: ex, c: setS(ans), csig: sset(ans), cands: cands,
      fill: function(){ const w = r1 + pick([-2, -1, 1, 2, 3]); return [setS([w]), sset([w])]; },
      why: none ? "Squaring gives x = " + num(smR) + " or x = " + num(bigR) + ", and both make the right side positive." : "x = " + num(r2) + " makes the right side " + num(r2 - h) + ", but a square root is never negative, so it is extraneous.", walk: walk });
  }
  G.frad = function(){
    const k = pick([64, 65, 66, 67]);
    return retry(function(){ return k === 64 ? r64() : k === 65 ? r65() : k === 66 ? r66() : r67(); });
  };

  // ================= finv (#68-70) =================
  const IX = [-3, -1.5, 0.5, 2, 4.5, 7];
  function swapViz(a, b){ return { t: "swap", from: a, to: b }; }
  function finvLinear(){
    if(Math.random() < 0.5){
      const n = pick([2, 3, 4, 5]); const b = ri(-9, 9); if(!b) return null;
      const f = function(x){ return x / n + b; };
      const c = lin(n, -n * b);
      const bt = b > 0 ? "+ " + b : M + " " + (-b);
      function C(s, fn){ return ["f⁻¹(x) = " + s, sgf(fn, IX)]; }
      const cands = [C(lin(n, b), function(x){ return n * x + b; }), C(lin(n, n * b), function(x){ return n * x + n * b; }), C(lin(n, -b), function(x){ return n * x - b; }),
        C(UF[n] + "x" + tail(-b), function(x){ return x / n - b; }), C(lin(-n, -n * b), function(x){ return -n * x - n * b; })];
      const ex = "f(x) = " + UF[n] + "x" + tail(b);
      const walk = [
        ["y = " + UF[n] + "x" + tail(b), "Replace f(x) with y"],
        ["x = " + UF[n] + "y" + tail(b), "Swap x and y", swapViz(["y", "= " + UF[n], "x", bt], ["x", "= " + UF[n], "y", bt])],
        [shiftX(b) + " = " + UF[n] + "y", undoCap(b), both("x", UF[n] + "y" + tail(b), opAdd(b), shiftX(b), UF[n] + "y")],
        [n + "(" + shiftX(b) + ") = y", "Multiply both sides by " + n, both(shiftX(b), UF[n] + "y", "× " + n, n + "(" + shiftX(b) + ")", "y")],
        [lin(n, -n * b) + " = y", "Multiply the " + n + " into both terms", { t: "arrows", a: ["" + n], b: ["x", num(-b)], out: [n + "x", num(-n * b)] }],
        ["f⁻¹(x) = " + c, "Rename y as f⁻¹(x)"]
      ];
      return { _n: 68, ex: ex, c: "f⁻¹(x) = " + c, csig: sgf(function(x){ return n * x - n * b; }, IX), cands: cands, f: f, walk: walk,
        fill: function(){ const k = n * b + pick([-3, -2, 2, 3]); return C(lin(n, k), function(x){ return n * x + k; }); },
        why: "Swap x and y, " + (b > 0 ? "subtract " + b : "add " + (-b)) + " to undo the " + (b > 0 ? "plus" : "minus") + ", then multiply by " + n + " to undo the " + UF[n] + "." };
    }
    const a = ri(2, 6), b = ri(-9, 9); if(!b) return null;
    const bt = b > 0 ? "+ " + b : M + " " + (-b);
    const c = "(" + shiftX(b) + ")/" + a;
    function C(s, fn){ return ["f⁻¹(x) = " + s, sgf(fn, IX)]; }
    const cands = [C("(" + shiftX(-b) + ")/" + a, function(x){ return (x + b) / a; }), C(a + "(" + shiftX(b) + ")", function(x){ return a * (x - b); }), C("x/" + a + tail(-b), function(x){ return x / a - b; }),
      C(lin(a, -b), function(x){ return a * x - b; }), C(M + "(" + shiftX(b) + ")/" + a, function(x){ return -(x - b) / a; })];
    const walk = [
      ["y = " + lin(a, b), "Replace f(x) with y"],
      ["x = " + lin(a, b, "y"), "Swap x and y", swapViz(["y", "= " + a, "x", bt], ["x", "= " + a, "y", bt])],
      [shiftX(b) + " = " + term(a, "y"), undoCap(b), both("x", lin(a, b, "y"), opAdd(b), shiftX(b), term(a, "y"))],
      [c + " = y", "Divide both sides by " + a, both(shiftX(b), term(a, "y"), "÷ " + a, c, "y")],
      ["f⁻¹(x) = " + c, "Rename y as f⁻¹(x)"]
    ];
    return { _n: 68, ex: "f(x) = " + lin(a, b), c: "f⁻¹(x) = " + c, csig: sgf(function(x){ return (x - b) / a; }, IX), cands: cands, walk: walk,
      fill: function(){ const k = b + pick([-3, -2, 2, 3]); return C("(" + shiftX(k) + ")/" + a, function(x){ return (x - k) / a; }); },
      why: "Swap x and y, " + (b > 0 ? "subtract " + b : "add " + (-b)) + " to undo the " + (b > 0 ? "plus" : "minus") + ", then divide by " + a + "." };
  }
  function r68(){
    const o = finvLinear(); if(!o) return null;
    return pack({ _n: 68, q: "Find the inverse of f.", ex: o.ex, c: o.c, csig: o.csig, cands: o.cands, fill: o.fill, why: o.why, walk: o.walk });
  }
  function r69(){
    const a = pick([1, 2, 2, 3, 3, 4]); const h = ri(-5, 6), k = ri(-6, 6); if(!h || !k) return null;
    const ex = "f(x) = " + (a === 1 ? "" : a) + "(" + shiftX(h) + ")²" + tail(k) + ", x ≥ " + num(h);
    const inner = a === 1 ? shiftX(k) : "(" + shiftX(k) + ")/" + a;
    const rt = function(s){ return "√(" + s + ")"; };
    const c = rt(inner) + tail(h);
    const X0 = h + 0.01;
    void X0;
    const DX = [k + 0.5, k + 1.5, k + 3, k + 6, k + 12, k + 30];
    function C(s, fn){ return ["f⁻¹(x) = " + s, sgf(fn, DX)]; }
    const sgn = function(fnv){ return function(x){ return fnv(x); }; };
    void sgn;
    const cands = [
      C(rt(inner) + tail(-h), function(x){ return Math.sqrt((x - k) / a) - h; }),
      C(rt(a === 1 ? shiftX(-k) : "(" + shiftX(-k) + ")/" + a) + tail(h), function(x){ return Math.sqrt((x + k) / a) + h; }),
      ["f⁻¹(x) = ±" + rt(inner) + tail(h), "pm|" + sgf(function(x){ return Math.sqrt((x - k) / a) + h; }, DX)],
      C(M + rt(inner) + tail(h), function(x){ return -Math.sqrt((x - k) / a) + h; })
    ];
    if(a > 1){
      cands.push(C(rt(a + "(" + shiftX(k) + ")") + tail(h), function(x){ return Math.sqrt(a * (x - k)) + h; }));
      cands.push(C(rt(shiftX(k)) + "/" + a + tail(h), function(x){ return Math.sqrt(x - k) / a + h; }));
    }
    const fpre = (a === 1 ? "" : a) + "(" + shiftX(h) + ")²" + tail(k);
    const lead = a === 1 ? "= (" : "= " + a + "(";
    const walk = [["y = " + fpre, "Replace f(x) with y; domain is x ≥ " + num(h)]];
    walk.push(["x = " + (a === 1 ? "" : a) + "(" + shiftX(h).replace("x", "y") + ")²" + tail(k), "Swap x and y", swapViz(["y", lead, "x", (h > 0 ? M + " " + h : "+ " + (-h)) + ")²" + tail(k)], ["x", lead, "y", (h > 0 ? M + " " + h : "+ " + (-h)) + ")²" + tail(k)])]);
    const sq = (a === 1 ? "" : a) + "(" + shiftX(h).replace("x", "y") + ")²";
    walk.push([shiftX(k) + " = " + sq, undoCap(k), both("x", sq + tail(k), opAdd(k), shiftX(k), sq)]);
    if(a > 1) walk.push([inner + " = (" + shiftX(h).replace("x", "y") + ")²", "Divide both sides by " + a, both(shiftX(k), sq, "÷ " + a, inner, "(" + shiftX(h).replace("x", "y") + ")²")]);
    walk.push([rt(inner) + " = " + shiftX(h).replace("x", "y"), "Square root both sides; x ≥ " + num(h) + " means only +", both(inner, "(" + shiftX(h).replace("x", "y") + ")²", "√", rt(inner), shiftX(h).replace("x", "y"))]);
    walk.push([c + " = y", (h > 0 ? "Add " + h + " to both sides" : "Subtract " + (-h) + " from both sides"), both(rt(inner), shiftX(h).replace("x", "y"), h > 0 ? "+ " + h : "− " + (-h), c, "y")]);
    walk.push(["f⁻¹(x) = " + c, "Rename y as f⁻¹(x)"]);
    return pack({ _n: 69, q: "Find the inverse of f.", ex: ex, c: "f⁻¹(x) = " + c, csig: sgf(function(x){ return Math.sqrt((x - k) / a) + h; }, DX), cands: cands,
      fill: function(){ const kk = k + pick([-2, -1, 1, 2]); return C(rt(a === 1 ? shiftX(kk) : "(" + shiftX(kk) + ")/" + a) + tail(h), function(x){ return Math.sqrt((x - kk) / a) + h; }); },
      why: "Swap, " + (k > 0 ? "add " + k : "subtract " + (-k)) + (a === 1 ? "" : ", divide by " + a) + ", take the square root, and keep only + because x ≥ " + num(h) + ".", walk: walk });
  }
  // families for #70: each returns {f, inv, g slips, steps}
  function famA(){
    const a = ri(2, 5), b = ri(-9, 9); if(!b) return null;
    const bt = b > 0 ? "+ " + b : M + " " + (-b);
    const inv = "(" + shiftX(b) + ")/" + a;
    const slips = [["(" + shiftX(-b) + ")/" + a, function(x){ return (x + b) / a; }], [a + "(" + shiftX(b) + ")", function(x){ return a * (x - b); }], ["x/" + a + tail(-b), function(x){ return x / a - b; }], [lin(a, -b), function(x){ return a * x - b; }], [M + inv, function(x){ return -(x - b) / a; }]];
    return { f: lin(a, b), inv: inv, fnInv: function(x){ return (x - b) / a; }, slips: slips,
      steps: [
        ["y = " + lin(a, b), "Replace f(x) with y"],
        ["x = " + lin(a, b, "y"), "Swap x and y", swapViz(["y", "= " + a, "x", bt], ["x", "= " + a, "y", bt])],
        [shiftX(b) + " = " + term(a, "y"), undoCap(b), both("x", lin(a, b, "y"), opAdd(b), shiftX(b), term(a, "y"))],
        [inv + " = y", "Divide both sides by " + a, both(shiftX(b), term(a, "y"), "÷ " + a, inv, "y")]
      ] };
  }
  function famB(){
    const n = pick([3, 5]); const a = pick([1, 2, 3, 3, 4]); const p = ri(-9, 9); if(!p) return null;
    const xn = "x" + sup(n), yp = lin(1, p, "y"), inner = a === 1 ? lin(1, p) : "(" + lin(1, p) + ")/" + a;
    const innerY = a === 1 ? yp : "(" + yp + ")/" + a;
    const inv = term(a, xn) + tail(-p);
    const slips = [[term(a, xn) + tail(p), function(x){ return a * Math.pow(x, n) + p; }], ["(" + lin(a, -p) + ")" + sup(n), function(x){ return Math.pow(a * x - p, n); }], ["(" + shiftX(p) + ")" + sup(n), function(x){ return Math.pow(x - p, n); }],
      [M + "(" + inv + ")", function(x){ return -(a * Math.pow(x, n) - p); }], [M + term(a, xn) + tail(p), function(x){ return -a * Math.pow(x, n) + p; }]];
    if(a > 1){ slips.push([xn + "/" + a + tail(-p), function(x){ return Math.pow(x, n) / a - p; }]); slips.push([xn + tail(-p), function(x){ return Math.pow(x, n) - p; }]); }
    const pre = sym(n) + "(" + inner + ")";
    const head = a === 1 ? "= " + sym(n) + "(" : "= " + sym(n) + "((";
    const tl = (p > 0 ? "+ " + p : M + " " + (-p)) + (a === 1 ? ")" : ")/" + a + ")");
    const steps = [
      ["y = " + pre, "Replace f(x) with y"],
      ["x = " + sym(n) + "(" + innerY + ")", "Swap x and y", swapViz(["y", head, "x", tl], ["x", head, "y", tl])]
    ];
    steps.push([xn + " = " + innerY, "Raise both sides to the " + ordP(n) + " power", both("x", sym(n) + "(" + innerY + ")", "^" + n, xn, innerY)]);
    if(a > 1) steps.push([term(a, xn) + " = " + yp, "Multiply both sides by " + a, both(xn, innerY, "× " + a, term(a, xn), yp)]);
    steps.push([inv + " = y", undoCap(p), both(term(a, xn), yp, opAdd(p), inv, "y")]);
    return { f: pre, inv: inv, fnInv: function(x){ return a * Math.pow(x, n) - p; }, slips: slips, steps: steps };
  }
  function famC(){
    const n = pick([3, 5]); const a = pick([1, 2, 3, 4]); const k = ri(-9, 9); if(!k) return null;
    const xn = "x" + sup(n), yn = "y" + sup(n);
    const f = term(a, xn) + tail(k);
    const inn = a === 1 ? shiftX(k) : "(" + shiftX(k) + ")/" + a;
    const inv = sym(n) + "(" + inn + ")";
    const slips = [[sym(n) + "(" + (a === 1 ? shiftX(-k) : "(" + shiftX(-k) + ")/" + a) + ")", function(x){ return rroot(n, (x + k) / a); }], [M + inv, function(x){ return -rroot(n, (x - k) / a); }],
      [sym(n) + "(" + shiftX(k) + ")" + (a === 1 ? "" : "/" + a), function(x){ return rroot(n, x - k) / a; }], [sym(n) + "(" + shiftX(k) + ")", function(x){ return rroot(n, x - k); }],
      ["(" + inn + ")", function(x){ return (x - k) / a; }], [sym(n) + "(" + term(a, "x") + tail(-k) + ")", function(x){ return rroot(n, a * x - k); }]];
    const frontA = a === 1 ? "= " : "= " + a;
    const steps = [
      ["y = " + f, "Replace f(x) with y"],
      ["x = " + term(a, yn) + tail(k), "Swap x and y", swapViz(["y", frontA, xn, tail(k).trim()], ["x", frontA, yn, tail(k).trim()])],
      [shiftX(k) + " = " + term(a, yn), undoCap(k), both("x", term(a, yn) + tail(k), opAdd(k), shiftX(k), term(a, yn))]
    ];
    if(a > 1) steps.push([inn + " = " + yn, "Divide both sides by " + a, both(shiftX(k), term(a, yn), "÷ " + a, inn, yn)]);
    steps.push([inv + " = y", "Take the " + rootName(n) + " of both sides", both(inn, yn, sym(n), inv, "y")]);
    return { f: f, inv: inv, fnInv: function(x){ return rroot(n, (x - k) / a); }, slips: slips, steps: steps };
  }
  function r70(){
    const fam = retry(function(){ const F = pick([famA, famB, famC]); return F(); });
    const yes = Math.random() < 0.5;
    const sl = shuf(fam.slips).filter(function(s){ return sgf(s[1], DX70) !== sgf(fam.fnInv, DX70); });
    const uniq = []; const seenS = {}; sl.forEach(function(s){ const k = sgf(s[1], DX70); if(!seenS[k]){ seenS[k] = 1; uniq.push(s); } });
    if(uniq.length < 4) return null;
    const gStr = yes ? fam.inv : uniq[0][0];
    const ex = "f(x) = " + fam.f + ", g(x) = " + gStr;
    const NO = function(s, fn){ return ["No, f⁻¹(x) = " + s, "No|" + sgf(fn, DX70)]; };
    let c, csig, cands;
    if(yes){
      c = "Yes, f⁻¹(x) = g(x)"; csig = "Yes";
      cands = uniq.slice(0, 4).map(function(s){ return NO(s[0], s[1]); });
    } else {
      c = "No, f⁻¹(x) = " + fam.inv; csig = "No|" + sgf(fam.fnInv, DX70);
      cands = [["Yes, f⁻¹(x) = g(x)", "Yes"]].concat(uniq.slice(1, 4).map(function(s){ return NO(s[0], s[1]); }));
    }
    const walk = fam.steps.slice();
    walk.push(["f⁻¹(x) = " + fam.inv, "Rename y as f⁻¹(x)"]);
    walk.push([c, yes ? "Same as g(x), so they are inverses" : "It differs from g(x), so they are not inverses"]);
    return pack({ _n: 70, q: "Are f and g inverses of each other?", ex: ex, c: c, csig: csig, cands: cands, words: 1, fill: null,
      why: yes ? "Undoing f step by step gives g(x), so they are inverses." : "Undoing f gives " + fam.inv + ", which is not g(x).", walk: walk });
  }
  const DX70 = [-2.5, -1, 0.6, 1.7, 3.2, 5.5, 9];
  G.finv = function(){
    const k = pick([68, 69, 70]);
    return retry(function(){ return k === 68 ? r68() : k === 69 ? r69() : r70(); });
  };

  Object.assign(window.RRSheet = window.RRSheet || {}, G);
  if (typeof module !== "undefined") module.exports = G;
})();
