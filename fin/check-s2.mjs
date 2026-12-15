// Independent check for fin/s2.js (sheet #17-37). Usage: node fin/check-s2.mjs   (S2FILE=<path> checks another copy, for sabotage runs)
// Every answer is recomputed from the printed `ex` / `q` text only; carried parameters are never used.
import { createRequire } from "module";
import path from "path";
import { fileURLToPath } from "url";
const require = createRequire(import.meta.url);
globalThis.window = globalThis.window || {};
const FILE = process.env.S2FILE || path.join(path.dirname(fileURLToPath(import.meta.url)), "s2.js");
const G = require(FILE);
const N = Number(process.env.N || 3000);
let fails = 0; const seen = {};
const bad = (sk, m) => { fails++; seen[sk + ":" + m.slice(0, 40)] = (seen[sk + ":" + m.slice(0, 40)] || 0) + 1; if (fails <= 40) console.log("FAIL " + sk + " " + m); };

// ---------- evaluator: complex numbers, variable x, i, sqrt, superscripts, implicit multiplication ----------
const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]];
const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const cdiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; if (!d) throw new Error("div0"); return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
const cneg = (a) => [-a[0], -a[1]];
const cpow = (a, n) => { let r = [1, 0]; for (let k = 0; k < n; k++) r = cmul(r, a); return r; };
const csqrt = (a) => { if (Math.abs(a[1]) < 1e-12) return a[0] >= 0 ? [Math.sqrt(a[0]), 0] : [0, Math.sqrt(-a[0])]; throw new Error("complex sqrt"); };
const VULG = { "½": 0.5, "⅓": 1 / 3, "¼": 0.25, "⅔": 2 / 3, "¾": 0.75 };
const SUPM = { "⁰": 0, "¹": 1, "²": 2, "³": 3, "⁴": 4, "⁵": 5, "⁶": 6, "⁷": 7, "⁸": 8, "⁹": 9 };
function ev(str, x = 0) {
  const s = str.replace(/−/g, "-").replace(/[·×]/g, "*").replace(/\s+/g, "");
  const toks = s.match(/\d+(?:\.\d+)?|[xi]|√|[()+\-*\/]|[⁰¹²³⁴⁵⁶⁷⁸⁹]+|[½⅓¼⅔¾]/g) || [];
  if (toks.join("") !== s) throw new Error("bad chars in " + str);
  let pos = 0; const peek = () => toks[pos];
  const isAtomStart = (t) => t !== undefined && (/^\d/.test(t) || t === "x" || t === "i" || t === "√" || t === "(" || VULG[t] !== undefined);
  function expr() { let v = term(); while (peek() === "+" || peek() === "-") { const o = toks[pos++]; const t = term(); v = o === "+" ? cadd(v, t) : cadd(v, cneg(t)); } return v; }
  function term() {
    let v = factor();
    for (;;) {
      const t = peek();
      if (t === "*") { pos++; v = cmul(v, factor()); }
      else if (t === "/") { pos++; v = cdiv(v, factor()); }
      else if (isAtomStart(t)) v = cmul(v, factor());
      else break;
    }
    return v;
  }
  function factor() { if (peek() === "-") { pos++; return cneg(factor()); } if (peek() === "+") { pos++; return factor(); } return power(); }
  function power() { let a = atom(); while (peek() !== undefined && /^[⁰¹²³⁴⁵⁶⁷⁸⁹]+$/.test(peek())) { const n = Number(peek().split("").map(c => SUPM[c]).join("")); pos++; a = cpow(a, n); } return a; }
  function radicand() { if (peek() === "-") { pos++; return cneg(radicand()); } return atom(); }
  function atom() {
    const t = toks[pos++];
    if (t === undefined) throw new Error("eof in " + str);
    if (/^\d/.test(t)) return [Number(t), 0];
    if (t === "x") return [x, 0];
    if (t === "i") return [0, 1];
    if (VULG[t] !== undefined) return [VULG[t], 0];
    if (t === "√") return csqrt(radicand());
    if (t === "(") { const v = expr(); if (toks[pos++] !== ")") throw new Error("paren in " + str); return v; }
    throw new Error("unexpected " + t + " in " + str);
  }
  const v = expr(); if (pos !== toks.length) throw new Error("trailing in " + str); return v;
}
const near = (a, b) => Math.abs(a[0] - b[0]) < 1e-6 * (1 + Math.abs(b[0])) && Math.abs(a[1] - b[1]) < 1e-6 * (1 + Math.abs(b[1]));
const XS = [-3, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 3, 4];
const eqPoly = (a, b) => XS.every(x => near(ev(a, x), ev(b, x)));
const pmOf = (s) => s.includes("±") ? [s.replace("±", "+"), s.replace("±", "-")] : [s];
const words = (s) => s.trim().split(/\s+/).length;
const nums = (s) => (s.match(/\d+/g) || []).map(Number);
const N_ = (n) => (n < 0 ? "-" : "") + Math.abs(n);

