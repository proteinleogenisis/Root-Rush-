// Independent math check for fin/b.js. Usage: node fin/check-b.mjs .   (arg is ignored; file is fin/b.js)
import { createRequire } from "module";
import path from "path";
import { fileURLToPath } from "url";
const require = createRequire(import.meta.url);
globalThis.window = globalThis.window || {};
const U = require(path.join(path.dirname(fileURLToPath(import.meta.url)), "b.js"));
const N = 2000;
let fails = 0; const seen = {};
const bad = (m) => { fails++; if (fails <= 30) console.log("FAIL " + m); };

// ---- tiny complex parser (separate from b.js) ----
const cadd = (x, y) => [x[0] + y[0], x[1] + y[1]];
const cmul = (x, y) => [x[0] * y[0] - x[1] * y[1], x[0] * y[1] + x[1] * y[0]];
const cdiv = (x, y) => { const d = y[0] * y[0] + y[1] * y[1]; return [(x[0] * y[0] + x[1] * y[1]) / d, (x[1] * y[0] - x[0] * y[1]) / d]; };
function parseC(str) {
  const toks = str.replace(/−/g, "-").replace(/\s+/g, "").match(/\d+|i|√|[-+*/()]/g) || [];
  if (toks.join("") !== str.replace(/−/g, "-").replace(/\s+/g, "")) throw new Error("bad chars in " + str);
  let pos = 0;
  const peek = () => toks[pos];
  function expr() { let v = term(); while (peek() === "+" || peek() === "-") { const o = toks[pos++]; const t = term(); v = o === "+" ? cadd(v, t) : cadd(v, [-t[0], -t[1]]); } return v; }
  function term() {
    let v = unary();
    for (;;) {
      const t = peek();
      if (t === "/") { pos++; v = cdiv(v, unary()); }
      else if (t === "*") { pos++; v = cmul(v, unary()); }
      else if (t === "i" || t === "√" || t === "(" || (t && /^\d/.test(t))) v = cmul(v, atom());
      else break;
    }
    return v;
  }
  function unary() { if (peek() === "-") { pos++; const v = unary(); return [-v[0], -v[1]]; } if (peek() === "+") { pos++; return unary(); } return atom(); }
  function atom() {
    const t = toks[pos++];
    if (t === undefined) throw new Error("eof in " + str);
    if (/^\d+$/.test(t)) return [Number(t), 0];
    if (t === "i") return [0, 1];
    if (t === "√") { const a = atom(); if (a[1] !== 0 || a[0] < 0) throw new Error("bad radical in " + str); return [Math.sqrt(a[0]), 0]; }
    if (t === "(") { const v = expr(); if (toks[pos++] !== ")") throw new Error("paren in " + str); return v; }
    throw new Error("unexpected " + t + " in " + str);
  }
  const v = expr(); if (pos !== toks.length) throw new Error("trailing in " + str); return v;
}
const key = (z) => { const f = (x) => { const r = Math.round(x * 1e6) / 1e6; return r === 0 ? 0 : r; }; return f(z[0]) + "," + f(z[1]); };
const sameC = (x, y) => Math.abs(x[0] - y[0]) < 1e-6 && Math.abs(x[1] - y[1]) < 1e-6;
// solution set from "x = A or x = B" / "x = P ± Q"
function parseSet(ans) {
  const out = [];
  ans.split(" or ").forEach(part => {
    const rhs = part.replace(/^x\s*=\s*/, "");
    if (rhs.includes("±")) { out.push(parseC(rhs.replace("±", "+"))); out.push(parseC(rhs.replace("±", "-"))); }
    else out.push(parseC(rhs));
  });
  const m = new Map(); out.forEach(z => m.set(key(z), z)); return Array.from(m.values());
}
const sameSet = (A, B) => A.length === B.length && A.every(z => B.some(w => sameC(z, w)));
// polynomial a x^2 + b x + c = 0 from the displayed equation
function parsePoly(side) {
  const co = [0, 0, 0];
  const s = side.replace(/−/g, "-").replace(/\s+/g, "").replace(/-/g, "+-").split("+").filter(Boolean);
  s.forEach(t => {
    const m = /^(-?)(\d*)(x²|x)?$/.exec(t); if (!m) throw new Error("poly term " + t);
    const num = m[2] === "" ? (m[3] ? 1 : NaN) : Number(m[2]); if (Number.isNaN(num)) throw new Error("poly " + t);
    const v = (m[1] ? -1 : 1) * num;
    co[m[3] === "x²" ? 0 : m[3] === "x" ? 1 : 2] += v;
  });
  return co;
}
function parseEq(ex) { const [l, r] = ex.split("="); const L = parsePoly(l), R = parsePoly(r); return [L[0] - R[0], L[1] - R[1], L[2] - R[2]]; }
const squarefree = (n) => { for (let f = 2; f * f <= n; f++) if (n % (f * f) === 0) return false; return true; };
function checkRadicals(s, tag) { (s.match(/√(\d+)/g) || []).forEach(m => { if (!squarefree(Number(m.slice(1)))) bad(tag + " radical not simplest: " + s); }); }
function checkReduced(s, tag) {
  const m = /\(([^()]*)\)\/(\d+)/.exec(s); if (!m) return;
  const gcd = (x, y) => y ? gcd(y, x % y) : x;
  const parts = m[1].replace(/\u2212/g, "-").replace(/\s+/g, "").split("\u00b1");
  if (parts.length !== 2) return;
  const P = Math.abs(parseInt(parts[0], 10) || 0), Q = /^\d/.test(parts[1]) ? parseInt(parts[1], 10) : 1;
  if (gcd(gcd(P, Q), Number(m[2])) > 1) bad(tag + " not reduced: " + s);
}
function asComplexAnswer(s) {
  if (/^\d*i?(√\d+)?$/.test(s.replace(/^−/, "")) && false) return null;
  return parseC(s);
}
const sqrtSimplestForm = (s) => { // answers like 12i√2 : radicand squarefree and (if i present) fine
  checkRadicals(s, "ans"); };

