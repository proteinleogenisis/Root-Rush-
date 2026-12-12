// Math check for fin/a.js: node fin/check-a.mjs .   (argument is ignored; run from the repo root)
import { createRequire } from "module";
import path from "path";
import { fileURLToPath } from "url";
const require = createRequire(import.meta.url);
globalThis.window = globalThis.window || {};
const U = require(path.join(path.dirname(fileURLToPath(import.meta.url)), "a.js"));
const N = 2000;
let fails = 0;
const bad = (m) => { fails++; if (fails <= 40) console.log("FAIL " + m); };
const SK = {}; U.skills.forEach(s => SK[s.key] = s);

// ---- independent expression evaluator for strings like "−2(x − 4)² + 1", "|x + 2|", "x³ + x + 5"
function ev(str) {
  let s = str.replace(/^[a-z]\(x\) = /, "").replace(/−/g, "-").replace(/½/g, "0.5");
  s = s.replace(/\|([^|]*)\|/g, "Math.abs($1)");
  s = s.replace(/(\([^()]*\)|x)([²³⁴⁵])/g, (m, b, e) => "Math.pow(" + b + "," + ({ "²": 2, "³": 3, "⁴": 4, "⁵": 5 })[e] + ")");
  s = s.replace(/(\d)(?=[xM(])/g, "$1*");
  return new Function("x", "return " + s + ";");
}
const XS = [-4, -3, -2.5, -2, -1, -0.5, 0, 0.5, 1, 2, 3, 3.5, 4, 5];
const same = (f, g) => XS.every(x => Math.abs(f(x) - g(x)) < 1e-9);
const num = t => parseFloat(t.replace("−", "-"));

// ---- independent parent function table
const PAR = {
  lin: { eq: "f(x) = x", nm: "Linear", sh: "Straight line through the origin", f: x => x },
  quad: { eq: "f(x) = x²", nm: "Quadratic", sh: "U-shaped parabola with its bottom at (0, 0)", f: x => x * x },
  abs: { eq: "f(x) = |x|", nm: "Absolute value", sh: "V shape with its point at (0, 0)", f: Math.abs },
  sqrt: { eq: "f(x) = √x", nm: "Square root", sh: "Half of a sideways parabola starting at (0, 0)", f: Math.sqrt },
  cub: { eq: "f(x) = x³", nm: "Cubic", sh: "S-shaped curve, flat at (0, 0), through (1, 1) and (−1, −1)", f: x => x * x * x },
  cbrt: { eq: "f(x) = ∛x", nm: "Cube root", sh: "Sideways S, steep at (0, 0), through (1, 1) and (−1, −1)", f: Math.cbrt }
};
const byEq = e => Object.keys(PAR).find(k => PAR[k].eq === e);
const NAMES = Object.values(PAR).map(p => p.nm), SHAPES = Object.values(PAR).map(p => p.sh), EQS = Object.values(PAR).map(p => p.eq);
function trueDR(f) {
  const dom = [-9, -4, -1].every(x => !isNaN(f(x))) ? "all real numbers" : "x ≥ 0";
  const ys = []; for (let x = -9; x <= 9; x += 0.5) { const y = f(x); if (!isNaN(y)) ys.push(y); }
  const rng = ys.every(y => y >= 0) ? "y ≥ 0" : "all real numbers";
  return "Domain: " + dom + "; Range: " + rng;
}

function checkPar(p, tier) {
  const t = "fpar t" + tier + " " + p._v;
  const all = [p.c, ...p.w];
  if (p._v === "e2n") { const k = byEq(p.ex); if (!k || p.c !== PAR[k].nm || !p.w.every(w => NAMES.includes(w) && w !== PAR[k].nm)) bad(t + " " + JSON.stringify(p)); }
  else if (p._v === "n2e") { const k = Object.keys(PAR).find(k => p.ex === PAR[k].nm); if (!k || p.c !== PAR[k].eq || !p.w.every(w => EQS.includes(w) && w !== p.c)) bad(t + " " + p.q); }
  else if (p._v === "n2s") { const k = Object.keys(PAR).find(k => p.ex.startsWith(PAR[k].nm + ":")); if (!k || p.c !== PAR[k].sh || !p.w.every(w => SHAPES.includes(w))) bad(t + " " + p.q); }
  else if (p._v === "s2n") { const k = Object.keys(PAR).find(k => PAR[k].sh === p.ex); if (!k || p.c !== PAR[k].nm || !p.w.every(w => NAMES.includes(w))) bad(t + " " + p.q); }
  else if (p._v === "e2s") { const k = byEq(p.ex); if (!k || p.c !== PAR[k].sh || !p.w.every(w => SHAPES.includes(w))) bad(t + " " + p.q); }
  else if (p._v === "dr") { const k = byEq(p.ex); if (!k || p.c !== trueDR(PAR[k].f) || p.w.some(w => w === trueDR(PAR[k].f))) bad(t + " " + p.ex + " " + p.c); }
  else if (p._v === "thru") {
    const m = p.q.match(/\((−?\d+), (−?\d+)\)/); const x = num(m[1]), y = num(m[2]);
    const passes = e => Math.abs(PAR[byEq(e)].f(x) - y) < 1e-9;
    if (!EQS.includes(p.c) || !passes(p.c)) bad(t + " right does not pass " + p.q);
    if (p.w.some(w => !EQS.includes(w) || passes(w))) bad(t + " a wrong one passes " + p.q);
    if (EQS.filter(passes).length !== 1) bad(t + " point is on more than one parent " + p.q);
  } else bad(t + " unknown variant");
}

function checkVert(p, tier) {
  const t = "fvert t" + tier + " " + p._form + p._ask;
  const g = ev(p.ex);
  const a2 = g(1) + g(-1) - 2 * g(0);
  let bx = 0, by = g(0);
  for (let x = -30; x <= 30; x++) { const y = g(x); if (a2 > 0 ? y < by : y > by) { by = y; bx = x; } }
  const V = s => { const m = s.match(/\((−?\d+), (−?\d+)\)/); return m ? [num(m[1]), num(m[2])] : null; };
  const A = s => { const m = s.match(/^x = (−?\d+)$/); return m ? num(m[1]) : null; };
  const vOK = s => { const v = V(s); return v && v[0] === bx && v[1] === by; };
  if (p._ask === "vtx") { if (!vOK(p.c)) bad(t + " right " + p.c + " vs (" + bx + "," + by + ") " + p.ex); if (p.w.some(w => !V(w) || vOK(w))) bad(t + " wrong choice " + p.w + " " + p.ex); }
  else if (p._ask === "axis") { if (A(p.c) !== bx) bad(t + " right " + p.c + " vs " + bx + " " + p.ex); if (p.w.some(w => !/^[xy] = −?\d+$/.test(w) || A(w) === bx)) bad(t + " wrong choice " + p.w + " " + p.ex); }
  else {
    const split = s => { const m = s.match(/^Vertex (\(.*\)); axis (.*)$/); return m ? [m[1], m[2]] : null; };
    const ok = s => { const q = split(s); return q && vOK(q[0]) && A(q[1]) === bx; };
    if (!ok(p.c)) bad(t + " right " + p.c + " " + p.ex);
    if (p.w.some(w => !split(w) || ok(w))) bad(t + " wrong choice " + p.w + " " + p.ex);
  }
  // the parameters agree with the displayed function
  if (!same(g, x => p._a * (x - p._h) ** 2 + p._k)) bad(t + " params differ from ex " + p.ex);
}

// ---- transformations
function parseDesc(txt) {
  const t = txt.toLowerCase(), s = { a: 1, h: 0, k: 0, sy: 1 };
  if (t === "no change") return s;
  if (/reflect over the y-axis/.test(t)) s.sy = -1;
  if (/reflect over the x-axis/.test(t)) s.a *= -1;
  let m = t.match(/stretch by (\d+)/); if (m) s.a *= +m[1];
  m = t.match(/shrink by 1\/(\d+)/); if (m) s.a /= +m[1];
  m = t.match(/(\d+) (right|left)/); if (m) s.h = (m[2] === "right" ? 1 : -1) * +m[1];
  m = t.match(/(\d+) (up|down)/); if (m) s.k = (m[2] === "up" ? 1 : -1) * +m[1];
  return s;
}
const PF = { lin: x => x, quad: x => x * x, abs: Math.abs };
const fromS = (P, s) => x => s.a * PF[P](s.sy * (x - s.h)) + s.k;
function parseCond(q) {
  const s = { a: 1, h: 0, k: 0, sy: 1 };
  if (/reflected over the x-axis/.test(q)) s.a *= -1;
  let m = q.match(/stretched vertically by (\d+)/); if (m) s.a *= +m[1];
  m = q.match(/(right|left) (\d+)/); if (m) s.h = (m[1] === "right" ? 1 : -1) * +m[2];
  m = q.match(/(up|down) (\d+)/); if (m) s.k = (m[1] === "up" ? 1 : -1) * +m[2];
  return s;
}
function parentOf(q) { return /f\(x\) = x²/.test(q) ? "quad" : /f\(x\) = \|x\|/.test(q) ? "abs" : "lin"; }
const showFn = s => s.replace(/^g\(x\) = /, "");

function checkTrans(p, tier) {
  const t = "ftrans t" + tier + " " + p._v;
  if (p._v === "desc") {
    const P = parentOf(p.q), g = ev(p.ex);
    const rightFn = fromS(P, parseDesc(p.c));
    if (!same(g, rightFn)) bad(t + " right description wrong: " + p.c + " for " + p.ex);
    if (p.w.some(w => same(g, fromS(P, parseDesc(w))))) bad(t + " wrong description is right: " + p.w + " for " + p.ex);
    const nm = p.c.split(/, | and /).length;
  } else if (p._v === "write") {
    const P = parentOf(p.q), s = parseCond(p.q), want = fromS(P, s);
    if (!same(ev(p.c), want)) bad(t + " right " + p.c + " for " + p.q);
    if (p.w.some(w => same(ev(w), want))) bad(t + " a wrong choice equals the right one " + p.w + " for " + p.q);
    const moves = (s.a < 0 ? 1 : 0) + (Math.abs(s.a) > 1 ? 1 : 0) + (s.h ? 1 : 0) + (s.k ? 1 : 0);
    if (tier === 0 && moves !== 1) bad(t + " tier 0 should have one move: " + p.q);
    if (tier === 1 && moves !== 2) bad(t + " tier 1 should have two moves: " + p.q);
    if (tier === 2 && moves < 3) bad(t + " tier 2 should have 3+ moves: " + p.q);
  } else if (p._v === "dr") {
    const g = ev(p.ex), up = g(60) > g(0) && g(-60) > g(0) ? true : g(60) < g(0);
    const opensUp = g(1) + g(-1) - 2 * g(0) > 0 || (g(60) + g(-60) > 2 * g(0));
    let ext = g(0); for (let x = -40; x <= 40; x += 0.5) ext = opensUp ? Math.min(ext, g(x)) : Math.max(ext, g(x));
    const want = "Domain: all real numbers; Range: y " + (opensUp ? "≥" : "≤") + " " + (ext < 0 ? "−" + (-ext) : ext);
    if (p.c !== want) bad(t + " right " + p.c + " vs " + want + " for " + p.ex);
    if (p.w.some(w => w === want)) bad(t + " wrong equals right");
  } else if (p._v === "ofunc") {
    const P = /\|/.test(p.ex) ? "abs" : "quad", f = ev(p.ex), s = parseCond(p.q);
    const want = x => s.a * f(x) + s.k;
    if (!same(ev(p.c), want)) bad(t + " right " + p.c + " for " + p.q);
    if (p.w.some(w => same(ev(w), want))) bad(t + " wrong equals right " + p.w);
  } else if (p._v === "polyk") {
    const f = ev(p.q.match(/f\(x\) = ([^.]*)\./)[1]); const k = num(p.ex.match(/([+−] \d+)$/)[1].replace(" ", ""));
    const want = x => f(x) + k;
    if (!same(ev(p.c), want)) bad(t + " right " + p.c + " for " + p.q);
    if (p.w.some(w => same(ev(w), want))) bad(t + " wrong equals right " + p.w);
  } else if (p._v === "polya") {
    const f = ev(p.q.match(/f\(x\) = ([^.]*)\./)[1]); const m = p.ex.match(/^g\(x\) = (−)?(½|\d+)?f/);
    const a = (m[1] ? -1 : 1) * (m[2] === "½" ? 0.5 : m[2] ? +m[2] : 1);
    if (!same(ev(p.c), x => a * f(x))) bad(t + " right " + p.c + " for " + p.q);
    if (p.w.some(w => same(ev(w), x => a * f(x)))) bad(t + " wrong equals right " + p.w);
  } else bad(t + " unknown variant");
}

for (const [key, fn] of [["fpar", checkPar], ["fvert", checkVert], ["ftrans", checkTrans]]) {
  const seen = {};
  for (const tier of [0, 1, 2]) for (let i = 0; i < N; i++) {
    let p; try { p = SK[key].gen(tier); fn(p, tier); seen[(p._v || p._form + p._ask)] = 1; } catch (e) { bad(key + " t" + tier + " threw " + e.message); break; }
  }
  console.log(key + " variants seen: " + Object.keys(seen).join(" "));
}
// lightning truth is computed inside the makers; spot-check shape and both values appear per maker
for (const s of U.skills) s.lt.forEach((m, j) => { let T = 0, F = 0; for (let i = 0; i < 300; i++) { const r = m(); r.t ? T++ : F++; } if (!T || !F) bad(s.key + " lt " + j + " is always " + (T ? "true" : "false")); });
console.log(fails ? fails + " FAILED" : "all ok");
process.exit(fails ? 1 : 0);
