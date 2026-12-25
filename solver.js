/* Root Rush homework checker. Plain script: sets globalThis.RRSolve = {solve, parse}.
   Loads in Node (no DOM). Exact answers for Chapter 5 work: roots, rational exponents,
   simplest radical form (incl. rationalizing), like radicals, and equations like
   2(x + 3)^3 - 5 = 49. Variables are assumed positive.
   Chapter 6 (logs, e, a letter in the exponent) is the second half: solve6. */
(function () {
  "use strict";
  var MAX_INT = 1e15;        // bigger numbers than this fall back to decimals
  var MAX_TERMS = 40;        // largest sum we keep exact
  var DECIMALS = 2;          // decimal answer shown to this many places (homework rounds to two)
  var DECIMALS6 = 3;         // same, for Chapter 6 (logs, e, exponential equations)

  function Fail(msg) { this.msg = msg; }

  // ---------- rationals ----------
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function Q(n, d) {
    if (d === undefined) d = 1;
    if (d === 0) throw new Fail("Dividing by zero");
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(n, d) || 1; n /= g; d /= g;
    if (Math.abs(n) > MAX_INT || d > MAX_INT || !Number.isInteger(n) || !Number.isInteger(d)) throw new Fail("big");
    return { n: n, d: d };
  }
  function qadd(a, b) { return Q(a.n * b.d + b.n * a.d, a.d * b.d); }
  function qmul(a, b) { return Q(a.n * b.n, a.d * b.d); }
  function qdiv(a, b) { return Q(a.n * b.d, a.d * b.n); }
  function qneg(a) { return { n: -a.n, d: a.d }; }
  function qfloor(a) { return Math.floor(a.n / a.d); }
  function qeq(a, b) { return a.n === b.n && a.d === b.d; }
  function qstr(a) { return a.d === 1 ? String(a.n) : a.n + "/" + a.d; }

  function factor(n) {
    var f = {}, p = 2;
    while (n > 1 && p * p <= n) { while (n % p === 0) { f[p] = (f[p] || 0) + 1; n /= p; } p += p === 2 ? 1 : 2; }
    if (n > 1) f[n] = (f[n] || 0) + 1;
    return f;
  }

  // ---------- exact values ----------
  // A monomial: k (rational) * product of primes^e (0 < e < 1) * product of vars^e (any rational).
  // A value is a sum of monomials with distinct (rad, vars) parts.
  function mono(k, rad, vars) { return { k: k, rad: rad || {}, vars: vars || {} }; }
  function monoKey(m) {
    var a = Object.keys(m.rad).sort(function (x, y) { return x - y; }).map(function (p) { return p + "^" + qstr(m.rad[p]); });
    var b = Object.keys(m.vars).sort().map(function (v) { return v + "^" + qstr(m.vars[v]); });
    return a.join("*") + "|" + b.join("*");
  }
  function collect(terms) {
    var map = {}, order = [];
    terms.forEach(function (m) {
      if (m.k.n === 0) return;
      var key = monoKey(m);
      if (map[key]) map[key].k = qadd(map[key].k, m.k); else { map[key] = mono(m.k, m.rad, m.vars); order.push(key); }
    });
    var out = order.map(function (k) { return map[k]; }).filter(function (m) { return m.k.n !== 0; });
    if (out.length > MAX_TERMS) throw new Fail("big");
    return out;
  }
  function rat(q) { return [mono(q)]; }
  // Build a monomial from k and a list of (prime, rational exponent) pieces: whole parts move into k.
  function normMono(k, primeExps, vars) {
    var rad = {};
    Object.keys(primeExps).forEach(function (p) {
      var e = primeExps[p]; if (e.n === 0) return;
      var w = qfloor(e), fr = qadd(e, Q(-w));
      var pw = Math.pow(+p, Math.abs(w));
      if (pw > MAX_INT) throw new Fail("big");
      k = w >= 0 ? qmul(k, Q(pw)) : qdiv(k, Q(pw));
      if (fr.n !== 0) rad[p] = fr;
    });
    var vv = {};
    Object.keys(vars || {}).forEach(function (v) { if (vars[v].n !== 0) vv[v] = vars[v]; });
    return mono(k, rad, vv);
  }
  function mulMono(a, b) {
    var pe = {}, vars = {};
    [a.rad, b.rad].forEach(function (r) { Object.keys(r).forEach(function (p) { pe[p] = pe[p] ? qadd(pe[p], r[p]) : r[p]; }); });
    [a.vars, b.vars].forEach(function (r) { Object.keys(r).forEach(function (v) { vars[v] = vars[v] ? qadd(vars[v], r[v]) : r[v]; }); });
    return normMono(qmul(a.k, b.k), pe, vars);
  }
  function vmul(A, B) {
    var t = [];
    A.forEach(function (a) { B.forEach(function (b) { t.push(mulMono(a, b)); }); });
    if (t.length > MAX_TERMS * 4) throw new Fail("big");
    return collect(t);
  }
  function vadd(A, B) { return collect(A.concat(B)); }
  function vneg(A) { return A.map(function (m) { return mono(qneg(m.k), m.rad, m.vars); }); }
  function isZero(A) { return A.length === 0; }
  function asRational(A) {
    if (A.length === 0) return Q(0);
    if (A.length === 1 && !Object.keys(A[0].rad).length && !Object.keys(A[0].vars).length) return A[0].k;
    return null;
  }
  // monomial ^ (a/b): exact unless an even root of a negative
  function powMono(m, q) {
    var sign = m.k.n < 0 ? -1 : 1;
    if (sign < 0 && q.d % 2 === 0) throw new Fail("notreal");
    if (m.k.n === 0) { if (q.n <= 0) throw new Fail("Dividing by zero"); return mono(Q(0)); }
    var pe = {};
    function addP(p, e) { pe[p] = pe[p] ? qadd(pe[p], e) : e; }
    var fn = factor(Math.abs(m.k.n)), fd = factor(m.k.d);
    Object.keys(fn).forEach(function (p) { addP(p, qmul(Q(fn[p]), q)); });
    Object.keys(fd).forEach(function (p) { addP(p, qmul(Q(-fd[p]), q)); });
    Object.keys(m.rad).forEach(function (p) { addP(p, qmul(m.rad[p], q)); });
    var vars = {};
    Object.keys(m.vars).forEach(function (v) { vars[v] = qmul(m.vars[v], q); });
    var k = Q(sign < 0 && Math.abs(q.n) % 2 === 1 ? -1 : 1);
    return normMono(k, pe, vars);
  }
  function vpow(A, q) {
    if (A.length === 0) { if (q.n <= 0) throw new Fail("Dividing by zero"); return []; }
    if (A.length === 1) return [powMono(A[0], q)];
    if (q.d === 1 && q.n >= 0 && q.n <= 8) { var r = rat(Q(1)); for (var i = 0; i < q.n; i++) r = vmul(r, A); return r; }
    if (q.d === 1 && q.n < 0) return vdiv(rat(Q(1)), vpow(A, Q(-q.n)));
    throw new Fail("inexact");
  }
  function vdiv(A, B) {
    if (B.length === 0) throw new Fail("Dividing by zero");
    if (B.length === 1) return vmul(A, [powMono(B[0], Q(-1))]);
    if (B.length === 2) { // conjugate: (a + b)(a - b) = a^2 - b^2
      var conj = [B[0], mono(qneg(B[1].k), B[1].rad, B[1].vars)], den = vmul(B, conj);
      if (den.length === 1) return vdiv(vmul(A, conj), den);
    }
    throw new Fail("inexact");
  }
  function hasVars(A) { return A.some(function (m) { return Object.keys(m.vars).length > 0; }); }
  function numOf(A, env) {
    var s = 0;
    A.forEach(function (m) {
      var v = m.k.n / m.k.d;
      Object.keys(m.rad).forEach(function (p) { v *= Math.pow(+p, m.rad[p].n / m.rad[p].d); });
      Object.keys(m.vars).forEach(function (x) { v *= Math.pow(env && x in env ? env[x] : NaN, m.vars[x].n / m.vars[x].d); });
      s += v;
    });
    return s;
  }

  // ---------- parsing ----------
  var SUP = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-" };
  function tokenize(s) {
    s = s.replace(/[−–—]/g, "-").replace(/[×·•∙]/g, "*").replace(/÷/g, "/").replace(/\s+/g, "");
    var t = [], i = 0;
    while (i < s.length) {
      var c = s[i], m;
      if (SUP[c]) { // superscript run: before a radical it is the index, otherwise a power
        var run = ""; while (i < s.length && SUP[s[i]]) run += SUP[s[i++]];
        if (s[i] === "√") { t.push({ k: "rad", n: +run }); i++; } else { t.push({ k: "op", v: "^" }); t.push({ k: "num", v: run.replace("-", ""), neg: run[0] === "-" }); }
        continue;
      }
      if ((m = /^\d+(\.\d+)?|^\.\d+/.exec(s.slice(i)))) { t.push({ k: "num", v: m[0] }); i += m[0].length; continue; }
      if ((m = /^(sqrt|cbrt|root)/i.exec(s.slice(i)))) { t.push({ k: "fn", v: m[0].toLowerCase() }); i += m[0].length; continue; }
      if (c === "√") { t.push({ k: "rad", n: 2 }); i++; continue; }
      if (c === "∛") { t.push({ k: "rad", n: 3 }); i++; continue; }
      if (c === "∜") { t.push({ k: "rad", n: 4 }); i++; continue; }
      if (/[a-zA-Z]/.test(c)) { t.push({ k: "var", v: c.toLowerCase() }); i++; continue; }
      if ("+-*/^()=,".indexOf(c) >= 0) { t.push({ k: "op", v: c }); i++; continue; }
      throw new Fail("I can't read “" + c + "”");
    }
    return t;
  }
  function parse(src) {
    var t = tokenize(src), i = 0;
    function peek() { return t[i]; }
    function isOp(v) { return t[i] && t[i].k === "op" && t[i].v === v; }
    function eat(v) { if (!isOp(v)) throw new Fail(v === ")" ? "A “(” is missing its “)”" : "Something is missing near the end"); i++; }
    function startsAtom() { var p = t[i]; return p && (p.k === "num" || p.k === "var" || p.k === "fn" || p.k === "rad" || (p.k === "op" && p.v === "(")); }
    function expr() {
      var a = [term()];
      while (isOp("+") || isOp("-")) { var neg = t[i].v === "-"; i++; var b = term(); a.push(neg ? { t: "neg", x: b } : b); }
      return a.length === 1 ? a[0] : { t: "add", a: a };
    }
    function term() {
      var a = unary();
      for (;;) {
        if (isOp("*")) { i++; a = { t: "mul", a: a, b: unary() }; }
        else if (isOp("/")) { i++; a = { t: "div", a: a, b: unary() }; }
        else if (startsAtom()) a = { t: "mul", a: a, b: power(), imp: true };
        else return a;
      }
    }
    function unary() { if (isOp("-")) { i++; return { t: "neg", x: unary() }; } if (isOp("+")) { i++; return unary(); } return power(); }
    function power() {
      var b = atom();
      if (isOp("^")) { i++; var e = unary(); return { t: "pow", b: b, e: e }; }
      return b;
    }
    function atom() {
      var p = peek();
      if (!p) throw new Fail("Something is missing near the end");
      if (p.k === "num") { i++; var n = { t: "num", v: p.v }; return p.neg ? { t: "neg", x: n } : n; }
      if (p.k === "var") { i++; return { t: "var", v: p.v }; }
      if (p.k === "rad") { i++; return { t: "root", n: { t: "num", v: String(p.n) }, x: unary() }; }
      if (p.k === "fn") {
        i++; eat("(");
        if (p.v === "root") { var idx = expr(); eat(","); var x = expr(); eat(")"); return { t: "root", n: idx, x: x }; }
        var y = expr(); eat(")"); return { t: "root", n: { t: "num", v: p.v === "sqrt" ? "2" : "3" }, x: y };
      }
      if (p.k === "op" && p.v === "(") { i++; var e = expr(); eat(")"); return { t: "par", x: e }; }
      throw new Fail("Something is missing before “" + p.v + "”");
    }
    var L = expr(), R = null;
    if (isOp("=")) { i++; R = expr(); }
    if (i < t.length) throw new Fail("I can't read the part starting at “" + (t[i].v || "") + "”");
    return { L: L, R: R };
  }
  function strip(n) { while (n.t === "par") n = n.x; return n; }
  function hasX(n, x) {
    switch (n.t) {
      case "var": return n.v === x;
      case "num": return false;
      case "add": return n.a.some(function (y) { return hasX(y, x); });
      case "neg": case "par": return hasX(n.x, x);
      case "root": return hasX(n.n, x) || hasX(n.x, x);
      case "log": return hasX(n.b, x) || hasX(n.x, x);
      case "pow": return hasX(n.b, x) || hasX(n.e, x);
      default: return hasX(n.a, x) || hasX(n.b, x);
    }
  }
  function varsIn(n, out) {
    out = out || {};
    if (n.t === "var") out[n.v] = 1;
    ["a", "b", "x", "n", "e"].forEach(function (k) { if (n[k] && typeof n[k] === "object" && !Array.isArray(n[k])) varsIn(n[k], out); });
    if (n.t === "add") n.a.forEach(function (y) { varsIn(y, out); });
    return out;
  }

  // ---------- exact + decimal evaluation ----------
  function numQ(v) { var p = v.split("."); if (p.length === 1) return Q(+v); return Q(+(p[0] + p[1]), Math.pow(10, p[1].length)); }
  function exact(n) {
    switch (n.t) {
      case "num": return rat(numQ(n.v));
      case "var": var vs = {}; vs[n.v] = Q(1); return [mono(Q(1), {}, vs)];
      case "par": return exact(n.x);
      case "neg": return vneg(exact(n.x));
      case "add": return n.a.reduce(function (s, y) { return vadd(s, exact(y)); }, []);
      case "mul": return vmul(exact(n.a), exact(n.b));
      case "div": return vdiv(exact(n.a), exact(n.b));
      case "pow": { var e = asRational(exact(n.e)); if (!e) throw new Fail("inexact"); return vpow(exact(n.b), e); }
      case "root": { var k = asRational(exact(n.n)); if (!k || k.d !== 1 || k.n < 2) throw new Fail("A root's index must be a whole number 2 or more"); return vpow(exact(n.x), Q(1, k.n)); }
      case "log": throw new Fail("inexact");
    }
  }
  function rpow(b, e, den) { // real power; odd roots of negatives stay real
    if (b < 0) { if (den && den % 2 === 1) { var r = Math.pow(-b, e); var num = Math.round(e * den); return num % 2 ? -r : r; } return NaN; }
    return Math.pow(b, e);
  }
  function deno(n) { try { var q = asRational(exact(n)); return q ? q.d : 0; } catch (e) { return 0; } }
  function dec(n, env) {
    switch (n.t) {
      case "num": return +n.v;
      case "var": return env && n.v in env ? env[n.v] : NaN;
      case "par": return dec(n.x, env);
      case "neg": return -dec(n.x, env);
      case "add": return n.a.reduce(function (s, y) { return s + dec(y, env); }, 0);
      case "mul": return dec(n.a, env) * dec(n.b, env);
      case "div": return dec(n.a, env) / dec(n.b, env);
      case "pow": return rpow(dec(n.b, env), dec(n.e, env), deno(n.e));
      case "root": { var k = dec(n.n, env); return rpow(dec(n.x, env), 1 / k, k); }
      case "log": { var lb = dec(n.b, env), la = dec(n.x, env); return la > 0 && lb > 0 ? Math.log(la) / Math.log(lb) : NaN; }
    }
  }

  // ---------- display ----------
  var IDX = { 3: "∛", 4: "∜" };
  function radHtml(index, inner) {
    var sym = index === 2 ? "√" : '<sup class="hk-ix">' + index + "</sup>√";
    return '<span class="hk-r">' + sym + '<span class="hk-ov">' + inner + "</span></span>";
  }
  function supNum(q) { return "<sup>" + qstr(q) + "</sup>"; }
  function lcm(a, b) { return a / gcd(a, b) * b; }
  // one monomial, sign handled by caller; returns {num, den} html pieces
  function monoParts(m) {
    var k = { n: Math.abs(m.k.n), d: m.k.d }, idx = 1, inside = [], outN = [], outD = [];
    Object.keys(m.rad).forEach(function (p) { idx = lcm(idx, m.rad[p].d); });
    Object.keys(m.vars).forEach(function (v) { var e = m.vars[v], fr = qadd(e, Q(-qfloor(e))); if (fr.n) idx = lcm(idx, fr.d); });
    var radicand = 1;
    Object.keys(m.rad).forEach(function (p) { radicand *= Math.pow(+p, m.rad[p].n * idx / m.rad[p].d); });
    if (radicand > 1) inside.push(String(radicand));
    Object.keys(m.vars).sort().forEach(function (v) {
      var e = m.vars[v], w = qfloor(e), fr = qadd(e, Q(-w));
      if (w > 0) outN.push(v + (w > 1 ? "<sup>" + w + "</sup>" : ""));
      if (w < 0) outD.push(v + (w < -1 ? "<sup>" + (-w) + "</sup>" : ""));
      if (fr.n) { var p = fr.n * idx / fr.d; inside.push(v + (p > 1 ? "<sup>" + p + "</sup>" : "")); }
    });
    var radS = inside.length ? radHtml(idx, inside.join("")) : "";
    var num = (k.n !== 1 || (!radS && !outN.length) ? String(k.n) : "") + outN.join("") + radS;
    var den = (k.d !== 1 ? String(k.d) : "") + outD.join("");
    return { num: num, den: den };
  }
  function fmt(A) {
    if (!A.length) return "0";
    // plain numbers first, like homework answers (2 + √3)
    var plainN = function (m) { return !Object.keys(m.rad).length && !Object.keys(m.vars).length; };
    A = A.filter(plainN).concat(A.filter(function (m) { return !plainN(m); }));
    return A.map(function (m, i) {
      var p = monoParts(m), neg = m.k.n < 0, body = p.den ? p.num + "/" + p.den : p.num;
      return (i === 0 ? (neg ? "−" : "") : (neg ? " − " : " + ")) + body;
    }).join("");
  }
  // exponent form, e.g. 7·3^(1/4)
  function fmtExp(A) {
    return A.map(function (m, i) {
      var neg = m.k.n < 0, k = { n: Math.abs(m.k.n), d: m.k.d }, parts = [];
      Object.keys(m.rad).forEach(function (p) { parts.push(p + supNum(m.rad[p])); });
      Object.keys(m.vars).sort().forEach(function (v) { var e = m.vars[v]; parts.push(v + (qeq(e, Q(1)) ? "" : supNum(e))); });
      var ks = qstr(k), body = (ks === "1" && parts.length ? "" : ks + (parts.length ? "·" : "")) + parts.join("·");
      return (i === 0 ? (neg ? "−" : "") : (neg ? " − " : " + ")) + body;
    }).join("");
  }
  function hasRadical(A) {
    return A.some(function (m) {
      return Object.keys(m.rad).length || Object.keys(m.vars).some(function (v) { return m.vars[v].d !== 1; });
    });
  }
  function decStr(v) {
    if (!isFinite(v)) return "";
    var r = +v.toFixed(DECIMALS);
    return (r < 0 ? "−" : "") + Math.abs(r).toString();
  }

  // pretty-print what was typed, so the student can see it was read right
  function show(n, ctx) {
    switch (n.t) {
      case "num": return n.v;
      case "var": return n.v;
      case "par": return "(" + show(n.x) + ")";
      case "neg": return "−" + wrapIf(n.x, ["add"]);
      case "add": return n.a.map(function (y, i) { if (y.t === "neg") return " − " + wrapIf(y.x, ["add"]); return (i ? " + " : "") + show(y); }).join("");
      case "mul": return wrapIf(n.a, ["add"]) + (n.imp && n.b.t === "log" ? " " : n.imp && !(n.a.t === "num" && n.b.t === "num") ? "" : " · ") + wrapIf(n.b, ["add"]);
      case "div": return wrapIf(n.a, ["add", "mul"]) + " / " + wrapIf(n.b, ["add", "mul", "div"]);
      case "pow": return wrapIf(n.b, ["add", "mul", "div", "neg", "pow", "root", "log"]) + "<sup>" + show(strip(n.e)) + "</sup>";
      case "root": { var k = strip(n.n), kk = k.t === "num" ? +k.v : 0; return radHtml(kk || show(k), show(strip(n.x))); }
      case "log": return logName(show(strip(n.b))) + (n.x.t === "num" || n.x.t === "var" || n.x.t === "root" || (n.x.t === "pow" && strip(n.x.b).t !== "log") ? " " + show(n.x) : "(" + show(strip(n.x)) + ")");
    }
  }
  function wrapIf(n, kinds) { return kinds.indexOf(n.t) >= 0 ? "(" + show(n) + ")" : show(n); }

  // ---------- solving ----------
  var ROOTNAME = { 2: "square", 3: "cube", 4: "fourth", 5: "fifth", 6: "sixth" };
  function rootName(n) { return (ROOTNAME[n] || n + "th") + " root"; }
  function fmtVals(list) { return list.map(fmt).join(" or "); }
  function solveEq(L, R) {
    var vs = Object.keys(varsIn({ t: "add", a: [L, R] }));
    if (vs.length !== 1) throw new Fail(vs.length ? "I can only solve for one letter at a time" : "There's no letter to solve for");
    var x = vs[0];
    if (hasX(L, x) && hasX(R, x)) throw new Fail("Put the " + x + " on one side only (e.g. move everything to the left)");
    if (!hasX(L, x)) { var tmp = L; L = R; R = tmp; }
    var vals = [exact(R)], steps = [], node = strip(L), noReal = "", guard = 0;
    function line(cap) { steps.push({ m: show(node) + " = " + (vals.length ? fmtVals(vals) : "?"), c: cap }); }
    while (!(node.t === "var") && guard++ < 30) {
      if (node.t === "add") {
        var withX = node.a.filter(function (y) { return hasX(y, x); });
        if (withX.length !== 1) throw new Fail("I can't solve this kind yet (" + x + " appears in more than one term)");
        var rest = node.a.filter(function (y) { return !hasX(y, x); }), restV = exact({ t: "add", a: rest });
        vals = vals.map(function (v) { return vadd(v, vneg(restV)); });
        var c = fmt(restV), neg = restV.length === 1 && restV[0].k.n < 0;
        node = strip(withX[0]); line(neg ? "Add " + c.replace("−", "") + " to both sides" : "Subtract " + c + " from both sides");
      } else if (node.t === "neg") {
        vals = vals.map(vneg); node = strip(node.x); line("Multiply both sides by −1");
      } else if (node.t === "mul") {
        var cx = hasX(node.a, x) ? node.b : node.a, xx = hasX(node.a, x) ? node.a : node.b;
        if (hasX(cx, x)) throw new Fail("I can't solve this kind yet (" + x + " is multiplied by itself)");
        var cv = exact(cx); vals = vals.map(function (v) { return vdiv(v, cv); });
        node = strip(xx); line("Divide both sides by " + fmt(cv));
      } else if (node.t === "div") {
        if (hasX(node.a, x) && !hasX(node.b, x)) { var dv = exact(node.b); vals = vals.map(function (v) { return vmul(v, dv); }); node = strip(node.a); line("Multiply both sides by " + fmt(dv)); }
        else if (!hasX(node.a, x)) { var nv = exact(node.a); vals = vals.map(function (v) { return vdiv(nv, v); }); node = strip(node.b); line("Flip both sides"); }
        else throw new Fail("I can't solve this kind yet");
      } else if (node.t === "pow" || node.t === "root") {
        var q, base;
        if (node.t === "pow") { if (hasX(node.e, x)) throw new Fail("I can't solve for a letter in the exponent"); q = asRational(exact(node.e)); base = node.b; }
        else { var k = asRational(exact(node.n)); q = Q(1, k.n); base = node.x; }
        if (!q || q.n === 0) throw new Fail("I can't solve this kind yet");
        // base^(a/b) = v  ->  base = v^(b/a); an even a means ± and needs v >= 0; an even b needs v >= 0
        var a = Math.abs(q.n), b = q.d, inv = Q(q.d, q.n), out = [];
        vals.forEach(function (v) {
          var nv2 = numOf(v);
          if ((a % 2 === 0 || b % 2 === 0) && nv2 < -1e-12) { noReal = a % 2 === 0 ? "An even power can't be negative" : "An even root can't be negative"; return; }
          var r = vpow(v, inv); out.push(r);
          if (a % 2 === 0 && !isZero(r)) out.push(vneg(r));
        });
        vals = dedupe(out); node = strip(base);
        var cap = q.n === 1 ? "Raise both sides to the power " + b + " to undo the " + rootName(b)
          : q.d === 1 ? "Take the " + rootName(a) + " of both sides" + (a % 2 === 0 ? " (even power: ±)" : "")
          : "Raise both sides to the power " + qstr(inv) + (a % 2 === 0 ? " (even top number: ±)" : "");
        if (!vals.length) break;
        line(cap);
      } else throw new Fail("I can't solve this kind yet");
    }
    if (!vals.length) return { x: x, sols: [], steps: steps, noReal: noReal || "No real solution" };
    // check each answer in the original equation (catches extraneous ones)
    var good = [], bad = [];
    vals.forEach(function (v) {
      var env = {}; env[x] = numOf(v);
      var l = dec(L, env), r = dec(R, env), ok = isFinite(l) && isFinite(r) && Math.abs(l - r) <= 1e-7 * Math.max(1, Math.abs(l), Math.abs(r));
      (ok ? good : bad).push(v);
    });
    return { x: x, sols: good, bad: bad, steps: steps, noReal: good.length ? "" : (bad.length ? "Every answer fails the check, so no solution" : noReal) };
  }
  function dedupe(list) { var seen = {}, out = []; list.forEach(function (v) { var k = v.map(monoKey).join("+") + v.map(function (m) { return qstr(m.k); }).join(","); if (!seen[k]) { seen[k] = 1; out.push(v); } }); return out; }

  // "x = ±2", "x = 2 ± √3" or "x = 1 or x = −7"
  function joinSols(x, sols) {
    if (sols.length === 2 && fmt(sols[0]) === fmt(vneg(sols[1]))) return x + " = ±" + fmt(sols[0].length === 1 && sols[0][0].k.n < 0 ? sols[1] : sols[0]);
    if (sols.length === 2) {
      var c = asRational(vadd(sols[0], sols[1]));
      if (c && c.n !== 0 && sols.some(hasRadical)) {
        var half = rat(qdiv(c, Q(2))), dif = vadd(sols[0], vneg(half));
        if (dif.length === 1 && dif[0].k.n < 0) dif = vneg(dif);
        return x + " = " + fmt(half) + " ± " + fmt(dif);
      }
    }
    return sols.map(function (v) { return x + " = " + fmt(v); }).join(" or ");
  }

  // ================= Chapter 6: logs, e, a letter in the exponent =================
  // A wrong answer is worse than none: every answer is put back into the typed equation, and the
  // equation is scanned numerically for roots the rules missed. Any doubt throws Fail.
  var CANT = "I can't solve this kind yet", ENV_E = { e: Math.E };
  var LOGDOM = "You can only take the log of a positive number.";
  var SUBDIG = "₀₁₂₃₄₅₆₇₈₉";
  var AMBIG_LOG = "Put ( ) around everything the log takes, e.g. log_2(8x)";
  var AMBIG_POW = "Put ( ) around the whole power, e.g. e^(2x)";

  function ex(n) { return collect(exact(n)); } // a typed 0 becomes the empty sum, so isZero sees it

  function tokenize6(s) {
    s = s.toLowerCase().replace(/[−–—]/g, "-").replace(/[×·•∙]/g, "*").replace(/÷/g, "/").trim();
    var t = [], i = 0, sp = false;
    function push(o) { o.sp = sp; sp = false; t.push(o); }
    function skip() { while (/\s/.test(s[i] || "")) i++; }
    while (i < s.length) {
      var c = s[i], m, rest = s.slice(i);
      if (/\s/.test(c)) { sp = true; i++; continue; }
      if ((m = /^log|^ln/.exec(rest))) {
        i += m[0].length;
        var base = null; // null = read from ( ) by the parser
        if (m[0] === "ln") base = "e";
        else if ((m = /^\s*base\s*(\d+(?:\.\d+)?|e(?![a-z]))/.exec(s.slice(i)))) { base = m[1]; i += m[0].length; }
        else if (SUBDIG.indexOf(s[i]) >= 0) { base = ""; while (i < s.length && SUBDIG.indexOf(s[i]) >= 0) base += SUBDIG.indexOf(s[i++]); }
        else if (s[i] === "_") {
          i++; skip();
          if ((m = /^(\d+(?:\.\d+)?|e)/.exec(s.slice(i)))) {
            base = m[1]; i += m[0].length;
            if (s[i] === "/") throw new Fail("Put ( ) around the base, e.g. log_(1/2) 8");
          }
          else if (/[a-z]/.test(s[i] || "")) throw new Fail("I can only use a number or e as a log's base");
          else if (s[i] !== "(") throw new Fail("Something is missing after “log_”");
        }
        else if ((m = /^(\d+(?:\.\d+)?)(\s*)(.?)/.exec(s.slice(i)))) {
          // log2(8) and log2 8 mean base 2; log100 means the log of 100
          if (m[3] === "(" || (m[2] && /[\d.a-z√∛∜]/.test(m[3]))) { base = m[1]; i += m[1].length; }
          else if (/[a-z√∛∜]/.test(m[3])) throw new Fail("Write log_2(x) for base 2, or log(2x)");
          else base = "10";
        }
        else {
          base = "10";
          if (/^\s+\d+(\.\d+)?\s*\(/.test(s.slice(i)) || /^\s+\d+(\.\d+)?\s+[\d.]/.test(s.slice(i))) throw new Fail("Write the base with _, e.g. log_2(8)");
        }
        push({ k: "log", b: base });
        if ((m = /^\s*of(?![a-z])/.exec(s.slice(i)))) i += m[0].length;
        continue;
      }
      if (SUP[c]) {
        var run = ""; while (i < s.length && SUP[s[i]]) run += SUP[s[i++]];
        if (s[i] === "√") { push({ k: "rad", n: +run }); i++; }
        else { if (!/^-?\d+$/.test(run)) throw new Fail("I can't read that power"); push({ k: "op", v: "^", sup: true }); push({ k: "num", v: run.replace("-", ""), neg: run[0] === "-" }); }
        continue;
      }
      if ((m = /^\d+(\.\d+)?|^\.\d+/.exec(rest))) {
        var pv = t[t.length - 1];
        if (pv && pv.k === "num") throw new Fail("Two numbers in a row: put * between them");
        if (pv && pv.k === "var") throw new Fail("Put ^ before a power, or * to multiply");
        push({ k: "num", v: m[0][0] === "." ? "0" + m[0] : m[0] }); i += m[0].length; continue;
      }
      if ((m = /^(sqrt|cbrt|root)/.exec(rest))) { push({ k: "fn", v: m[0] }); i += m[0].length; continue; }
      if (c === "√") { push({ k: "rad", n: 2 }); i++; continue; }
      if (c === "∛") { push({ k: "rad", n: 3 }); i++; continue; }
      if (c === "∜") { push({ k: "rad", n: 4 }); i++; continue; }
      if (/[a-z]/.test(c)) { push({ k: "var", v: c }); i++; continue; }
      if ("+-*/^()=,".indexOf(c) >= 0) { push({ k: "op", v: c }); i++; continue; }
      throw new Fail("I can't read “" + c + "”");
    }
    return t;
  }

  function parse6(src) {
    var t = tokenize6(src), i = 0;
    function isOp(v) { return t[i] && t[i].k === "op" && t[i].v === v; }
    function eat(v) { if (!isOp(v)) throw new Fail(v === ")" ? "A “(” is missing its “)”" : "Something is missing near the end"); i++; }
    function startsAtom() { var p = t[i]; return p && (p.k !== "op" || p.v === "("); }
    function expr() {
      var a = [term()];
      while (isOp("+") || isOp("-")) { var neg = t[i].v === "-"; i++; var b = term(); a.push(neg ? { t: "neg", x: b } : b); }
      return a.length === 1 ? a[0] : { t: "add", a: a };
    }
    function term() {
      var a = unary();
      for (;;) {
        if (isOp("*")) { i++; a = { t: "mul", a: a, b: unary() }; }
        else if (isOp("/")) { i++; a = { t: "div", a: a, b: unary() }; }
        else if (startsAtom()) a = { t: "mul", a: a, b: power(), imp: true };
        else return a;
      }
    }
    function unary() { if (isOp("-")) { i++; return { t: "neg", x: unary() }; } if (isOp("+")) { i++; return unary(); } return power(); }
    function power() {
      var b = atom();
      if (b.t === "log") return b;
      if (isOp("^")) {
        var sup = t[i].sup; i++;
        var e = unary(), nx = t[i];
        var bare = e; while (bare.t === "neg") bare = bare.x;
        // e^2x and 2^x3 can be read two ways: ask instead of guessing
        if (!sup && startsAtom() && (bare.t === "num" || bare.t === "var") && nx.v !== "(") {
          var newPower = nx.k === "var" && nx.v === "e" && t[i + 1] && t[i + 1].k === "op" && t[i + 1].v === "^";
          if (!newPower && nx.k !== "log") throw new Fail(AMBIG_POW);
        }
        if (!sup && nx && bare.t === "var" && nx.v === "(") throw new Fail(AMBIG_POW);
        return { t: "pow", b: b, e: e };
      }
      return b;
    }
    function atom() {
      var p = t[i];
      if (!p) throw new Fail("Something is missing near the end");
      if (p.k === "num") { i++; var n = { t: "num", v: p.v }; return p.neg ? { t: "neg", x: n } : n; }
      if (p.k === "var") { i++; return { t: "var", v: p.v }; }
      if (p.k === "rad") { i++; return { t: "root", n: { t: "num", v: String(p.n) }, x: unary() }; }
      if (p.k === "log") return logAtom(p);
      if (p.k === "fn") {
        i++; eat("(");
        if (p.v === "root") { var idx = expr(); eat(","); var x = expr(); eat(")"); return { t: "root", n: idx, x: x }; }
        var y = expr(); eat(")"); return { t: "root", n: { t: "num", v: p.v === "sqrt" ? "2" : "3" }, x: y };
      }
      if (p.k === "op" && p.v === "(") { i++; var e = expr(); eat(")"); return { t: "par", x: e }; }
      throw new Fail("Something is missing before “" + p.v + "”");
    }
    function logAtom(p) {
      i++;
      var base, arg;
      if (p.b === null) { eat("("); base = expr(); eat(")"); }
      else base = p.b === "e" ? { t: "var", v: "e" } : { t: "num", v: p.b };
      if (isOp("^")) throw new Fail("Write a power of a log as (log(8))^2");
      if (isOp("(")) {
        i++; arg = { t: "par", x: expr() }; eat(")");
        if (isOp("^")) throw new Fail("Write (log(8))^2 or log(8^2), so I know what the power is on");
        if (startsAtom() && t[i].k !== "log") throw new Fail(AMBIG_LOG);
      } else {
        if (!t[i]) throw new Fail("Something is missing near the end");
        arg = unary();
        while (startsAtom() && t[i].k !== "log") {
          if (isOp("(")) throw new Fail(AMBIG_LOG);
          arg = { t: "mul", a: arg, b: power(), imp: true };
        }
        if ((isOp("*") || isOp("/")) && !(t[i + 1] && t[i + 1].k === "log")) throw new Fail(AMBIG_LOG);
      }
      return { t: "log", b: base, x: arg };
    }
    var L = expr(), R = null;
    if (isOp("=")) { i++; R = expr(); }
    if (i < t.length) throw new Fail("I can't read the part starting at “" + (t[i].v || "log") + "”");
    return { L: L, R: R };
  }

  // ---------- tree helpers ----------
  function kids(n) { return n.t === "add" ? n.a : ["a", "b", "x", "n", "e"].map(function (k) { return n[k]; }).filter(function (k) { return k && typeof k === "object"; }); }
  function anyNode(n, f) { return f(n) || kids(n).some(function (k) { return anyNode(k, f); }); }
  function letters(n) { var v = varsIn(n); delete v.e; return Object.keys(v); }
  function hasLetter(n) { return letters(n).length > 0; }
  function letterInExponent(src) {
    try { var P = parse(src); return !!P.R && [P.L, P.R].some(function (s) { return anyNode(s, function (n) { return n.t === "pow" && Object.keys(varsIn(n.e)).length > 0; }); }); } catch (e) { return false; }
  }
  function numAst(q) {
    var a = { t: "num", v: String(Math.abs(q.n)) };
    if (q.d !== 1) a = { t: "par", x: { t: "div", a: a, b: { t: "num", v: String(q.d) } } };
    return q.n < 0 ? { t: "neg", x: a } : a;
  }
  function polyAst(p, x) {
    var out = [];
    for (var i = p.length - 1; i >= 0; i--) {
      if (!p[i].n) continue;
      var v = { t: "var", v: x }, xi = i === 1 ? v : { t: "pow", b: v, e: { t: "num", v: String(i) } }, c = numAst(p[i]);
      out.push(i === 0 ? c : qeq(p[i], Q(1)) ? xi : { t: "mul", a: c, b: xi, imp: true });
    }
    return !out.length ? { t: "num", v: "0" } : out.length === 1 ? out[0] : { t: "add", a: out };
  }

  // ---------- polynomials in x with rational coefficients: [c0, c1, c2, ...] ----------
  function ptrim(p) { p = p.slice(); while (p.length > 1 && p[p.length - 1].n === 0) p.pop(); return p; }
  function padd(a, b) { var o = []; for (var i = 0; i < Math.max(a.length, b.length); i++) o.push(qadd(a[i] || Q(0), b[i] || Q(0))); return ptrim(o); }
  function pscale(a, q) { return ptrim(a.map(function (c) { return qmul(c, q); })); }
  function psub(a, b) { return padd(a, pscale(b, Q(-1))); }
  function pmul(a, b) {
    var o = []; for (var k = 0; k < a.length + b.length - 1; k++) o.push(Q(0));
    a.forEach(function (x, i) { b.forEach(function (y, j) { o[i + j] = qadd(o[i + j], qmul(x, y)); }); });
    return ptrim(o);
  }
  function tidy(p) { // same roots, whole numbers, first one positive
    var L = 1, g = 0; p.forEach(function (c) { L = lcm(L, c.d); }); p.forEach(function (c) { g = gcd(g, c.n * (L / c.d)); });
    return pscale(p, Q(p[p.length - 1].n < 0 ? -L : L, g));
  }
  function pzero(p) { return p.length === 1 && p[0].n === 0; }
  function peq(a, b) { return pzero(psub(a, b)); }
  function pat(p, q) { return p.reduceRight(function (s, c) { return qadd(qmul(s, q), c); }, Q(0)); }
  // {n, d}: a fraction of two polynomials, or Fail
  function ratOf(n, x) {
    if (!hasX(n, x)) { var q = asRational(ex(n)); if (!q) throw new Fail(CANT); return { n: [q], d: [Q(1)] }; }
    var a, b;
    switch (n.t) {
      case "var": return { n: [Q(0), Q(1)], d: [Q(1)] };
      case "par": return ratOf(n.x, x);
      case "neg": a = ratOf(n.x, x); return { n: pscale(a.n, Q(-1)), d: a.d };
      case "add": return n.a.map(function (y) { return ratOf(y, x); }).reduce(function (s, y) {
        return peq(s.d, y.d) ? { n: padd(s.n, y.n), d: s.d } : { n: padd(pmul(s.n, y.d), pmul(y.n, s.d)), d: pmul(s.d, y.d) };
      });
      case "mul": a = ratOf(n.a, x); b = ratOf(n.b, x); return { n: pmul(a.n, b.n), d: pmul(a.d, b.d) };
      case "div": a = ratOf(n.a, x); b = ratOf(n.b, x); if (pzero(b.n)) throw new Fail("Dividing by zero"); return { n: pmul(a.n, b.d), d: pmul(a.d, b.n) };
      case "pow": {
        if (hasX(n.e, x)) break;
        var e = asRational(ex(n.e)); if (!e || e.d !== 1 || e.n < 1 || e.n > 6) break;
        a = ratOf(n.b, x); b = a; for (var i = 1; i < e.n; i++) b = { n: pmul(b.n, a.n), d: pmul(b.d, a.d) };
        return b;
      }
    }
    throw new Fail(CANT);
  }
  function polyOf(n, x) {
    var r = ratOf(n, x); if (r.d.length !== 1) throw new Fail(CANT);
    return pscale(r.n, qdiv(Q(1), r.d[0]));
  }
  // exact real roots of a polynomial that isn't constant (degree 1, 2, a·xⁿ + c, or those times xᵏ)
  function proots(p) {
    var out = [];
    if (p[0].n === 0) { out.push([]); while (p[0].n === 0) p = p.slice(1); }
    if (p.length === 1) return out;
    if (p.length === 2) return out.concat([rat(qneg(qdiv(p[0], p[1])))]);
    if (p.slice(1, -1).every(function (c) { return c.n === 0; })) {
      var n = p.length - 1, v = qneg(qdiv(p[0], p[n]));
      if (n % 2 === 0 && v.n < 0) return out;
      var r = vpow(rat(v), Q(1, n)); return out.concat(n % 2 === 0 ? [r, vneg(r)] : [r]);
    }
    if (p.length !== 3) throw new Fail(CANT);
    var disc = qadd(qmul(p[1], p[1]), qmul(Q(-4), qmul(p[0], p[2])));
    if (disc.n < 0) return out;
    var h = rat(qdiv(qneg(p[1]), qmul(Q(2), p[2]))), s = vmul(vpow(rat(disc), Q(1, 2)), rat(qdiv(Q(1), qmul(Q(2), p[2]))));
    return out.concat(disc.n === 0 ? [h] : [vadd(h, s), vadd(h, vneg(s))]);
  }

  // ---------- a positive quantity as a product of prime^(polynomial in x); "e" counts as a prime ----------
  function vecClean(v) { var o = {}; Object.keys(v).forEach(function (p) { if (!pzero(v[p])) o[p] = v[p]; }); return o; }
  function vecAdd(a, b, s) {
    var o = {};
    Object.keys(a).forEach(function (p) { o[p] = a[p]; });
    Object.keys(b).forEach(function (p) { o[p] = padd(o[p] || [Q(0)], pscale(b[p], s)); });
    return vecClean(o);
  }
  function vecMul(a, poly) { var o = {}; Object.keys(a).forEach(function (p) { o[p] = pmul(a[p], poly); }); return vecClean(o); }
  function vecOfValue(A) {
    if (A.length !== 1 || A[0].k.n <= 0) throw new Fail("inexact");
    var m = A[0], v = {};
    Object.keys(m.vars).forEach(function (l) { if (l !== "e") throw new Fail("inexact"); v.e = [m.vars.e]; });
    [[m.k.n, 1], [m.k.d, -1]].forEach(function (z) { var f = factor(z[0]); Object.keys(f).forEach(function (p) { v[p] = padd(v[p] || [Q(0)], [Q(z[1] * f[p])]); }); });
    Object.keys(m.rad).forEach(function (p) { v[p] = padd(v[p] || [Q(0)], [m.rad[p]]); });
    return vecClean(v);
  }
  function vecOf(n, x) {
    n = strip(n);
    if (n.t === "pow" && !hasLetter(n.b)) return vecMul(vecOf(n.b, x), polyOf(n.e, x));
    if (!hasLetter(n)) return vecOfValue(ex(n));
    if (n.t === "mul") return vecAdd(vecOf(n.a, x), vecOf(n.b, x), Q(1));
    if (n.t === "div") return vecAdd(vecOf(n.a, x), vecOf(n.b, x), Q(-1));
    if (n.t === "pow" && !hasLetter(n.e)) { var e = asRational(ex(n.e)); if (e) return vecMul(vecOf(n.b, x), [e]); }
    if (n.t === "root") { var k = asRational(ex(n.n)); if (k && k.d === 1 && k.n >= 2) return vecMul(vecOf(n.x, x), [Q(1, k.n)]); }
    throw new Fail("inexact");
  }
  function sameKeys(a, b) { return Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(function (p) { return b[p]; }); }
  // log base b of v as a polynomial, when it comes out exactly; else null
  function vecLog(v, b) {
    var ks = Object.keys(v); if (!ks.length) return [Q(0)];
    if (!sameKeys(v, b)) return null;
    var r = pscale(v[ks[0]], qdiv(Q(1), b[ks[0]][0]));
    return ks.every(function (p) { return peq(v[p], pscale(r, b[p][0])); }) ? r : null;
  }
  function baseVec(b) {
    var v; if (hasLetter(b)) throw new Fail(CANT);
    try { v = vecOfValue(ex(b)); } catch (e) { throw new Fail("A log's base must be a positive number, not 1"); }
    if (!Object.keys(v).length) throw new Fail("A log's base must be a positive number, not 1");
    return v;
  }
  // smallest whole-number powers in the same direction as v (constants), times g:  v = g·u
  function primitive(v) {
    var ks = Object.keys(v), L = 1, g = 0;
    ks.forEach(function (p) { L = lcm(L, v[p][0].d); });
    ks.forEach(function (p) { g = gcd(g, v[p][0].n * (L / v[p][0].d)); });
    var u = {}; ks.forEach(function (p) { u[p] = [Q(v[p][0].n * (L / v[p][0].d) / g)]; });
    var s = Q(g, L), size = 0; ks.forEach(function (p) { size += u[p][0].n * (p === "e" ? 1 : Math.log(+p)); });
    if (size < 0) { ks.forEach(function (p) { u[p] = pscale(u[p], Q(-1)); }); s = qneg(s); }
    if (ks.indexOf("e") >= 0 && ks.length > 1) throw new Fail(CANT);
    var val = [mono(Q(1))]; ks.forEach(function (p) { val = vmul(val, p === "e" ? [mono(Q(1), {}, { e: u.e[0] })] : vpow(rat(Q(+p)), u[p][0])); });
    return { u: u, g: s, val: val };
  }

  // ---------- display ----------
  function terminates(q) { var d = q.d; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; return d === 1 && q.d <= 10000; }
  function qshow(q) { // 1/20 -> 0.05, 1/3 -> 1/3, 1/2 -> 1/2
    var s = q.d >= 10 && terminates(q) ? String(Math.abs(q.n) / q.d) : qstr({ n: Math.abs(q.n), d: q.d });
    return (q.n < 0 ? "−" : "") + s;
  }
  function logName(b) { b = b.replace(/ \/ /g, "/"); return b === "e" ? "ln" : b === "10" ? "log" : /^\d+$/.test(b) ? "log" + b.replace(/\d/g, function (d) { return SUBDIG[+d]; }) : "log<sub>" + b + "</sub>"; }
  function logOf(b, arg) { return logName(b) + (/^[\d.]+$|^e(<sup>[^<]*<\/sup>)?$/.test(arg) ? " " + arg : "(" + arg + ")"); }
  // null when the exact form would be ugly (a 200th root); callers show the decimal instead
  function fmtV(A) {
    if (!A.length) return "0";
    var ugly = false;
    var parts = A.map(function (m) {
      var idx = 1, rad = 1, others = {}, e = m.vars.e;
      Object.keys(m.rad).forEach(function (p) { idx = lcm(idx, m.rad[p].d); });
      Object.keys(m.rad).forEach(function (p) { rad *= Math.pow(+p, m.rad[p].n * idx / m.rad[p].d); });
      if (idx > 6 || rad > 1e5 || Math.abs(m.k.n) > 1e9 || m.k.d > 1e6) ugly = true;
      Object.keys(m.vars).forEach(function (v) { if (v !== "e") others[v] = m.vars[v]; });
      var plain = mono(m.k, m.rad, others);
      if (!e) return { neg: m.k.n < 0, s: fmt([plain]).replace(/^−/, "") };
      var es = "e" + (qeq(e, Q(1)) ? "" : "<sup>" + qshow(e) + "</sup>");
      var mp = monoParts(plain), num = mp.num === "1" ? "" : mp.num;
      return { neg: m.k.n < 0, s: num + (num && /span>$/.test(num) ? "·" : "") + es + (mp.den ? "/" + mp.den : "") };
    });
    if (ugly) return null;
    return parts.map(function (p, i) { return (i ? (p.neg ? " − " : " + ") : p.neg ? "−" : "") + p.s; }).join("");
  }
  function fmtOr(A) { var s = fmtV(A); return s === null ? "≈ " + dec3(numOf(A, ENV_E)) : s; }
  function polyHtml(p, x) {
    var out = "";
    for (var i = p.length - 1; i >= 0; i--) {
      var c = p[i]; if (!c.n) continue;
      var a = { n: Math.abs(c.n), d: c.d }, xs = i === 0 ? "" : x + (i > 1 ? "<sup>" + i + "</sup>" : ""), body;
      if (i === 0) body = qshow(a);
      else if (a.d > 1 && (a.d < 10 || !terminates(a))) body = (a.n === 1 ? "" : a.n) + xs + "/" + a.d;
      else body = (qshow(a) === "1" ? "" : qshow(a)) + xs;
      out += (out ? (c.n < 0 ? " − " : " + ") : c.n < 0 ? "−" : "") + body;
    }
    return out || "0";
  }
  function dec3(v) {
    if (!isFinite(v)) return "";
    var r = +v.toFixed(DECIMALS6); if (r === 0 && v !== 0) r = +v.toPrecision(3);
    var s = Math.abs(r).toString();
    if (/e/.test(s)) s = s.replace(/e([+-])(\d+)/, function (_, g, d) { return " × 10<sup>" + (g === "-" ? "−" : "") + d + "</sup>"; });
    return (r < 0 ? "−" : "") + s;
  }

  // ---------- logs and powers that undo each other, and logs that come out exactly ----------
  function simp(n, st) {
    switch (n.t) {
      case "num": case "var": return n;
      case "add": return { t: "add", a: n.a.map(function (y) { return simp(y, st); }) };
      case "neg": case "par": return { t: n.t, x: simp(n.x, st) };
      case "root": return { t: "root", n: simp(n.n, st), x: simp(n.x, st) };
      case "mul": case "div": return { t: n.t, a: simp(n.a, st), b: simp(n.b, st), imp: n.imp };
      case "pow": {
        var b = simp(n.b, st), e = simp(n.e, st), k = null, lg = strip(e);
        if (lg.t === "mul") { if (strip(lg.b).t === "log" && !hasLetter(lg.a)) { k = lg.a; lg = strip(lg.b); } }
        else if (lg.t === "neg" && strip(lg.x).t === "log") { k = { t: "neg", x: { t: "num", v: "1" } }; lg = strip(lg.x); }
        if (lg.t === "log" && !hasLetter(b)) {
          var pb = null; try { pb = vecLog(vecOfValue(ex(b)), baseVec(lg.b)); } catch (x) { /* not an exact base */ }
          if (pb && pb[0].n === 1 && pb[0].d === 1) { if (hasLetter(lg.x)) st.pos = true; st.undo = true; var A = { t: "par", x: strip(lg.x) }; return k ? { t: "pow", b: A, e: { t: "par", x: k } } : A; }
        }
        return { t: "pow", b: b, e: e };
      }
      case "log": {
        var lb = simp(n.b, st), arg = simp(n.x, st), bv = baseVec(lb), ls = letters(arg), r = null;
        if (!ls.length) {
          var av = null; try { av = ex(arg); } catch (x) { if (x.msg === "Dividing by zero") throw x; if (x.msg === "notreal") throw new Fail("logdom"); }
          var num = av ? numOf(av, ENV_E) : dec(arg, ENV_E);
          if (av && isZero(av) || num < -1e-9) throw new Fail("logdom");
          if (!(num > 1e-9) && !(av && av.length === 1)) throw new Fail(CANT);
        }
        if (ls.length <= 1) { try { r = vecLog(vecOf(arg, ls[0] || "x"), bv); } catch (x) { r = null; } }
        if (r) { if (ls.length) st.undo = true; return r.length === 1 ? numAst(r[0]) : { t: "par", x: polyAst(r, ls[0]) }; }
        return { t: "log", b: lb, x: arg };
      }
    }
  }
  function hasLog(n) { return anyNode(n, function (y) { return y.t === "log"; }); }
  function expHas(n, x) { return anyNode(n, function (y) { return y.t === "pow" && hasX(y.e, x); }); }

  // ---------- checking ----------
  // "ok", "domain" (a log of zero or a negative) or "no" at x = v
  function testAt(L, R, x, v, num) {
    var env = { e: Math.E }, q = v && asRational(v), bad = false; env[x] = num;
    function walk(n) {
      if (n.t === "log" && hasX(n.x, x)) {
        var s = null;
        if (q) { try { var f = ratOf(n.x, x), d = pat(f.d, q); s = d.n === 0 ? 0 : pat(f.n, q).n * d.n; } catch (e) { s = null; } }
        if (s === null) { s = dec(n.x, env); if (isNaN(s)) s = -1; else if (Math.abs(s) < 1e-9) throw new Fail(CANT); }
        if (!(s > 0)) bad = true;
      }
      kids(n).forEach(walk);
    }
    walk(L); walk(R);
    if (bad) return "domain";
    var l = dec(L, env), r = dec(R, env);
    if (!isFinite(l) || !isFinite(r)) throw new Fail(CANT);
    return Math.abs(l - r) <= 1e-7 * Math.max(1e-3, Math.abs(l), Math.abs(r)) ? "ok" : "no";
  }
  var SCAN = (function () {
    var p = [], i; for (i = -480; i <= 480; i++) p.push(i / 8 + 0.0137);
    for (i = 0; i < 60; i++) { var g = 60 * Math.pow(1.15, i); p.push(g, -g); var s = 0.1 * Math.pow(0.75, i); p.push(s, -s); }
    return p.sort(function (a, b) { return a - b; });
  })();
  // Fail if the equation has a real root that isn't in the list
  function scanCheck(L, R, x, sols) {
    var env = { e: Math.E };
    function f(v) { env[x] = v; var l = dec(L, env), r = dec(R, env), d = l - r; return { d: d, ok: isFinite(d) && Math.abs(d) > 1e-9 * Math.max(Math.abs(l), Math.abs(r)), big: Math.max(Math.abs(l), Math.abs(r), 1e-3) }; }
    var prev = null;
    SCAN.forEach(function (v) {
      var c = f(v); if (!c.ok) { if (!isFinite(c.d)) prev = null; return; }
      if (prev && prev.s !== Math.sign(c.d)) {
        var a = prev.v, b = v;
        for (var i = 0; i < 80; i++) { var m = (a + b) / 2, d = f(m).d; if (Math.sign(d) === prev.s) a = m; else b = m; }
        var z = f(a);
        if (Math.abs(z.d) < 1e-5 * z.big && !sols.some(function (s) { return Math.abs(s - a) < 1e-6 * Math.max(1, Math.abs(a)); })) throw new Fail(CANT);
      }
      prev = { v: v, s: Math.sign(c.d) };
    });
  }

  // ---------- equations with the letter in an exponent ----------
  // sols: [{v: numeric, html, exact: Value or null}]
  function valueSols(vals) { return dedupe(vals).map(function (v) { return { v: numOf(v, ENV_E), exact: v }; }); }
  function baseTxt(val) { var q = asRational(val); return q ? (q.d > 1 && terminates(q) ? String(q.n / q.d) : qstr(q)) : fmtV(val); }
  function powTxt(b, exp) { return (/^[\d.]+$|^e$/.test(b) ? b : "(" + b + ")") + "<sup>" + exp + "</sup>"; }
  // (sign·L + k)/m where L is a log's html, m > 0
  function logAnswer(log, k, m) {
    var neg = m.n < 0; if (neg) { m = qneg(m); k = qneg(k); }
    var body = (neg ? (k.n > 0 ? qshow(k) + " − " + log : "−" + log + (k.n ? " − " + qshow(qneg(k)) : "")) : log + (k.n ? (k.n < 0 ? " − " : " + ") + qshow({ n: Math.abs(k.n), d: k.d }) : ""));
    if (qeq(m, Q(1))) return body;
    if (!k.n) { // one log only
      var sg = neg ? "−" : "";
      if (m.d > 1 && m.d <= 10) return sg + (m.n === 1 ? m.d + " " + log : "(" + m.d + " " + log + ")/" + m.n);
      return sg + "(" + log + ")/" + qshow(m);
    }
    return m.n === 1 && m.d <= 10 ? m.d + "(" + body + ")" : m.d > 1 && m.d <= 10 ? m.d + "(" + body + ")/" + m.n : "(" + body + ")/" + qshow(m);
  }
  function trySame(L, R, x, steps) {
    var a, b; try { a = vecOf(L, x); b = vecOf(R, x); } catch (e) { return null; }
    var all = Object.keys(vecAdd(a, {}, Q(1))).concat(Object.keys(b)), p0 = all[0];
    if (!p0) return { all: true };
    var ref = a[p0] || b[p0], lead = ref[ref.length - 1], dir = {};
    // each prime's power must be one fixed multiple of p0's, on both sides
    for (var i = 0; i < all.length; i++) {
      var p = all[i], A = a[p] || [Q(0)], B = b[p] || [Q(0)], src = a[p0] ? A : B, base = a[p0] ? a[p0] : b[p0];
      var c = src[base.length - 1] || Q(0); if (src.length > base.length) return null;
      var r = qdiv(c, lead);
      if (r.n === 0 || !peq(A, pscale(a[p0] || [Q(0)], r)) || !peq(B, pscale(b[p0] || [Q(0)], r))) return null;
      dir[p] = [r];
    }
    var u; try { u = primitive(dir); } catch (e) { return null; }
    var k = qdiv(Q(1), u.u[p0][0]), E1 = pscale(a[p0] || [Q(0)], k), E2 = pscale(b[p0] || [Q(0)], k), D = psub(E1, E2), bt = baseTxt(u.val);
    var line = powTxt(bt, polyHtml(E1, x)) + " = " + powTxt(bt, polyHtml(E2, x));
    steps.push({ m: line, c: "Write both sides with the same base, " + bt });
    steps.push({ m: polyHtml(E1, x) + " = " + polyHtml(E2, x), c: "Same base, so the exponents are equal" });
    if (D.length === 1) return D[0].n === 0 ? { all: true } : { sols: [], why: "The exponents can never be equal" };
    var sols = valueSols(proots(D));
    if (!sols.length) return { sols: [], why: "No real number makes the exponents equal" };
    return { sols: sols, solveStep: true };
  }
  // undo everything around the power, one step at a time; null when x is in more than one place
  function peel(L, R, x, steps) {
    if (hasX(L, x) && hasX(R, x)) return null;
    if (!hasX(L, x)) { var t = L; L = R; R = t; }
    var v = ex(R), node = strip(L);
    function line(c) { steps.push({ m: show(node) + " = " + fmtOr(v), c: c }); }
    for (var g = 0; g < 30; g++) {
      if (node.t === "add") {
        var w = node.a.filter(function (y) { return hasX(y, x); }); if (w.length !== 1) return null;
        var c = ex({ t: "add", a: node.a.filter(function (y) { return !hasX(y, x); }) }), cs = fmtOr(c);
        v = vadd(v, vneg(c)); node = strip(w[0]);
        if (!isZero(c)) line(cs[0] === "−" && c.length === 1 ? "Add " + cs.slice(1) + " to both sides" : "Subtract " + cs + " from both sides");
      } else if (node.t === "neg") { v = vneg(v); node = strip(node.x); line("Multiply both sides by −1"); }
      else if (node.t === "mul") {
        var inB = hasX(node.b, x); if (inB && hasX(node.a, x)) return null;
        var k = ex(inB ? node.a : node.b); v = vdiv(v, k); node = strip(inB ? node.b : node.a); line("Divide both sides by " + fmtOr(k));
      } else if (node.t === "div") {
        if (hasX(node.b, x)) return null;
        var d = ex(node.b); v = vmul(v, d); node = strip(node.a); line("Multiply both sides by " + fmtOr(d));
      } else return { node: node, v: v };
    }
    return null;
  }
  // a side as a sum of k · (primes)^(a·x), exactly
  function expand(n, x) {
    if (!hasX(n, x)) return [{ k: ex(n), a: {} }];
    var A, B, out;
    switch (n.t) {
      case "par": return expand(n.x, x);
      case "neg": return expand(n.x, x).map(function (z) { return { k: vneg(z.k), a: z.a }; });
      case "add": return n.a.reduce(function (s, y) { return s.concat(expand(y, x)); }, []);
      case "mul": A = expand(n.a, x); B = expand(n.b, x); out = [];
        A.forEach(function (p) { B.forEach(function (q) { out.push({ k: vmul(p.k, q.k), a: vecAdd(p.a, q.a, Q(1)) }); }); });
        return group(out);
      case "div": B = group(expand(n.b, x)); if (B.length !== 1) break;
        return expand(n.a, x).map(function (p) { return { k: vdiv(p.k, B[0].k), a: vecAdd(p.a, B[0].a, Q(-1)) }; });
      case "root": case "pow": {
        if (n.t === "pow" && !hasX(n.b, x)) {
          var E = polyOf(n.e, x), b = ex(n.b); if (E.length !== 2) break;
          return [{ k: vpow(b, E[0]), a: vecMul(vecOfValue(b), [E[1]]) }];
        }
        var q = n.t === "root" ? qdiv(Q(1), asRational(ex(n.n)) || Q(0)) : hasX(n.e, x) ? null : asRational(ex(n.e)); if (!q) break;
        A = group(expand(n.t === "root" ? n.x : n.b, x));
        if (A.length === 1) {
          if (q.d % 2 === 0 && !(numOf(A[0].k, ENV_E) > 0)) break;
          return [{ k: vpow(A[0].k, q), a: vecMul(A[0].a, [q]) }];
        }
        if (q.d !== 1 || q.n < 1 || q.n > 4) break;
        out = A; for (var i = 1; i < q.n; i++) { B = []; out.forEach(function (p) { A.forEach(function (r) { B.push({ k: vmul(p.k, r.k), a: vecAdd(p.a, r.a, Q(1)) }); }); }); out = group(B); }
        return out;
      }
    }
    throw new Fail(CANT);
  }
  function vecKey(a) { return Object.keys(a).sort().map(function (p) { return p + ":" + a[p].map(qstr).join(","); }).join("|"); }
  function group(list) {
    var m = {}, order = [];
    list.forEach(function (z) { var k = vecKey(z.a); if (m[k]) m[k].k = vadd(m[k].k, z.k); else { m[k] = { k: z.k, a: z.a }; order.push(k); } });
    return order.map(function (k) { return m[k]; }).filter(function (z) { return !isZero(z.k); });
  }
  function logSol(x, bt, argV, k, m) { // x = (log_b(arg) + k)/m
    var bn = bt === "e" ? Math.E : +bt, arg = fmtV(argV), num = numOf(argV, ENV_E), q = asRational(argV);
    if (bt.indexOf("/") > 0) { var z = bt.split("/"); bn = z[0] / z[1]; }
    if (arg === null) throw new Fail(CANT);
    if (q) arg = qshow(q);
    var lg = logOf(bt, arg);
    return { v: (Math.log(num) / Math.log(bn) + k.n / k.d) / (m.n / m.d), html: logAnswer(lg, k, m), log: lg, calc: bt === "e" || bt === "10" ? "" : lg + " = ln(" + arg + ") ÷ ln(" + bt + ")" };
  }
  function solveExp(L, R, x, steps) {
    var s = trySame(L, R, x, steps); if (s) return s;
    var P = null, mark = steps.length;
    try { P = peel(L, R, x, steps); } catch (e) { if (!(e instanceof Fail)) throw e; }
    if (P && P.node.t === "pow" && !hasX(P.node.b, x) && numOf(ex(P.node.b), ENV_E) > 0) {
      if (!(numOf(P.v, ENV_E) > 0)) return { sols: [], why: "A power of a positive number is never zero or negative" };
      if (P.v.length === 1) {
        s = trySame(P.node, P.v.length && asRational(P.v) ? numAst(asRational(P.v)) : valAst(P.v), x, steps); if (s) return s;
        var b = ex(P.node.b), E = polyOf(P.node.e, x), q = asRational(b);
        if (E.length === 2 && (q || (b.length === 1 && fmtV(b) === "e"))) {
          if (q && q.n === 1) { // (1/2)^E = v: use base 2 instead
            q = Q(q.d);
            if (numOf(P.v, ENV_E) < 1) { P.v = vdiv(rat(Q(1)), P.v); steps.push({ m: powTxt(String(q.n), polyHtml(E, x)) + " = " + fmtOr(P.v), c: "Flip both sides: 1 over each" }); }
            else { E = pscale(E, Q(-1)); steps.push({ m: powTxt(String(q.n), polyHtml(E, x)) + " = " + fmtOr(P.v), c: "1/" + q.n + " is " + q.n + " to the power −1" }); }
          }
          var bt = q ? baseTxt(rat(q)) : "e", r = logSol(x, bt, P.v, qneg(E[0]), E[1]);
          steps.push({ m: polyHtml(E, x) + " = " + r.log, c: "The log IS the exponent" });
          steps.push({ m: x + " = " + r.html, c: "Get " + x + " alone" });
          return { sols: [r], calc: r.calc };
        }
      }
    }
    steps.length = mark;
    var g = group(expand(L, x).concat(expand(R, x).map(function (z) { return { k: vneg(z.k), a: z.a }; })));
    if (!g.length) return { all: true };
    if (g.length === 1) return { sols: [], why: "A power of a positive number is never zero" };
    if (g.length > 2) throw new Fail(CANT);
    if (!Object.keys(g[0].a).length) g.reverse();
    var ratio = vneg(vdiv(g[1].k, g[0].k)), a = vecAdd(g[0].a, g[1].a, Q(-1));
    if (!(numOf(ratio, ENV_E) > 0)) return { sols: [], why: "A power of a positive number is never zero or negative" };
    if (primitive(a).g.n < 0 && numOf(ratio, ENV_E) < 1) { a = vecAdd({}, a, Q(-1)); ratio = vdiv(rat(Q(1)), ratio); } // 1 over each side
    var pr = primitive(a), rv = vecOfValue(ratio), bt2 = baseTxt(pr.val), qx = vecLog(rv, pr.u);
    steps.push({ m: powTxt(bt2, polyHtml([Q(0), pr.g], x)) + " = " + fmtOr(ratio), c: "Collect the powers into one power" });
    if (qx) return { sols: valueSols([rat(qdiv(qx[0], pr.g))]), solveStep: true };
    var r2 = logSol(x, bt2, ratio, Q(0), pr.g);
    steps.push({ m: polyHtml([Q(0), pr.g], x) + " = " + r2.log, c: "The log IS the exponent" });
    return { sols: [r2], solveStep: !qeq(pr.g, Q(1)), calc: r2.calc };
  }
  function valAst(A) { // a single positive term back into a tree
    var m = A[0], n = numAst(m.k);
    Object.keys(m.rad).forEach(function (p) { n = { t: "mul", a: n, b: { t: "pow", b: { t: "num", v: p }, e: numAst(m.rad[p]) } }; });
    Object.keys(m.vars).forEach(function (p) { n = { t: "mul", a: n, b: { t: "pow", b: { t: "var", v: p }, e: numAst(m.vars[p]) } }; });
    return n;
  }

  // ---------- equations with the letter inside a log ----------
  function logSum(n, x) { // {c: rational, logs: [{k, b, arg: {n, d}}]}
    if (!hasLog(n)) { if (hasX(n, x)) throw new Fail(CANT); var q = asRational(ex(n)); if (!q) throw new Fail(CANT); return { c: q, logs: [] }; }
    function scale(s, k) { return { c: qmul(s.c, k), logs: s.logs.map(function (l) { return { k: qmul(l.k, k), b: l.b, arg: l.arg }; }) }; }
    switch (n.t) {
      case "par": return logSum(n.x, x);
      case "neg": return scale(logSum(n.x, x), Q(-1));
      case "add": return n.a.map(function (y) { return logSum(y, x); }).reduce(function (s, y) { return { c: qadd(s.c, y.c), logs: s.logs.concat(y.logs) }; });
      case "mul": case "div": {
        var cst = hasLog(n.b) ? n.a : n.b, lg = hasLog(n.b) ? n.b : n.a;
        if (hasLog(cst) || hasX(cst, x) || (n.t === "div" && hasLog(n.b))) break;
        var k = asRational(ex(cst)); if (!k) break;
        return scale(logSum(lg, x), n.t === "div" ? qdiv(Q(1), k) : k);
      }
      case "log": return { c: Q(0), logs: [{ k: Q(1), b: n.b, arg: ratOf(n.x, x) }] };
    }
    throw new Fail(CANT);
  }
  function solveLog(L, R, x, steps) {
    var l = logSum(L, x), r = logSum(R, x), logs = l.logs.concat(r.logs.map(function (z) { return { k: qneg(z.k), b: z.b, arg: z.arg }; }));
    var c = qadd(r.c, qneg(l.c)), b = ex(logs[0].b), bk = vecKey(vecOfValue(b));
    if (logs.some(function (z) { return vecKey(vecOfValue(ex(z.b))) !== bk; })) throw new Fail(CANT);
    // same argument twice: add the counts first (2 log x − log x = 3)
    var merged = [];
    logs.forEach(function (z) { var m = merged.filter(function (y) { return peq(y.arg.n, z.arg.n) && peq(y.arg.d, z.arg.d); })[0]; if (m) m.k = qadd(m.k, z.k); else merged.push({ k: z.k, arg: z.arg }); });
    logs = merged.filter(function (z) { return z.k.n !== 0; });
    if (!logs.length) { if (c.n === 0) throw new Fail(CANT); return { sols: [], why: "The two sides can never be equal" }; }
    var D = 1, G = 0; logs.forEach(function (z) { D = lcm(D, z.k.d); }); logs.forEach(function (z) { G = gcd(G, z.k.n * (D / z.k.d)); });
    var s = Q(D, G); if (logs.every(function (z) { return z.k.n < 0; })) s = qneg(s);
    c = qmul(c, s);
    var top = [Q(1)], bot = [Q(1)], bt = b.length === 1 && fmtV(b) === "e" ? "e" : baseTxt(b), left = [], right = [];
    logs.forEach(function (z) {
      var k = qmul(z.k, s).n; if (Math.abs(k) > 6) throw new Fail(CANT);
      for (var i = 0; i < Math.abs(k); i++) { top = pmul(top, k > 0 ? z.arg.n : z.arg.d); bot = pmul(bot, k > 0 ? z.arg.d : z.arg.n); }
      var sideTxt = z.arg.d.length > 1 ? "(" + polyHtml(z.arg.n, x) + ")/(" + polyHtml(z.arg.d, x) + ")" : polyHtml(pscale(z.arg.n, qdiv(Q(1), z.arg.d[0])), x);
      (k > 0 ? left : right).push((Math.abs(k) > 1 ? Math.abs(k) + " " : "") + logName(bt) + "(" + sideTxt + ")");
    });
    var top0 = top, bot0 = bot;
    if (bot.length === 1) { top = pscale(top, qdiv(Q(1), bot[0])); bot = [Q(1)]; }
    var one = bot.length === 1, V = vpow(b, c), K = asRational(V), Vs = powTxt(bt, qshow(c));
    var first = left.join(" + ") + (c.n || !right.length ? (right.length ? " − " + right.join(" − ") : "") + " = " + qshow(c) : " = " + right.join(" + "));
    steps.push({ m: first, c: right.length && !c.n ? "Same log on both sides" : logs.length > 1 ? "Get the logs on one side" : "Get the log alone" });
    if (c.n || !right.length) {
      if (logs.length > 1) steps.push({ m: logName(bt) + (one ? "(" + polyHtml(top, x) + ")" : "((" + polyHtml(top, x) + ")/(" + polyHtml(bot, x) + "))") + " = " + qshow(c), c: right.length ? "Subtracting logs divides, adding multiplies" : "Adding logs multiplies the insides" });
      else if (logs[0] && Math.abs(qmul(logs[0].k, s).n) !== 1) throw new Fail(CANT);
      steps.push({ m: (one ? polyHtml(top, x) : "(" + polyHtml(top, x) + ")/(" + polyHtml(bot, x) + ")") + " = " + Vs, c: "The log IS the exponent: rewrite as a power" });
      if (K && c.n) steps.push({ m: (one ? polyHtml(top, x) : "(" + polyHtml(top, x) + ")/(" + polyHtml(bot, x) + ")") + " = " + qshow(K), c: "Work out the power" });
    } else steps.push({ m: polyHtml(top0, x) + " = " + polyHtml(bot0, x), c: "Same log, so the insides are equal" });
    var vals;
    if (K) {
      var p = psub(top, pscale(bot, K));
      if (pzero(p)) throw new Fail(CANT);
      if (p.length > 2) steps.push({ m: polyHtml(tidy(p), x) + " = 0", c: "Move everything to one side" });
      vals = p.length === 1 ? [] : proots(p);
    } else {
      if (!one) throw new Fail(CANT);
      if (top.length === 2) vals = [vdiv(vadd(V, rat(qneg(top[0]))), rat(top[1]))];
      else if (top.length === 3 && top[1].n === 0) {
        var sq = vdiv(vadd(V, rat(qneg(top[0]))), rat(top[2]));
        if (numOf(sq, ENV_E) < 0) vals = []; else { var rt = vpow(sq, Q(1, 2)); vals = [rt, vneg(rt)]; }
      } else throw new Fail(CANT);
    }
    return { sols: valueSols(vals), solveStep: true, why: vals.length ? "" : "No real number makes the insides equal" };
  }

  // ---------- putting an equation together ----------
  function solText(x, s) {
    if (s.html) return x + " = " + s.html;
    var f = fmtV(s.exact); return f === null ? x + " ≈ " + dec3(s.v) : x + " = " + f;
  }
  function solsText(x, sols) {
    if (sols.length === 2 && sols.every(function (s) { return s.exact && !hasVars(s.exact) && fmtV(s.exact) !== null; })) return joinSols(x, sols.map(function (s) { return s.exact; }));
    return sols.map(function (s) { return solText(x, s); }).join(" or ");
  }
  function decText(x, sols) {
    if (sols.every(function (s) { var q = s.exact && asRational(s.exact); return (q && q.d === 1) || (s.exact && fmtV(s.exact) === null); })) return "";
    return sols.map(function (s) { var q = s.exact && asRational(s.exact); return x + (q && 1000 % q.d === 0 ? " = " : " ≈ ") + dec3(s.v); }).join(" or ");
  }
  function solveEq6(P, typed) {
    var x = letters({ t: "add", a: [P.L, P.R] })[0], st = {}, steps = [], S;
    var L = simp(P.L, st), R = simp(P.R, st);
    if (st.undo) steps.push({ m: show(strip(L)) + " = " + show(strip(R)), c: "A log and a power with the same base undo each other" });
    var inLog = [L, R].some(function (n) { return anyNode(n, function (y) { return y.t === "log" && hasX(y.x, x); }); });
    var inExp = expHas(L, x) || expHas(R, x);
    if (inLog && inExp) throw new Fail(CANT);
    if (inLog) S = solveLog(L, R, x, steps);
    else if (inExp) S = solveExp(L, R, x, steps);
    else S = solvePlain(L, R, x, steps);
    if (S.all) { if (inLog || st.pos) throw new Fail(CANT); return { ok: true, kind: "solve", typed: typed, answer: "All real numbers", decimal: "", steps: steps, note: "Both sides are always equal." }; }
    var good = [], bad = [];
    S.sols.forEach(function (s) {
      var w = testAt(P.L, P.R, x, s.exact, s.v);
      if (w === "ok") good.push(s); else if (w === "domain") bad.push(s); else throw new Fail(CANT);
    });
    scanCheck(P.L, P.R, x, good.map(function (s) { return s.v; }));
    if (S.solveStep && S.sols.length) steps.push({ m: solsText(x, S.sols), c: "Solve for " + x });
    steps = steps.filter(function (s, i) { return !i || s.m !== steps[i - 1].m; });
    if (S.calc) steps.push({ m: S.calc, c: "To type it on a calculator" });
    if (inLog || bad.length) S.sols.forEach(function (s) { steps.push({ m: solText(x, s) + (bad.indexOf(s) >= 0 ? " ✗" : " ✓"), c: bad.indexOf(s) >= 0 ? "Check: it makes the inside of a log zero or negative" : "Check: every log has a positive inside" }); });
    if (!good.length) return { ok: true, kind: "solve", typed: typed, answer: "No real solution", decimal: "", steps: steps, note: bad.length ? bad.map(function (s) { return solText(x, s); }).join(", ") + " makes the inside of a log zero or negative (extraneous)." : S.why || "" };
    return { ok: true, kind: "solve", typed: typed, answer: solsText(x, good), decimal: decText(x, good), steps: steps,
      note: bad.length ? "Checked: " + bad.map(function (s) { return solText(x, s); }).join(", ") + " doesn't work, it makes the inside of a log zero or negative (extraneous)." : "" };
  }
  function solvePlain(L, R, x, steps) { // no letter left in a log or an exponent
    if (!hasX(L, x)) { var t = L; L = R; R = t; }
    if (!hasX(R, x) && (hasLog(R) || !tryRational(R))) {
      var p = polyOf(L, x), rn = strip(R); if (p.length !== 2) throw new Fail(CANT);
      if (rn.t === "log") {
        var ar = ex(rn.x), bv = ex(rn.b), bq = asRational(bv), bt = bq ? baseTxt(bv) : fmtV(bv);
        if (!bq && bt !== "e") throw new Fail(CANT);
        return { sols: [logSol(x, bt, ar, qneg(p[0]), p[1])] };
      }
      return { sols: valueSols([vdiv(vadd(ex(R), rat(qneg(p[0]))), rat(p[1]))]) };
    }
    var d = psub(polyOf(L, x), polyOf(R, x));
    if (d.length === 1) return d[0].n === 0 ? { all: true } : { sols: [], why: "The two sides can never be equal" };
    return { sols: valueSols(proots(d)), solveStep: true, why: "No real number works" };
  }
  function tryRational(n) { try { return asRational(ex(n)); } catch (e) { return null; } }

  // ---------- no letter: true or false ----------
  function tooBig(n) { if (!hasLog(n)) { try { ex(n); } catch (e) { return e.msg === "big"; } return false; } return kids(n).some(tooBig); }
  function truth(P, typed) {
    var steps = [], lg = strip(P.L), other = P.R, st = {};
    if (lg.t !== "log" && strip(P.R).t === "log") { lg = strip(P.R); other = P.L; }
    var sl = simp(P.L, st), sr = simp(P.R, st), a = tryRational(sl), b = tryRational(sr), same, rounded = false;
    var l = dec(P.L, ENV_E), r = dec(P.R, ENV_E);
    if (a && b) same = qeq(a, b);
    else {
      if (tooBig(P.L) || tooBig(P.R) || !isFinite(l) || !isFinite(r)) throw new Fail(CANT);
      var gap = Math.abs(l - r) / Math.max(Math.abs(l), Math.abs(r));
      if (gap < 1e-12) same = true; else if (gap < 1e-8) throw new Fail(CANT); else same = false;
      [[P.L, l, r], [P.R, r, l]].forEach(function (z) { var n = strip(z[0]); if (n.t === "neg") n = strip(n.x); if (!same && n.t === "num" && /\./.test(n.v) && Math.abs(z[1] - z[2]) <= 0.5 * Math.pow(10, -n.v.split(".")[1].length) + 1e-12) rounded = true; });
    }
    var note = "", ans = same ? "True" : rounded ? "True, rounded" : "False";
    if (lg.t === "log" && !hasLog(other)) {
      var o = strip(other), pw = wrapPow(lg.b) + "<sup>" + show(o) + "</sup>", arg = show(strip(lg.x)), ov = dec(other, ENV_E), val = Math.pow(dec(lg.b, ENV_E), ov);
      var exv = null; try { var evq = asRational(vpow(ex(lg.b), asRational(ex(other)))); if (evq) exv = qshow(evq); } catch (e) { exv = null; }
      note = same ? "Power form: " + pw + " = " + arg : rounded ? "Power form: " + pw + " ≈ " + arg
        : "Power form: " + pw + " = " + arg + " is not true, because " + pw + (exv !== null ? " = " + exv : " ≈ " + dec3(val)) + ".";
      steps.push({ m: show(lg) + " = " + show(other), c: "Log form: the log IS the exponent" }, { m: pw + " = " + arg, c: "Power form: base, then exponent, then result" });
      if (!same && !rounded) steps.push({ m: pw + (exv !== null ? " = " + exv : " ≈ " + dec3(val)), c: "Work out the power: it doesn't match" });
    } else if (!same) note = "Left side " + sideVal(a, l) + ", right side " + sideVal(b, r) + ".";
    return { ok: true, kind: "eval", typed: typed, answer: ans, alt: "", decimal: "", steps: steps, note: note };
  }
  function sideVal(q, v) { return q ? "= " + qshow(q) : "≈ " + dec3(v); }
  function wrapPow(b) { b = strip(b); return b.t === "num" || b.t === "var" ? show(b) : "(" + show(b) + ")"; }

  // ---------- evaluate / simplify ----------
  function logSteps(n, q) { // n = log_b(a) = q exactly
    var b = strip(n.b), a = strip(n.x), bs = show(b), as = show(a), out = [{ m: powTxt(bs, "?") + " = " + as, c: "Ask: what power of " + bs + " gives " + as + "?" }];
    if (q.d !== 1) { try {
      var pr = primitive(vecOfValue(ex(b))), k = vecLog(vecOfValue(ex(a)), pr.u)[0], pt = baseTxt(pr.val);
      out.push({ m: powTxt(pt, qshow(pr.g) + " · ?") + " = " + powTxt(pt, qshow(k)), c: "Write both with base " + pt }, { m: qshow(pr.g) + " · ? = " + qshow(k), c: "Same base, so the exponents are equal" });
    } catch (e) { /* the short version is enough */ } }
    out.push({ m: powTxt(bs, qstr(q).replace("-", "−")) + " = " + as, c: "That power works" }, { m: show(n) + " = " + qstr(q).replace("-", "−"), c: "The log IS the exponent" });
    return out;
  }
  function eval6(P, typed) {
    var st = {}, n, steps = [], res = { ok: true, kind: "eval", typed: typed, answer: "", alt: "", decimal: "", note: "" };
    try { n = simp(P.L, st); } catch (e) {
      if (e instanceof Fail && e.msg === "logdom") { res.answer = "Not a real number"; res.note = LOGDOM; return res; }
      throw e;
    }
    var ls = letters(n), top = strip(P.L), E;
    if (ls.length && ls.some(function (x) { return expHas(n, x); })) return simplifyE(n, ls, typed);
    if (ls.length && hasLog(n)) throw new Fail("inexact");
    try { E = ex(n); } catch (e) {
      if (!(e instanceof Fail)) throw e;
      if (e.msg === "notreal") { res.answer = "Not a real number"; res.note = "An even root of a negative number isn't real."; return res; }
      var d = dec(n, ENV_E);
      if ((e.msg === "inexact" || e.msg === "big") && isFinite(d) && !ls.length) {
        res.answer = "≈ " + dec3(d);
        if (top.t === "log" && !/^(e|10)$/.test(show(strip(top.b)))) res.steps = [{ m: show(top) + " = ln(" + show(strip(top.x)) + ") ÷ ln(" + show(strip(top.b)) + ")", c: "To type it on a calculator" }, { m: "≈ " + dec3(d), c: "Round to 3 places" }];
        return res;
      }
      throw e;
    }
    var q = asRational(E), v = numOf(E, ENV_E), f = fmtV(E);
    if (ls.length) {
      if (f === null) throw new Fail("inexact");
      res.answer = f; if (st.undo) res.steps = [{ m: typed + " = " + f, c: "A log and a power with the same base undo each other" }];
      if (st.pos || hasRadical(E)) res.note = "Assumes the letters are positive."; return res;
    }
    if (f === null) { res.answer = "≈ " + dec3(v); return res; }
    res.answer = q ? qstr(q).replace("-", "−") : f;
    if (!(q && q.d === 1)) res.decimal = dec3(v);
    if (top.t === "log" && q) steps = logSteps(top, q);
    if (steps.length) res.steps = steps;
    return res;
  }
  // e^(2x)·e^(3x) = e^(5x)
  function simplifyE(n, ls, typed) {
    var xs = ls.filter(function (x) { return expHas(n, x); }), x = xs[0];
    if (xs.length !== 1 || hasLog(n)) throw new Fail("inexact");
    var g; try { g = group(expandK(n, x)); } catch (e) { throw new Fail("inexact"); }
    if (g.some(function (z) { return z.k.length !== 1 || Object.keys(z.a).some(function (p) { return p !== "e"; }); })) throw new Fail("inexact");
    var out = g.map(function (z, i) {
      var m = z.k[0], vars = {}, c = m.vars.e || Q(0); Object.keys(m.vars).forEach(function (v) { if (v !== "e") vars[v] = m.vars[v]; });
      var e = z.a.e ? "e<sup>" + polyHtml([c, z.a.e[0]], x) + "</sup>" : c.n ? "e" + (qeq(c, Q(1)) ? "" : "<sup>" + qshow(c) + "</sup>") : "";
      var p = monoParts(mono(m.k, m.rad, vars)), num = p.num === "1" && e ? "" : p.num;
      return (i ? (m.k.n < 0 ? " − " : " + ") : m.k.n < 0 ? "−" : "") + num + (/span>$/.test(num) && e ? "·" : "") + e + (p.den ? "/" + (/^\d+$|^[a-z]$/.test(p.den) ? p.den : "(" + p.den + ")") : "");
    }).join("") || "0";
    return { ok: true, kind: "eval", typed: typed, answer: out, alt: "", decimal: "", note: "" };
  }
  function expandK(n, x) { if (anyNode(n, function (y) { return y.t === "var" && y.v === x; }) && !expHas(n, x)) throw new Fail("inexact"); return expand(n, x); }

  function solve6(src, old) {
    try {
      var P = parse6(src), typed = P.R ? show(P.L) + " = " + show(P.R) : show(P.L);
      if (!P.R) return eval6(P, typed);
      var n = letters({ t: "add", a: [P.L, P.R] }).length;
      if (n > 1) throw new Fail("I can only solve for one letter at a time");
      return n ? solveEq6(P, typed) : truth(P, typed);
    } catch (e) {
      if (old) return old;
      if (!(e instanceof Fail)) return { ok: false, msg: "I couldn't read that." };
      var eq = /=/.test(src);
      return { ok: false, msg: e.msg === "logdom" ? LOGDOM : e.msg === "notreal" ? "That has an even root of a negative: not a real number." : e.msg === "big" ? "Those numbers are too big for me." : e.msg === "inexact" ? (eq ? CANT : "I can't simplify that one exactly.") : e.msg };
    }
  }

  // Main entry: returns {ok, kind, typed, answer, alt, decimal, steps, note} or {ok:false, msg}
  function solve(src) {
    var old = null;
    // 2^3x: read strictly it is (2^3)·x, but a student means 2^(3x). Ask instead of answering the wrong problem.
    if (/\d\s*\)?\s*\^\s*[-−]?\s*\d+(\.\d+)?\s*[a-z]/i.test(String(src || ""))) return { ok: false, msg: "Put ( ) around the whole power, e.g. 2^(3x)" };
    if (!/log|ln|e/i.test(String(src || ""))) {
      old = solve5(src);
      if (old.ok || !letterInExponent(src)) return old;
    }
    return solve6(String(src), old);
  }
  function solve5(src) {
    src = String(src || "").trim();
    if (!src) return { ok: false, msg: "" };
    try {
      var P = parse(src), typed = P.R ? show(P.L) + " = " + show(P.R) : show(P.L);
      if (P.R) {
        var S = solveEq(P.L, P.R), x = S.x;
        if (!S.sols.length) return { ok: true, kind: "solve", typed: typed, answer: "No real solution", note: S.noReal, steps: S.steps };
        var ans = joinSols(x, S.sols), dv = S.sols.map(function (v) { return numOf(v); });
        var anyRad = S.sols.some(hasRadical);
        return { ok: true, kind: "solve", typed: typed, answer: ans, decimal: anyRad ? dv.map(function (v) { return x + " ≈ " + decStr(v); }).join(" or ") : "",
          steps: S.steps, note: S.bad && S.bad.length ? "Checked: " + S.bad.map(function (v) { return x + " = " + fmt(v); }).join(", ") + " doesn't work in the original (extraneous)." : "" };
      }
      var d = dec(P.L, {});
      var E;
      try { E = exact(P.L); } catch (e) {
        if (e instanceof Fail && e.msg === "notreal") return { ok: true, kind: "eval", typed: typed, answer: "Not a real number", note: "An even root of a negative number isn't real." };
        if (e instanceof Fail && (e.msg === "inexact" || e.msg === "big") && isFinite(d)) return { ok: true, kind: "eval", typed: typed, answer: "≈ " + decStr(d), note: "" };
        throw e;
      }
      var r = asRational(E), ans2 = fmt(E), alt = hasRadical(E) ? fmtExp(E) : "";
      var decimal = hasVars(E) ? "" : (r && r.d === 1 ? "" : decStr(d));
      return { ok: true, kind: "eval", typed: typed, answer: ans2, alt: alt && alt !== ans2 ? alt : "", decimal: decimal,
        note: hasVars(E) ? "Assumes the letters are positive." : "" };
    } catch (e) {
      if (e instanceof Fail) return { ok: false, msg: e.msg === "notreal" ? "That has an even root of a negative: not a real number." : e.msg === "big" ? "Those numbers are too big for me." : e.msg === "inexact" ? "I can't simplify that one exactly." : e.msg };
      return { ok: false, msg: "I couldn't read that." };
    }
  }

  globalThis.RRSolve = { solve: solve, parse: parse };
})();