for (const S of U.skills) {
  for (const tier of [0, 1, 2]) {
    const tag = S.key + " t" + tier; let count = 0;
    for (let n = 0; n < N; n++) {
      let p; try { p = S.gen(tier); } catch (e) { bad(tag + " throws " + e.message); break; }
      const all = [p.c, ...p.w];
      let ok = true;
      try {
        if (S.key === "fcpx") {
          let exp, want;
          if (p._k === "sqrt") { const { k, n: nn } = p._in; exp = [0, k * Math.sqrt(nn)]; let dsp = p.ex.replace("\u221a\u2212", "*i*\u221a"); if (dsp.startsWith("*")) dsp = "1" + dsp; dsp = dsp.replace(/^\u2212\*/, "\u22121*"); want = parseC(dsp); }
          else { const { a, b, c, d } = p._in; const sg = p._k === "add" ? 1 : -1; exp = [a + sg * c, b + sg * d]; want = parseC(p.ex.replace(/\) \+ \(/, ")+(").replace(/\) − \(/, ")-(")); }
          if (!sameC(exp, want)) { bad(tag + " displayed expression differs from params: " + p.ex); ok = false; }
          if (!sameC(asComplexAnswer(p.c), exp)) { bad(tag + " wrong right answer " + p.ex + " -> " + p.c); ok = false; }
          p.w.forEach(w => { if (sameC(asComplexAnswer(w), exp)) { bad(tag + " wrong equals right " + p.ex + " : " + w); ok = false; } });
          all.forEach(x => checkRadicals(x, tag));
          if (/√−/.test(p.c)) bad(tag + " answer still has a root of a negative");
        } else if (S.key === "fcmul") {
          const { p: a, q: b, r: c, s: d } = p._in; const exp = cmul([a, b], [c, d]);
          // recompute from displayed text
          const dsp = p.ex.endsWith("\u00b2") ? p.ex.slice(0, -1) + "*" + p.ex.slice(0, -1) : p.ex; const want = parseC(dsp);
          if (!sameC(exp, want) && !sameC(want, exp)) { bad(tag + " displayed expr differs: " + p.ex + " params " + JSON.stringify(p._in)); ok = false; }
          if (!sameC(parseC(p.c), exp)) { bad(tag + " wrong right answer " + p.ex + " -> " + p.c); ok = false; }
          p.w.forEach(w => { if (sameC(parseC(w), exp)) { bad(tag + " wrong equals right " + p.ex + " : " + w); ok = false; } });
        } else if (S.key === "fdisc") {
          const [a, b, c] = parseEq(p.ex); const D = b * b - 4 * a * c;
          const pa = p._in; if (pa.a !== a || pa.b !== b || pa.c !== c) { bad(tag + " params differ from equation " + p.ex); ok = false; }
          if (p._k === "val") {
            if (parseC(p.c)[0] !== D) { bad(tag + " D wrong " + p.ex + " -> " + p.c + " want " + D); ok = false; }
            p.w.forEach(w => { if (parseC(w)[0] === D) { bad(tag + " wrong D equals right: " + w); ok = false; } });
          } else {
            const want = D > 0 ? "Two real solutions" : D === 0 ? "One real solution" : "Two imaginary solutions";
            if (p.c !== want) { bad(tag + " type wrong " + p.ex + " D=" + D + " -> " + p.c); ok = false; }
            if (p.w.includes(want)) { bad(tag + " wrong equals right"); ok = false; }
          }
          if (tier === 2 && !/= 0$/.test(p.ex)) seen.rearr = (seen.rearr || 0) + 1;
        } else if (S.key === "fqf") {
          const [a, b, c] = parseEq(p.ex);
          const pa = p._in; if (pa.a !== a || pa.b !== b || pa.c !== c) { bad(tag + " params differ from equation " + p.ex); ok = false; }
          const D = [b * b - 4 * a * c, 0];
          const sq = D[0] >= 0 ? [Math.sqrt(D[0]), 0] : [0, Math.sqrt(-D[0])];
          const r1 = [(-b + sq[0]) / (2 * a), sq[1] / (2 * a)], r2 = [(-b - sq[0]) / (2 * a), -sq[1] / (2 * a)];
          const want = [r1, r2].filter((z, i, arr) => arr.findIndex(w => sameC(w, z)) === i);
          if (!sameSet(parseSet(p.c), want)) { bad(tag + " roots wrong " + p.ex + " -> " + p.c); ok = false; }
          // plug each answer back into the equation
          parseSet(p.c).forEach(z => { const v = cadd(cadd(cmul([a, 0], cmul(z, z)), cmul([b, 0], z)), [c, 0]); if (Math.abs(v[0]) > 1e-6 || Math.abs(v[1]) > 1e-6) { bad(tag + " root does not satisfy " + p.ex + " : " + p.c); ok = false; } });
          p.w.forEach(w => { if (sameSet(parseSet(w), want)) { bad(tag + " wrong equals right " + p.ex + " : " + w); ok = false; } });
          all.forEach(x => { checkRadicals(x, tag); });
          checkReduced(p.c, tag);
          if (/\.\d/.test(p.c)) bad(tag + " decimal in answer");
          seen["fqf" + tier] = seen["fqf" + tier] || {};
          const kind = D[0] < 0 ? "imag" : Number.isInteger(sq[0]) ? "rat" : "rad"; seen["fqf" + tier][kind] = (seen["fqf" + tier][kind] || 0) + 1;
        }
      } catch (e) { bad(tag + " check threw " + e.message + " on " + p.ex + " ans " + p.c + " w " + p.w.join(";")); ok = false; }
      if (!ok) break;
      count++;
    }
  }
}
if (!seen["fqf2"] || !seen["fqf2"].rad || !seen["fqf2"].imag) bad("fqf tier 2 did not produce both radical and imaginary answers " + JSON.stringify(seen.fqf2));
if (!seen.rearr) bad("fdisc tier 2 never rearranged");
console.log(fails ? fails + " FAILED" : "all ok");
process.exit(fails ? 1 : 0);
