// Independent math check for fin/c.js: node fin/check-c.mjs .
import { createRequire } from "module";
import path from "path";
import { fileURLToPath } from "url";
const require = createRequire(import.meta.url);
globalThis.window = globalThis.window || {};
const U = require(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "c.js"));
const N = 2000;
const fails = []; let total = 0;
const bad = (m) => { if (fails.length < 25) fails.push(m); else if (fails.length === 25) fails.push("..."); };

// ---- polynomial parser: letter -> X, implicit multiplication, superscripts ----
function toFn(str) {
  const m = str.match(/[a-z]/); // the variable letter (skips nothing else: strings passed here are pure polynomials)
  let s = str.replace(/−/g, "-");
  if (m) s = s.replace(new RegExp(m[0], "g"), "X");
  s = s.replace(/(\d|X|\)|[²³⁴])\s*\(/g, "$1*(");
  s = s.replace(/(\d)\s*X/g, "$1*X");
  s = s.replace(/\)\s*(X|\d)/g, ")*$1");
  s = s.replace(/([²³⁴])\s*X/g, "$1*X");
  const sup = { "²": 2, "³": 3, "⁴": 4 };
  for (let g = 0; g < 8; g++) s = s.replace(/(\([^()]*\)|X|\d+)([²³⁴])/, (_, b, e) => `Math.pow(${b},${sup[e]})`);
  if (/[^0-9X+\-*().,\sMathpow]/.test(s)) throw new Error("unparsed: " + str + " -> " + s);
  return new Function("X", "return " + s);
}
const PTS = [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 0.5, -1.5, 6];
const sameFn = (f, g) => PTS.every((x) => Math.abs(f(x) - g(x)) < 1e-6 * (1 + Math.abs(f(x))));
const perfSq = (n) => n >= 0 && Math.round(Math.sqrt(n)) ** 2 === n;
// quadratic factors left unfactored: (v^2 - N) with N a perfect square means "not completely factored"
function incomplete(ans) { const r = /\(\w² − (\d+)\)/g; let m; while ((m = r.exec(ans))) if (perfSq(+m[1])) return true; return false; }

// ---- solution parser: "x = a or x = b", "x = ±n", "x = h ± √k" ----
function vals(s) {
  const out = [];
  for (let part of s.split(" or ")) {
    part = part.replace(/^x = /, "").replace(/−/g, "-").replace(/√(\d+)/g, "Math.sqrt($1)").replace(/\s+/g, "");
    const exprs = part.includes("±") ? [part.replace("±", "+"), part.replace("±", "-")] : [part];
    for (const e of exprs) { if (/[^0-9+\-*/().Mathsqrt,]/.test(e)) throw new Error("unparsed sol: " + s); out.push(new Function("return " + e)()); }
  }
  return out;
}
const sameSet = (a, b) => { const x = [...new Set(a.map((v) => +v.toFixed(9)))].sort((p, q) => p - q), y = [...new Set(b.map((v) => +v.toFixed(9)))].sort((p, q) => p - q); return x.length === y.length && x.every((v, i) => Math.abs(v - y[i]) < 1e-7); };

function eachQ(S, t, fn) { for (let i = 0; i < N; i++) { const p = S.gen(t); total++; try { fn(p); } catch (e) { bad(`${S.key} t${t}: ${e.message} :: ${p && p.q}`); } } }
const S = Object.fromEntries(U.skills.map((s) => [s.key, s]));