// ---------- generic checks ----------
const NOVIZ_OK = new Set(["Write the bracket twice", "A square means the bracket twice", "Write the powers in order, biggest first", "Put the number in front of i", "Start", "The biggest power of x gives the degree and type", "That number is the leading coefficient", "Biggest power, and the number in front of it"]);
const noviz = {};
function strs(o, k) { return typeof o === "string" ? (k === "t" ? [] : [o]) : Array.isArray(o) ? [].concat(...o.map(e => strs(e))) : o && typeof o === "object" ? [].concat(...Object.keys(o).map(kk => strs(o[kk], kk))) : []; }
function generic(sk, Q) {
  const js = JSON.stringify(Q);
  if (/NaN|undefined|null|Infinity/.test(js)) bad(sk, "NaN/undefined in " + js.slice(0, 80));
  if (typeof Q._n !== "number") bad(sk, "no _n");
  if (!Q.q || !Q.ex || !Q.why) bad(sk, "missing q/ex/why");
  if (!Array.isArray(Q.w) || Q.w.length !== 3) { bad(sk, "need 3 wrong"); return false; }
  if (new Set([Q.c].concat(Q.w)).size !== 4) bad(sk, "answers not distinct: " + [Q.c].concat(Q.w).join(" | "));
  if (Q.walk.length < 3 || Q.walk.length > 7) bad(sk, "walk length " + Q.walk.length);
  const math = [Q.ex, Q.c].concat(Q.w).concat(Q.walk.map(s => s[0]));
  Q.walk.forEach((s, k) => {
    if (words(s[1]) > 10) bad(sk, "caption too long: " + s[1]);
    if (!s[0] || !s[1]) bad(sk, "empty step");
    if (s[2]) strs(s[2]).forEach(t => math.push(t));
    if (k > 0 && !s[2]) { noviz[s[1]] = (noviz[s[1]] || 0) + 1; if (!NOVIZ_OK.has(s[1]) && !/^Put the number in front/.test(s[1])) bad(sk, "step without viz: " + s[1]); }
  });
  math.forEach(m => { if (/-/.test(String(m))) bad(sk, "hyphen-minus in math: " + m); });
  if (Q.walk[0][0] !== Q.ex && !(sk === "fqf" && /=/.test(Q.walk[0][0]))) bad(sk, "first step is not the problem: " + Q.walk[0][0] + " vs " + Q.ex);
  return true;
}
// ---------- viz checks ----------
function viz(sk, step, k, Q, ctx) {
  const v = step[2]; if (!v) return;
  const line = step[0];
  const t = v.t;
  try {
    if (t === "arrows") {
      if (v.out.length !== v.a.length * v.b.length) return bad(sk, "arrows count " + line);
      v.a.forEach((a, j) => v.b.forEach((b, m) => { if (!XS.every(x => near(cmul(ev(a, x), ev(b, x)), ev(v.out[j * v.b.length + m], x)))) bad(sk, "arrows product wrong: " + a + " * " + b + " != " + v.out[j * v.b.length + m]); }));
      // the line is the sum of the products
      if (v.a.length === 1 && v.a[0] === "−1") { const tail = v.out.reduce((q, t, k2) => q + (t[0] === "−" ? " − " + t.slice(1) : " + " + t), ""); if (!line.endsWith(tail)) bad(sk, "flip line does not end with the flipped terms: " + line + " / " + tail); }
      else if (!eqPoly(line, v.out.join("+"))) bad(sk, "arrows line is not the products: " + line + " vs " + v.out.join(" + "));
    } else if (t === "like") {
      v.rows.forEach(r => { if (!XS.every(x => near(ev(r.terms.join("+"), x), ev(r.sum, x)))) bad(sk, "like sum wrong: " + r.terms.join(" + ") + " != " + r.sum); });
      // every term of the line shows up in the rows; total of rows equals the line
      const tot = v.rows.map(r => "(" + r.sum + ")").join("+");
      if (!eqPoly(tot, ctx.value ? ctx.value : tot)) bad(sk, "like rows total != answer");
      const allT = v.rows.map(r => "(" + r.terms.join("+") + ")").join("+");
      if (!eqPoly(allT, line)) bad(sk, "like terms != line: " + allT + " vs " + line);
    } else if (t === "calc") {
      v.rows.forEach(r => { if (!XS.slice(0, 5).every(x => near(ev(r[0], x), ev(r[1], x)))) bad(sk, "calc row not equal: " + r[0] + " vs " + r[1]); });
    } else if (t === "both") {
      const ops = [[v.l, v.l2], [v.r, v.r2]];
      ops.forEach(([a, b]) => { if (!eqPoly("(" + a + ")" + v.op.replace(/^([+-−])\s*/, "$1"), b)) bad(sk, "both: " + a + " " + v.op + " != " + b); });
      if (ctx.sides && (ctx.sides[0] !== v.l || ctx.sides[1] !== v.r)) bad(sk, "both sides differ from ex");
      if (v.r2 !== "0") bad(sk, "both r2 not 0");
    } else if (t === "split") {
      const rhs = (s) => s.replace(/^x=/, "").replace(/\s/g, "").replace(/^x/, "");
      const f = v.from.replace(/\s/g, "").replace(/^x=/, "");
      const [pl, mi] = pmOf(f);
      if (!near(ev(pl), ev(v.l[0].replace(/\s/g, "").replace(/^x=/, ""))) || !near(ev(mi), ev(v.r[0].replace(/\s/g, "").replace(/^x=/, "")))) bad(sk, "split lines not the plus and minus of from");
      [v.l, v.r].forEach(p => { if (!near(ev(p[0].replace(/^x\s*=/, "")), ev(p[1].replace(/^x\s*=/, "")))) bad(sk, "split result wrong: " + p.join(" -> ")); });
    } else if (t === "roots") {
      const m = (Q.walk[k - 1][0].match(/√(\d+)/) || [])[1]; if (!m) return bad(sk, "roots with no number under a root before");
      const prod = v.items.reduce((s, a) => s * Number(a), 1);
      if (prod !== Number(m)) bad(sk, "roots items " + v.items.join("*") + " != " + m);
      const out = Number(v.out), left = v.left ? Number(v.left) : 1;
      if (out * out * left !== Number(m)) bad(sk, "roots out/left wrong for " + m);
      if (left > 1 && primeDup(left)) bad(sk, "roots left still has a pair");
    } else if (t === "plug") {
      const joined = v.parts.map(p => p.to || p.s).join("").replace(/\s/g, "");
      if (joined !== line.replace(/\s/g, "")) bad(sk, "plug join != line: " + joined + " vs " + line);
      v.parts.forEach(p => { if (p.to && !v.key.length) { const b = p.s.slice(0, -1); if (!p.s.endsWith("²") || p.to !== b + b) bad(sk, "square not written twice " + p.s); } else if (p.to) { const kv = v.key.find(e => e[0] === p.s); if (!kv || p.to.replace(/[()]/g, "") !== kv[1]) bad(sk, "plug key mismatch " + p.s + "->" + p.to); } });
      if (ctx.plugVals) { const rhs = line.replace(/^x\s*=/, ""); const got = ctx.isEq ? pmOf(rhs).map(s => ev(s)) : [ev(line)]; if (!ctx.plugVals(got)) bad(sk, "plug value wrong: " + line); }
      if (ctx.keyExpect) { const e = ctx.keyExpect; v.key.forEach(([l, val]) => { if (e[l] !== undefined && Number(val.replace("−", "-")) !== e[l]) bad(sk, "plug key value " + l + "=" + val + " vs " + e[l]); }); }
    } else if (t === "disc") {
      if (v.v !== ctx.D) bad(sk, "disc v " + v.v + " != " + ctx.D);
    } else if (t === "graph" && v.end) {
      if (v.end[0] !== ctx.deg || v.end[1] !== ctx.sign) bad(sk, "graph end " + v.end + " vs " + ctx.deg + "," + ctx.sign);
    } else if (t === "sort") {
      // same terms, powers strictly falling, the highlighted one has the biggest power
      const core = a => a.map((x, i) => (i || /^−/.test(x) ? x : "+" + x).replace(/ /g, "")), pw = x => { const m = x.match(/x([⁰¹²³⁴⁵⁶⁷⁸⁹]*)$/); return m ? (m[1] ? "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(m[1]) : 1) : 0; };
      if (core(v.from).sort().join() !== core(v.to).sort().join()) bad(sk, "sort changed the terms " + JSON.stringify(v));
      if (v.to.some((x, i) => i && pw(x) >= pw(v.to[i - 1])) || v.hi !== 0) bad(sk, "sort not in order " + JSON.stringify(v));
    } else bad(sk, "unknown viz " + t);
  } catch (e) { bad(sk, "viz error (" + t + "): " + e.message + " in " + line); }
}
function primeDup(n) { for (let f = 2; f * f <= n; f++) if (n % (f * f) === 0) return true; return false; }
const sqfOK = (s) => (s.match(/√\(?(\d+)/g) || []).every(m => !primeDup(Number(m.replace(/\D/g, ""))));
const isSq = (n) => { const r = Math.round(Math.sqrt(n)); return r * r === n; };

const COUNT = {};
const bump = (sk, key) => { COUNT[sk] = COUNT[sk] || {}; COUNT[sk][key] = (COUNT[sk][key] || 0) + 1; };

/* ================= fcpx ================= */
function chk_fcpx(Q) {
  const sk = "fcpx";
  let V; try { V = ev(Q.ex); } catch (e) { return bad(sk, "cannot parse ex " + Q.ex); }
  bump(sk, "n" + Q._n);
  const shape = Q._n === 17 ? /^√−\d+$/ : Q._n === 18 ? /^√−\d+$/ : Q._n === 19 || Q._n === 20 ? /^−?\d+√−\d+$/ : Q._n === 21 ? /^\(.*\) − \(.*\)$/ : /^\(.*\) \+ \(.*\)$/;
  if (!shape.test(Q.ex)) bad(sk, "shape for #" + Q._n + ": " + Q.ex);
  if (Q._n <= 20) { const nn = Number(Q.ex.match(/√−(\d+)/)[1]); if ((Q._n === 17 || Q._n === 19) !== isSq(nn)) bad(sk, "square/non-square wrong for #" + Q._n + " " + Q.ex); if (nn > 100) bad(sk, "too big " + Q.ex); }
  try {
    if (!near(ev(Q.c), V)) bad(sk, "right answer wrong: " + Q.ex + " -> " + Q.c + " (true " + V + ")");
    if (!sqfOK(Q.c) || /√−/.test(Q.c)) bad(sk, "answer not simplified " + Q.c);
    Q.w.forEach(w => { if (near(ev(w), V)) bad(sk, "wrong answer equals right: " + w + " for " + Q.ex); if (!sqfOK(w)) bad(sk, "wrong answer not simplified " + w); });
    Q.walk.forEach(s => { if (!near(ev(s[0]), V)) bad(sk, "walk line not equivalent: " + s[0] + " for " + Q.ex); });
    if (Q.walk[Q.walk.length - 1][0] !== Q.c) bad(sk, "last line is not the answer");
  } catch (e) { bad(sk, "eval error " + e.message + " ex=" + Q.ex); }
  Q.walk.forEach((s, k) => viz(sk, s, k, Q, {}));
}
/* ================= fcmul ================= */
function chk_fcmul(Q) {
  const sk = "fcmul"; bump(sk, "n" + Q._n);
  let V; try { V = ev(Q.ex); } catch (e) { return bad(sk, "cannot parse " + Q.ex); }
  const shape = Q._n === 23 ? /^[−\d]+i?\(.*\)$|^−?\d+i?\(.*\)$/ : Q._n === 24 ? /^\(.*\)\(.*\)$/ : /^\(.*\)²$/;
  if (!shape.test(Q.ex)) bad(sk, "shape #" + Q._n + ": " + Q.ex);
  try {
    if (!near(ev(Q.c), V)) bad(sk, "right wrong: " + Q.ex + " -> " + Q.c);
    Q.w.forEach(w => { if (near(ev(w), V)) bad(sk, "wrong equals right: " + w); });
    Q.walk.forEach(s => { if (!near(ev(s[0]), V)) bad(sk, "walk line not equivalent: " + s[0] + " for " + Q.ex); });
    if (Q.walk[Q.walk.length - 1][0] !== Q.c) bad(sk, "last line != answer");
    [Q.c].concat(Q.w).forEach(a => { if (/[²√]/.test(a)) bad(sk, "answer not standard form " + a); });
  } catch (e) { bad(sk, "eval " + e.message + " " + Q.ex); }
  if (Q._n === 25 && !Q.walk.some(s => s[0] === Q.ex.slice(0, -1) + Q.ex.slice(0, -1))) bad(sk, "square: first step must write it twice");
  Q.walk.forEach((s, k) => viz(sk, s, k, Q, { value: null }));
}
/* ================= fdisc ================= */
function abcOf(ex) {
  const [L, R] = ex.split(" = "); const f = (x) => ev(L, x)[0] - ev(R, x)[0];
  const c = f(0), a = (f(1) + f(-1)) / 2 - c, b = (f(1) - f(-1)) / 2;
  if (![a, b, c].every(v => Math.abs(v - Math.round(v)) < 1e-9)) throw new Error("not integer quadratic " + ex);
  return [a, b, c, L, R];
}
function chk_fdisc(Q) {
  const sk = "fdisc"; bump(sk, "n" + Q._n);
  let a, b, c, L, R; try { [a, b, c, L, R] = abcOf(Q.ex); } catch (e) { return bad(sk, "cannot parse " + Q.ex + " " + e.message); }
  if (!a) bad(sk, "not quadratic");
  const D = b * b - 4 * a * c; const kind = D > 0 ? "pos" : D === 0 ? "zero" : "neg"; bump(sk, kind);
  const want = D > 0 ? "Two real solutions" : D === 0 ? "One real solution" : "Two imaginary solutions";
  const moved = !/ = 0$/.test(Q.ex); bump(sk, moved ? "moved" : "std");
  if (Q.c !== want) bad(sk, "right answer " + Q.c + " but D=" + D + " for " + Q.ex);
  Q.w.forEach(w => { if (w === want) bad(sk, "wrong answer is right"); });
  const types = ["Two real solutions", "One real solution", "Two imaginary solutions"];
  const four = [Q.c].concat(Q.w); if (!types.every(t => four.includes(t))) bad(sk, "missing a standard type");
  const extra = four.filter(t => !types.includes(t)); if (extra.length !== 1 || !["No solutions", "One imaginary solution"].includes(extra[0])) bad(sk, "4th answer " + extra);
  if (Q._n === 27 && !moved) bad(sk, "#27 must need moving");
  if (Q.c.constructor !== String || !Q.words) bad(sk, "words flag");
  if (Math.abs(D) > 100) bad(sk, "|D| big " + D);
  try {
    Q.walk.forEach((s, k) => {
      const line = s[0];
      if (k === Q.walk.length - 1) { if (line !== Q.c) bad(sk, "last line != answer"); return; }
      if (/=/.test(line)) { if (k > 0) { const [a2, b2, c2] = abcOf(line); if (a2 !== a || b2 !== b || c2 !== c || !/ = 0$/.test(line)) bad(sk, "moved line not equivalent/standard: " + line); } return; }
      if (!near(ev(line), [D, 0])) bad(sk, "walk line value != D: " + line + " D=" + D);
    });
  } catch (e) { bad(sk, "eval " + e.message); }
  Q.walk.forEach((s, k) => viz(sk, s, k, Q, { D, sides: [L, R], plugVals: (g) => g.length === 1 && near(g[0], [D, 0]), keyExpect: { a, b, c } }));
  if (moved && !Q.walk.some(s => s[2] && s[2].t === "both")) bad(sk, "moved but no both viz");
  if (!moved && Q.walk.some(s => s[2] && s[2].t === "both")) bad(sk, "both viz without moving");
  if (!Q.walk.some(s => s[2] && s[2].t === "disc")) bad(sk, "no disc viz");
}
/* ================= fqf ================= */
function chk_fqf(Q) {
  const sk = "fqf"; bump(sk, "n" + Q._n);
  let a, b, c; try { [a, b, c] = abcOf(Q.ex); } catch (e) { return bad(sk, "cannot parse " + Q.ex); }
  const D = b * b - 4 * a * c;
  if (D < 0) return bad(sk, "imaginary question " + Q.ex);
  const sd = Math.sqrt(D), roots = [(-b + sd) / (2 * a), (-b - sd) / (2 * a)];
  const uniq = (arr) => { const o = []; arr.forEach(v => { if (!o.some(u => Math.abs(u - v) < 1e-9)) o.push(v); }); return o.sort((p, q) => p - q); };
  const R0 = uniq(roots);
  const setOf = (ans) => uniq([].concat(...ans.split(" or ").map(p => { if (!/^x = /.test(p)) throw new Error("bad answer form " + ans); return pmOf(p.replace(/^x = /, "")).map(s => { const v = ev(s); if (Math.abs(v[1]) > 1e-9) throw new Error("complex"); return v[0]; }); })));
  const sameSet = (A, B) => A.length === B.length && A.every((v, i) => Math.abs(v - B[i]) < 1e-9);
  const rational = isSq(D); bump(sk, D === 0 ? "zero" : rational ? "perfect" : "irr"); bump(sk, rational ? "rational" : "irrational");
  try {
    if (!sameSet(setOf(Q.c), R0)) bad(sk, "right wrong: " + Q.ex + " -> " + Q.c + " roots " + R0);
    Q.w.forEach(w => { if (sameSet(setOf(w), R0)) bad(sk, "wrong equals right: " + w + " for " + Q.ex); });
    [Q.c].concat(Q.w).forEach(a2 => { if (!sqfOK(a2)) bad(sk, "not simplified: " + a2); });
    if (rational && /√/.test(Q.c)) bad(sk, "rational answer has root");
    if (!rational) { if ((Q.c.match(/√/g) || []).length !== 1 || !(/±/.test(Q.c))) bad(sk, "irrational form " + Q.c); if (primeDup(D)) bad(sk, "D not squarefree " + D); }
    if (rational && D !== 0 && !/ or x = /.test(Q.c)) bad(sk, "two roots expected " + Q.c);
    if (D === 0 && / or /.test(Q.c)) bad(sk, "one root expected");
    Q.walk.forEach((s, k) => {
      const line = s[0];
      if (/^x\s*=/.test(line)) {
        const got = uniq([].concat(...line.split(/ and | or /).map(p => pmOf(p.replace(/^x\s*=\s*/, "")).map(z => ev(z)[0]))));
        if (!sameSet(got, R0)) bad(sk, "line roots wrong: " + line + " expect " + R0);
      } else if (/=/.test(line)) {
        const [a2, b2, c2] = abcOf(line); if (a2 !== a || b2 !== b || c2 !== c) bad(sk, "moved line not equivalent " + line);
      }
    });
    if (Q.walk[Q.walk.length - 1][0] !== Q.c) bad(sk, "last line != answer");
  } catch (e) { bad(sk, "eval " + e.message + " " + Q.ex + " / " + Q.c); }
  const sides = / = 0$/.test(Q.ex) ? null : Q.ex.split(" = ");
  Q.walk.forEach((s, k) => viz(sk, s, k, Q, { sides, isEq: true, plugVals: (g) => sameSet(uniq(g.map(z => z[0])), R0), keyExpect: { a, b, c } }));
  if (Q._n === 29 && / = 0$/.test(Q.ex)) bad(sk, "#29 should need moving");
}
/* ================= fpev ================= */
function chk_fpev(Q) {
  const sk = "fpev"; bump(sk, "n" + Q._n);
  const xm = Q.q.match(/^Find f\((.+)\)\.$/); if (!xm) return bad(sk, "q form " + Q.q);
  const x0 = Number(xm[1].replace("−", "-"));
  const body = Q.ex.replace(/^f\(x\) = /, "");
  const V = ev(body, x0)[0];
  const deg = Math.max(...(body.match(/x([²³⁴⁵])?/g) || []).map(t => t === "x" ? 1 : SUPM[t[1]]));
  if (Q._n === 33 && deg !== 3) bad(sk, "#33 not cubic"); if (Q._n === 34 && (deg !== 4 || ![-2, -1, 1, 2].includes(x0))) bad(sk, "#34 not quartic at ±1,±2");
  if (Q._n === 33 && Math.abs(x0) > 3) bad(sk, "x too big"); bump(sk, "x" + x0);
  if (Number(Q.c.replace("−", "-")) !== V) bad(sk, "right wrong: " + Q.ex + " at " + x0 + " = " + V + " not " + Q.c);
  Q.w.forEach(w => { if (Number(w.replace("−", "-")) === V) bad(sk, "wrong equals right"); });
  if (Math.abs(V) > 100) bad(sk, "answer big " + V);
  Q.walk.forEach((s, k) => {
    if (k === 0) return;
    const line = s[0].replace(/^f\(.*?\) = /, "");
    try { if (Math.abs(ev(line)[0] - V) > 1e-9) bad(sk, "walk line value " + ev(line)[0] + " != " + V + ": " + s[0]); } catch (e) { bad(sk, "eval " + s[0]); }
  });
  if (Q.walk[Q.walk.length - 1][0] !== "f(" + N_(x0).replace("-", "−") + ") = " + Q.c) bad(sk, "last line");
  Q.walk.forEach((s, k) => viz(sk, s, k, Q, { plugVals: (g) => Math.abs(g[0][0] - V) < 1e-9, keyExpect: { x: x0 } }));
  const pl = Q.walk[1][2]; if (!pl || pl.t !== "plug") bad(sk, "step 2 must be plug viz");
  else { const nx = pl.parts.filter(p => p.s === "x").length; if (nx !== (body.match(/x/g) || []).length) bad(sk, "plug x count"); }
  // x^p rows: the powers viz really are x0^p
  const pw = Q.walk[2][2]; if (pw) pw.rows.forEach(r => { const m = r[0].match(/^\((.+)\)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/); if (m) { const e = Number([...m[2]].map(c => SUPM[c]).join("")); if (Math.pow(Number(m[1].replace("−", "-")), e) !== Number(r[1].replace("−", "-"))) bad(sk, "power row"); } else bad(sk, "power row shape " + r[0]); });
}
/* ================= fend ================= */
const NAMES = ["constant", "linear", "quadratic", "cubic", "quartic", "quintic"];
function termsOf(body) {
  const ts = []; const re = /([+-]?)\s*([^+\-]+)/g; const s = body.replace(/−/g, "-").replace(/\s+/g, ""); let m;
  const parts = s.match(/[+-]?[^+-]+/g);
  parts.forEach(p => {
    const sg = p[0] === "-" ? -1 : 1; const t = p.replace(/^[+-]/, "");
    let mm = t.match(/^(\d+|[½⅓¼⅔¾])?x([²³⁴⁵])?$/);
    if (mm) { const c = mm[1] === undefined ? 1 : (VULG[mm[1]] !== undefined ? VULG[mm[1]] : Number(mm[1])); ts.push({ p: mm[2] ? SUPM[mm[2]] : 1, c: sg * c }); return; }
    if (/^\d+$/.test(t)) { ts.push({ p: 0, c: sg * Number(t) }); return; }
    if (/^√\d+$/.test(t)) { ts.push({ p: 0, c: sg * Math.sqrt(Number(t.slice(1))) }); return; }
    throw new Error("term " + t);
  });
  return ts;
}
function chk_fend(Q) {
  const sk = "fend"; bump(sk, "n" + Q._n);
  const body = Q.ex.replace(/^f\(x\) = /, "");
  let T; try { T = termsOf(body); } catch (e) { return bad(sk, "parse " + Q.ex + " " + e.message); }
  const deg = Math.max(...T.map(t => t.p)); const lead = T.find(t => t.p === deg); const sign = lead.c > 0 ? 1 : -1;
  if (T.filter(t => t.p === deg).length !== 1) bad(sk, "repeated lead power");
  const inOrder = T.every((t, k) => k === 0 || T[k - 1].p > t.p);
  bump(sk, inOrder ? "inorder" : "scrambled"); if (T.length < deg + 1) bump(sk, "missing power"); if (!Number.isInteger(lead.c)) bump(sk, "fraclead"); if (/√/.test(Q.ex)) bump(sk, "sqrtconst");
  if (T.length < 3 || T.length > 5) bad(sk, "term count " + T.length);
  bump(sk, "deg" + deg);
  if (T[0].p !== deg) bump(sk, "firstNotBiggest");
  const comb = /^State/.test(Q.q); bump(sk, comb ? "combined" : "endq");
  try {
    if (comb) {
      const m = Q.c.match(/^Degree (\d), (\w+), leading coefficient (.+)$/); if (!m) return bad(sk, "combined form " + Q.c);
      if (Number(m[1]) !== deg || m[2] !== NAMES[deg] || Math.abs(ev(m[3])[0] - lead.c) > 1e-9) bad(sk, "combined right wrong " + Q.c + " for " + Q.ex);
      Q.w.forEach(w => { const mw = w.match(/^Degree (\d), (\w+), leading coefficient (.+)$/); if (!mw) return bad(sk, "wrong form " + w); if (Number(mw[1]) === deg && mw[2] === NAMES[deg] && Math.abs(ev(mw[3])[0] - lead.c) < 1e-9) bad(sk, "wrong equals right " + w); });
      if (T[0].p !== deg && T[0].p !== 0) { const slip = "Degree " + T[0].p; if (!Q.w.some(w => w.startsWith(slip + ", " + NAMES[T[0].p] + ", leading coefficient "))) bad(sk, "first-term slip missing"); else bump(sk, "slipPresent"); }
    } else {
      const m = Q.c.match(/^as x → −∞, y → ([+−])∞; as x → \+∞, y → ([+−])∞$/); if (!m) return bad(sk, "end form " + Q.c);
      const Rr = sign, Ll = deg % 2 === 0 ? sign : -sign;
      if ((m[1] === "+" ? 1 : -1) !== Ll || (m[2] === "+" ? 1 : -1) !== Rr) bad(sk, "end right wrong " + Q.c + " for " + Q.ex);
      const forms = [Q.c].concat(Q.w).map(s => s.match(/^as x → −∞, y → ([+−])∞; as x → \+∞, y → ([+−])∞$/)); if (forms.some(f => !f)) bad(sk, "end wrong form"); else if (new Set(forms.map(f => f[1] + f[2])).size !== 4) bad(sk, "end combos not 4 distinct");
    }
    Q.walk.forEach((s, k) => {
      if (/^f\(x\) = /.test(s[0]) && k > 0) { const T2 = termsOf(s[0].replace(/^f\(x\) = /, "")); if (!T2.every((t, j) => j === 0 || T2[j - 1].p > t.p)) bad(sk, "standard form not in order"); if (!eqPoly(s[0].replace(/^f\(x\) = /, ""), body)) bad(sk, "standard form differs from ex"); bump(sk, "stdline"); }
    });
    if (Q.walk[Q.walk.length - 1][0] !== Q.c) bad(sk, "last != answer");
    if (inOrder && Q.walk.some((s, k) => k > 0 && /^f\(x\) = /.test(s[0]))) bad(sk, "reorder step on an ordered polynomial");
    if (!inOrder && !Q.walk.some((s, k) => k > 0 && /^f\(x\) = /.test(s[0]))) bad(sk, "no standard form step");
  } catch (e) { bad(sk, "eval " + e.message + " " + Q.ex); }
  Q.walk.forEach((s, k) => viz(sk, s, k, Q, { deg, sign }));
  if (!Q.walk.some(s => s[2] && s[2].end)) bad(sk, "no graph end viz");
}
/* ================= fpops ================= */
function chk_fpops(Q) {
  const sk = "fpops"; bump(sk, "n" + Q._n);
  let ok = true;
  const shape = Q._n === 35 ? /^\(.*\) \+ \(.*\)$/ : Q._n === 36 ? /^\(.*\) − \(.*\)$/ : /^\(.*\)\(.*\)$/;
  if (!shape.test(Q.ex)) bad(sk, "shape #" + Q._n + " " + Q.ex);
  const brs = Q.ex.match(/\([^()]*\)/g);
  const cnt = (b) => b.split(/ [+−] /).length;
  if (Q._n === 37) { if (cnt(brs[0]) !== 2 || cnt(brs[1]) !== 3) bad(sk, "37 bracket sizes"); const pw = Q.ex.split(")(")[1]; const ps = (pw.match(/x[²³⁴⁵]?/g) || []).length + (/ [+−] \d+\)$/.test(")" + pw) ? 1 : 0); const exps = (pw.replace(")", "").split(/ [+−] /)).map(t => /x/.test(t) ? (t.match(/x([²³⁴⁵])?/)[1] ? SUPM[t.match(/x([²³⁴⁵])?/)[1]] : 1) : 0).sort((a, b) => b - a); if (exps.length === 3 && exps[0] - exps[2] > 2) bump(sk, "skipped"); }
  else { if (cnt(brs[0]) < 4 || cnt(brs[0]) > 5 || cnt(brs[1]) < 3 || cnt(brs[1]) > 5) bad(sk, "bracket sizes " + Q.ex); if (!/^\(\d?x?[²³⁴⁵]?.*\)/.test(Q.ex)) { } const inO = (b) => { const e = b.slice(1, -1).split(/ [+−] /).map(t => { const m = t.replace(/^−/, "").match(/x([²³⁴⁵])?/); return m ? (m[1] ? SUPM[m[1]] : 1) : 0; }); return e.every((v, i) => i === 0 || e[i - 1] > v); }; bump(sk, inO(brs[0]) && inO(brs[1]) ? "bothordered" : "outoforder"); }
  const pre = (v) => v;
  try {
    const V = (x) => ev(Q.ex, x);
    if (!XS.every(x => near(ev(Q.c, x), V(x)))) bad(sk, "right answer wrong: " + Q.ex + " -> " + Q.c);
    Q.w.forEach(w => { if (XS.every(x => near(ev(w, x), V(x)))) bad(sk, "wrong equals right: " + w + " for " + Q.ex); });
    Q.walk.forEach(s => { if (!XS.every(x => near(ev(s[0], x), V(x)))) bad(sk, "walk line not equivalent: " + s[0] + " for " + Q.ex); });
    if (Q.walk[Q.walk.length - 1][0] !== Q.c) bad(sk, "last != answer");
    if (nums(Q.ex).concat(nums(Q.c)).some(v => v > 13)) bad(sk, "coefficient > 13: " + Q.ex + " -> " + Q.c);
    const body = Q.c; if (body !== "0") { const ts = termsOf(body); if (!ts.every((t, j) => j === 0 || ts[j - 1].p > t.p)) bad(sk, "answer not in standard order " + Q.c); if (ts.some(t => t.c === 0)) bad(sk, "zero term in answer"); }
  } catch (e) { bad(sk, "eval " + e.message + " " + Q.ex); }
  Q.walk.forEach((s, k) => viz(sk, s, k, Q, { value: null }));
  if (Q._n === 36 && !Q.walk.some(s => s[2] && s[2].t === "arrows")) bad(sk, "subtract needs flip arrows");
}

const SK = { fcpx: [chk_fcpx, [17, 18, 19, 20, 21, 22]], fcmul: [chk_fcmul, [23, 24, 25]], fdisc: [chk_fdisc, [26, 27, 28]], fqf: [chk_fqf, [29, 30]], fpev: [chk_fpev, [33, 34]], fend: [chk_fend, [31, 32]], fpops: [chk_fpops, [35, 36, 37]] };
for (const sk of Object.keys(SK)) {
  const [fn, ns] = SK[sk];
  for (let i = 0; i < N; i++) {
    let Q;
    try { Q = G[sk](); } catch (e) { bad(sk, "generator threw: " + e.message); continue; }
    if (!generic(sk, Q)) continue;
    if (!ns.includes(Q._n)) bad(sk, "_n " + Q._n + " not in skill");
    try { fn(Q); } catch (e) { bad(sk, "checker threw: " + e.message + " " + Q.ex); }
  }
  // mixes
  const C = COUNT[sk] || {}, share = (k) => (C[k] || 0) / N;
  ns.forEach(n => { if (share("n" + n) < 0.6 / ns.length) bad(sk, "sheet number #" + n + " too rare " + share("n" + n)); });
  if (sk === "fdisc") { ["pos", "zero", "neg"].forEach(k => { if (Math.abs(share(k) - 1 / 3) > 0.04) bad(sk, "kind mix " + k + " " + share(k)); }); if (share("moved") < 0.25) bad(sk, "too few moved"); if (share("std") < 0.3) bad(sk, "too few standard"); }
  if (sk === "fqf") { if (share("rational") < 0.74 || share("rational") > 0.86) bad(sk, "rational share " + share("rational")); if (share("zero") < 0.05) bad(sk, "zero rare"); }
  if (sk === "fend") { if (Math.abs(share("combined") - 0.5) > 0.05) bad(sk, "combined/end mix " + share("combined")); if (share("scrambled") < 0.8) bad(sk, "scrambled share"); if (!share("missing power") || !share("fraclead") || !share("sqrtconst")) bad(sk, "need missing power, fraction lead and sqrt constant"); if (share("firstNotBiggest") < 0.6) bad(sk, "first-term trap too rare"); if (share("slipPresent") < 0.3 * 0.5 * 0.6) bad(sk, "slip rarely present"); }
  if (sk === "fpev") { [-3, -2, -1, 1, 2, 3].forEach(x => { if (!share("x" + x) && !(x === 1 || x === 3 || x === -3)) bad(sk, "x " + x + " never used"); }); }
  if (sk === "fpops") { if (!share("skipped")) bad(sk, "never a skipped power in #37"); if (share("outoforder") < 0.5) bad(sk, "out of order rare"); }
}
const nv = Object.keys(noviz).map(k => k + " x" + noviz[k]).join("; ");
console.log("steps without a viz (by caption): " + nv);
console.log("mix counts: " + JSON.stringify(Object.fromEntries(Object.entries(COUNT).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).filter(([a]) => !/^x-?\d/.test(a)).map(([a, b]) => [a, +(b / N).toFixed(2)]))]))));
console.log(fails ? "FAILED " + fails + " failures (" + Object.keys(seen).length + " kinds)" : "all ok");
process.exit(fails ? 1 : 0);