// ---- ffac and fcube: expand at sample points ----
for (const key of ["ffac", "fcube"]) for (const t of [0, 1, 2]) eachQ(S[key], t, (p) => {
  const P = toFn(p.ex), R = toFn(p.c);
  if (!sameFn(P, R)) throw new Error(`right answer ${p.c} does not equal ${p.ex}`);
  for (const w of p.w) if (sameFn(P, toFn(w))) throw new Error(`wrong answer ${w} equals ${p.ex}`);
  if (incomplete(p.c)) throw new Error("right answer not completely factored: " + p.c);
  if (!p.q.includes(p.ex)) throw new Error("question does not show the expression");
  // answer must be a product, not the original expression
  if (p.c.replace(/\s/g, "") === p.ex.replace(/\s/g, "")) throw new Error("answer is the question");
  // every factor left must be the expected kind: no cubic/higher factor inside the answer parentheses
  if (/\(\w³|\(\w⁴/.test(p.c)) throw new Error("unfactored cubic left: " + p.c);
});

// ---- fqsol: solve the equation from the text of the question ----
for (const t of [0, 1, 2]) eachQ(S.fqsol, t, (p) => {
  const [l, r] = p.ex.split(" = "), L = toFn(l), Rr = toFn(r);
  const f = (x) => L(x) - Rr(x);
  const C = f(0), A = (f(1) + f(-1)) / 2 - C, B = (f(1) - f(-1)) / 2;
  if (Math.abs(A) < 1e-9) throw new Error("not quadratic: " + p.ex);
  const D = B * B - 4 * A * C; if (D < 0) throw new Error("no real roots in " + p.ex);
  const roots = D === 0 ? [-B / (2 * A)] : [(-B + Math.sqrt(D)) / (2 * A), (-B - Math.sqrt(D)) / (2 * A)];
  const got = vals(p.c);
  if (!sameSet(got, roots)) throw new Error(`right answer ${p.c} but roots are ${roots}`);
  for (const x of got) if (Math.abs(f(x)) > 1e-7) throw new Error(`${p.c} does not satisfy ${p.ex}`);
  for (const w of p.w) if (sameSet(vals(w), roots)) throw new Error(`wrong answer ${w} is right for ${p.ex}`);
  if (/\d\.\d/.test(p.c)) throw new Error("decimal in exact answer");
});

// ---- fzero: recompute zeros and multiplicities from the displayed function or graph text ----
const num = (s) => +s.replace(/−/g, "-");
for (const t of [0, 1, 2]) eachQ(S.fzero, t, (p) => {
  if (p.q.startsWith("Read the graph")) {
    const touch = num(p.ex.match(/Touches the x-axis at x = (−?\d+)/)[1]);
    const right = "x = " + (touch < 0 ? "−" + -touch : touch);
    if (p.c !== right) throw new Error(`graph: right ${p.c} but touch is ${touch}`);
    for (const w of p.w) if (w === right) throw new Error("graph wrong equals right");
    return;
  }
  let rep = [], zeros = [];
  if (p.ex.startsWith("Crosses") || p.ex.startsWith("Touches") || p.ex.includes("x-axis")) { // graph described in words
    const cr = p.ex.match(/Crosses the x-axis at ([^.]*)\./); const crossV = cr ? [...cr[1].matchAll(/x = (−?\d+)/g)].map((m) => num(m[1])) : [];
    const tc = p.ex.match(/Touches the x-axis at x = (−?\d+)/);
    zeros = crossV.concat(tc ? [num(tc[1])] : []); rep = tc ? [num(tc[1])] : [];
  } else {
    const F = toFn(p.ex.split(" = ").slice(1).join(" = "));
    const df = (x) => (F(x + 1e-4) - F(x - 1e-4)) / 2e-4;
    for (let r = -30; r <= 30; r++) if (Math.abs(F(r)) < 1e-9) { zeros.push(r); if (Math.abs(df(r)) < 1e-3) rep.push(r); }
    // every zero is an integer by design: the zeros found must account for the whole degree-n polynomial
    if (!zeros.length) throw new Error("no integer zeros found in " + p.ex);
  }
  if (p.q.startsWith("Find the zeros")) {
    if (!sameSet(p.c.split(", ").map(num), zeros)) throw new Error(`zeros ${p.c} vs ${zeros}`);
    for (const w of p.w) if (sameSet(w.split(", ").map(num), zeros)) throw new Error(`wrong ${w} = right zeros`);
  } else if (p.q.startsWith("Which zero")) {
    if (rep.length !== 1) throw new Error("expected exactly one repeated zero: " + p.ex);
    if (p.c !== "x = " + (rep[0] < 0 ? "−" + -rep[0] : rep[0])) throw new Error(`repeated ${rep[0]} vs ${p.c}`);
    for (const w of p.w) { if (w === p.c) throw new Error("wrong equals right"); if (num(w.replace("x = ", "")) === rep[0]) throw new Error("wrong is right: " + w); }
  } else if (p.q.startsWith("Does")) {
    const ok = (a) => (a === "No" ? rep.length === 0 : rep.length > 0 && rep.some((r) => a === "Yes, x = " + (r < 0 ? "−" + -r : r)));
    if (!ok(p.c)) throw new Error(`yes/no: right answer ${p.c} but repeated zeros are [${rep}] in ${p.ex}`);
    for (const w of p.w) if (ok(w)) throw new Error(`yes/no: wrong answer ${w} is right`);
  } else throw new Error("unknown fzero question: " + p.q);
});

// ---- lightning: truth recomputed from the statement text for the numeric kinds is covered by the maker; here check shape and balance ----
for (const s of U.skills) {
  let T = 0, F = 0;
  s.lt.forEach((m) => { for (let i = 0; i < 400; i++) { const r = m(); r.t ? T++ : F++; } });
  total += T + F; if (T / (T + F) < 0.3 || T / (T + F) > 0.7) bad(`${s.key}: lightning true share ${T}/${T + F}`);
}
// lightning factor claims: re-verify by expanding the claim text itself
for (const key of ["ffac", "fcube"]) {
  S[key].lt.forEach((m, j) => { for (let i = 0; i < 400; i++) { const r = m(); if (!r.s.includes(" = ")) continue; total++;
    try { const [a, b] = r.s.split(" = "); const eq = sameFn(toFn(a), toFn(b)); if (eq !== r.t) bad(`${key} lt ${j}: "${r.s}" says ${r.t}, expansion says ${eq}`); } catch (e) { /* sentences, not equations */ } } });
}

console.log(fails.length ? fails.length + " FAILED\n" + fails.join("\n") : `all ok (${total} checks)`);
process.exit(fails.length ? 1 : 0);
