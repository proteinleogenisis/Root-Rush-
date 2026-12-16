// node fin/check-s1.mjs   -> "all ok" when every generator in fin/s1.js passes.
// Every right answer is recomputed from the printed `ex`/`q` text with a small parser (never from carried parameters).
import { createRequire } from "module";
const G = createRequire(import.meta.url)("./s1.js");
const NQ = +(process.env.NQ || 3000);
const M = "−";

// ---------- expression parser ----------
function tokenize(src){
  const t = []; const s = String(src);
  for(let i = 0; i < s.length; i++){
    const c = s[i];
    if(/\s/.test(c)) continue;
    if(/[0-9.]/.test(c)){ let j = i; while(j < s.length && /[0-9.]/.test(s[j])) j++; t.push({ t: "n", v: parseFloat(s.slice(i, j)) }); i = j - 1; continue; }
    if(c === "½"){ t.push({ t: "n", v: 0.5 }); continue; }
    if(c === "x"){ t.push({ t: "x" }); continue; }
    if(c === "f" || c === "g" || c === "h"){ let j = i + 1; while(s[j] === " ") j++; if(s[j] === "("){ t.push({ t: "fn", name: c }); continue; } throw new Error("letter " + c); }
    if("²³⁴⁵".includes(c)){ t.push({ t: "sup", v: "²³⁴⁵".indexOf(c) + 2 }); continue; }
    if(c === "-" || c === M){ t.push({ t: "−" }); continue; }
    if("+·*÷/±()|√".includes(c)){ t.push({ t: c === "*" ? "·" : c === "/" ? "÷" : c }); continue; }
    throw new Error("char " + c);
  }
  return t;
}
function ev(src, env){
  env = env || {}; const T = tokenize(src); let i = 0, abs = 0; const S = env.s === undefined ? 1 : env.s;
  const peek = () => T[i], next = () => T[i++];
  function expr(){ let v = term(); while(peek() && ["+", "−", "±"].includes(peek().t)){ const o = next().t; const r = term(); v = o === "+" ? v + r : o === "−" ? v - r : v + S * r; } return v; }
  function term(){ let v = unary(); while(peek() && (peek().t === "·" || peek().t === "÷")){ const o = next().t; const r = unary(); v = o === "·" ? v * r : v / r; } return v; }
  function unary(){ const p = peek(); if(p && p.t === "−"){ next(); return -unary(); } if(p && p.t === "+"){ next(); return unary(); } if(p && p.t === "±"){ next(); return S * unary(); } return juxt(); }
  function starts(){ const p = peek(); return p && (p.t === "n" || p.t === "x" || p.t === "fn" || p.t === "(" || p.t === "√" || (p.t === "|" && abs === 0)); }
  function juxt(){ let v = power(); while(starts()) v *= power(); return v; }
  function power(){ let v = atom(); while(peek() && peek().t === "sup") v = Math.pow(v, next().v); return v; }
  function atom(){
    const p = next(); if(!p) throw new Error("eof");
    if(p.t === "n") return p.v;
    if(p.t === "x"){ if(env.x === undefined) throw new Error("no x"); return env.x; }
    if(p.t === "("){ const v = expr(); if(!next() || T[i - 1].t !== ")") throw new Error("paren"); return v; }
    if(p.t === "|"){ abs++; const v = expr(); const c = next(); abs--; if(!c || c.t !== "|") throw new Error("bar"); return Math.abs(v); }
    if(p.t === "√") return Math.sqrt(atom());
    if(p.t === "fn"){ if(!next()) throw new Error("fn"); const a = expr(); const c = next(); if(!c || c.t !== ")") throw new Error("fnclose"); if(!env[p.name]) throw new Error("no fn " + p.name); return env[p.name](a); }
    throw new Error("unexpected " + p.t);
  }
  const v = expr(); if(i !== T.length) throw new Error("trailing"); return v;
}
const XS = [-3, -2, -1, 0, 1, 2, 3, 0.5, 2.5, 4];
const near = (a, b) => Math.abs(a - b) <= 1e-7 * (1 + Math.abs(a));
const F = (str, env) => x => ev(str, Object.assign({}, env || {}, { x: x }));
const eqF = (f, g) => { let ok = 0; for(const x of XS){ const a = f(x), b = g(x); if(!Number.isFinite(a) || !Number.isFinite(b)) continue; if(!near(a, b)) return false; ok++; } return ok >= 6; };
const keyF = f => XS.map(x => Math.round(f(x) * 1e6) / 1e6).join(",");
const num = s => ev(s, {});
function chain(str, env){ const parts = str.split("="); return parts.map(p => p.trim()); }
function fitQ(d){ const c0 = d(0), d1 = d(1), dm = d(-1); const a2 = (d1 + dm) / 2 - c0, a1 = (d1 - dm) / 2; if(!near(d(2), 4 * a2 + 2 * a1 + c0) || !near(d(-2.5), 6.25 * a2 - 2.5 * a1 + c0)) throw new Error("not quadratic"); return [a2, a1, c0]; }
function rootsOf(d){
  const [a2, a1, c0] = fitQ(d); let r = [];
  if(Math.abs(a2) < 1e-9){ if(Math.abs(a1) > 1e-9) r = [-c0 / a1]; }
  else { const D = a1 * a1 - 4 * a2 * c0; if(D > 1e-9) r = [(-a1 + Math.sqrt(D)) / (2 * a2), (-a1 - Math.sqrt(D)) / (2 * a2)]; else if(Math.abs(D) <= 1e-9) r = [-a1 / (2 * a2)]; }
  return r;
}
const rset = a => [...new Set(a.map(v => (Math.round(v * 1e6) / 1e6 + 0).toFixed(6)))].sort((p, q) => p - q).join("|");
function eqRoots(eq, env){ // "L = R" (one =), with +- both tried
  const [L, R] = eq.split("=").map(s => s.trim()); const out = [];
  for(const s of [1, -1]) rootsOf(x => ev(L, Object.assign({ x: x, s: s }, env || {})) - ev(R, Object.assign({ x: x, s: s }, env || {}))).forEach(v => out.push(v));
  return out.filter((v, i) => out.findIndex(w => Math.abs(w - v) < 1e-9) === i);
}
function terms(side){ let d = 0, n = 0, prev = ""; const s = side.replace(/\s/g, ""); if(!s) return 0; n = 1;
  for(let i = 0; i < s.length; i++){ const c = s[i];
    if(c === "(") d++; else if(c === ")") d--;
    else if(d === 0 && (c === "+" || c === "−") && i > 0 && !"+−·÷^±(".includes(prev)) n++;
    prev = c; }
  return n; }
const words = s => String(s).trim().split(/\s+/).length;
const strs = (o, out = []) => { if(typeof o === "string") out.push(o); else if(Array.isArray(o)) o.forEach(v => strs(v, out)); else if(o && typeof o === "object") Object.values(o).forEach(v => strs(v, out)); return out; };

// ---------- bookkeeping ----------
let fails = 0; const msgs = []; const cnt = {};
const bump = k => { cnt[k] = (cnt[k] || 0) + 1; };
function fail(sk, p, msg){ fails++; if(msgs.length < 12) msgs.push(sk + " #" + (p && p._n) + ": " + msg + " | ex=" + (p && p.ex) + " | c=" + (p && p.c)); }
function guard(sk, p, label, fn){ try { fn(); } catch(e){ fail(sk, p, label + ": " + e.message); } }

// ---------- viz checks ----------
function parseKey(v){ const o = {}; (v.key || []).forEach(k => { o[k[0]] = k[1]; }); return o; }
function checkViz(v, c){ // c: {sk, p, fit, X, Y, f (question function), zeros, g (truth g)}
  bump(c.sk + ":" + v.t);
  const E = c.env || {};
  const fx = s => F(s, E);
  switch(v.t){
    case "x": {
      const top = num(v.top), bot = num(v.bot), l = num(v.l), r = num(v.r);
      if(l * r !== top) throw new Error("x: l·r != top"); if(l + r !== bot) throw new Error("x: l+r != bot");
      (v.tries || []).forEach(t => { const a = num(t[0]), b = num(t[1]); if((a === l && b === r) || (a === r && b === l)) throw new Error("x: a try equals the answer"); if(a * b !== top) throw new Error("x: try product != top"); if(a + b === bot) throw new Error("x: try sums to bot"); });
      if((v.tries || []).length > 2) throw new Error("x: more than 2 tries"); break; }
    case "arrows": {
      if(v.out.length !== v.a.length * v.b.length) throw new Error("arrows: out length");
      v.a.forEach((a, i) => v.b.forEach((b, j) => { if(!eqF(x => ev(a, { x }) * ev(b, { x }), fx(v.out[i * v.b.length + j]))) throw new Error("arrows: " + a + " × " + b + " != " + v.out[i * v.b.length + j]); })); break; }
    case "gcf": {
      if(v.g === "1") throw new Error("gcf of 1");
      v.terms.forEach((t, i) => { if(!eqF(x => ev(v.g, { x }) * ev(v.parts[i], { x }), fx(t))) throw new Error("gcf: " + v.g + " × " + v.parts[i] + " != " + t); });
      if(!eqF(x => v.terms.reduce((s, t) => s + ev(t, { x }), 0), x => ev(v.g, { x }) * v.parts.reduce((s, t) => s + ev(t, { x }), 0))) throw new Error("gcf sum");
      if(v.parts.every(p => ev(p, { x: 0 }) === 0)) throw new Error("gcf: x still common");
      break; }
    case "groups": {
      v.g.forEach(g => { if(!eqF(x => ev(g.f, { x }) * ev(v.inside, { x }), fx(g.from))) throw new Error("groups: " + g.f + v.inside + " != " + g.from); });
      if(!eqF(x => v.g.reduce((s, g) => s + ev(g.from, { x }), 0), fx(v.out))) throw new Error("groups: out != sum of pairs");
      if(!eqF(x => v.g.reduce((s, g) => s + ev(g.f, { x }), 0) * ev(v.inside, { x }), fx(v.out))) throw new Error("groups: leftovers"); break; }
    case "like": v.rows.forEach(r => { if(r.terms.length < 2) throw new Error("like: one term"); if(!eqF(x => r.terms.reduce((s, t) => s + ev(t, { x }), 0), fx(r.sum))) throw new Error("like: " + r.terms + " != " + r.sum); }); break;
    case "check": v.rows.forEach(r => { const sd = r.l.split(" = "); if(r.ok !== 1 || !near(ev(sd[0], { x: 0 }), num(sd[1])) || !near(num(sd[1]), num(r.r))) throw new Error("check row: " + r.l + " vs " + r.r); }); break;
    case "calc": v.rows.forEach(r => { if(/^[a-z]$/.test(r[0])){ if(!(c.line + ",").includes(r[0] + " = " + r[1] + ",")) throw new Error("label not in line: " + r); return; } if(!eqF(fx(r[0]), fx(r[1]))) throw new Error("calc: " + r[0] + " != " + r[1]); }); break;
    case "both": {
      const op = v.op;
      if(op === "√"){
        for(const s of [1, -1]){
          if(!eqF(x => Math.pow(ev(v.l2, { x, s }), 2), x => ev(v.l, { x, s }))) throw new Error("both √: l2² != l");
          if(!near(Math.pow(ev(v.r2, { x: 0, s }), 2), ev(v.r, { x: 0, s }))) throw new Error("both √: r2² != r");
        }
        if(!/±/.test(v.r2)) throw new Error("both √: no ±");
      } else {
        const m = /^([+−÷×])\s*(.+)$/.exec(op); if(!m) throw new Error("both: op " + op);
        const val = num(m[2]); const ap = (a) => m[1] === "+" ? a + val : m[1] === "−" ? a - val : m[1] === "÷" ? a / val : a * val;
        for(const s of [1, -1]){
          if(!eqF(x => ap(ev(v.l, { x, s })), x => ev(v.l2, { x, s }))) throw new Error("both: l " + op + " != " + v.l2);
          if(!near(ap(ev(v.r, { x: 0, s })), ev(v.r2, { x: 0, s }))) throw new Error("both: r " + op + " != " + v.r2);
        }
      } break; }
    case "split": {
      if(v.m){ // three factors: the branches' answers are exactly the whole numbers where the product is 0
        const at = (e, x) => ev(e.split(" = ")[0], { x }), got = [v.l, v.m, v.r].map(b => { const z = num(b[1].slice(4)); if(!near(at(b[0], z), 0)) throw new Error("split branch " + b); return z; });
        const real = []; for(let x = -30; x <= 30; x++) if(near(at(v.from, x), 0)) real.push(x);
        if(real.join() !== got.slice().sort((p, q) => p - q).join()) throw new Error("split: " + got + " vs " + real); break; }
      const fromRoots = new Set(eqRoots(v.from).map(r => r.toFixed(6))); const got = new Set();
      [v.l, v.r].concat(v.m ? [v.m] : []).forEach(side => {
        const eqr = eqRoots(side[0]); if(eqr.length !== 1) throw new Error("split: branch not linear " + side[0]);
        const m = /^x = (.+)$/.exec(side[1]); if(!m) throw new Error("split sol"); const val = num(m[1]);
        if(!near(eqr[0], val)) throw new Error("split: " + side[0] + " has root " + eqr[0] + " not " + side[1]);
        if(!fromRoots.has(val.toFixed(6))) throw new Error("split: " + side[1] + " not a solution of " + v.from); got.add(val.toFixed(6));
      });
      if(got.size !== fromRoots.size) throw new Error("split: misses a solution"); break; }
    case "plug": c.plug(v, c); break;
    case "graph": {
      if(v.zeros){
        if(v.lead !== 1) throw new Error("zeros lead");
        v.zeros.forEach(z => { if(![1, 2].includes(z[1])) throw new Error("zero mult"); const t = c.zeros.find(q => q[0] === z[0]); if(!t || t[1] !== z[1]) throw new Error("graph zero " + z + " not in the truth"); });
        if(c.zerosFull && v.zeros.length !== c.zeros.length) throw new Error("graph zeros: final graph is missing a zero");
      } else {
        const PFn = { sq: x => x * x, abs: Math.abs, lin: x => x }[v.f]; if(!PFn) throw new Error("graph f");
        const y = x => v.a * PFn(x - v.h) + v.k;
        if(v.pts.length !== (c.vOnly ? 1 : 3)) throw new Error("graph pts count");
        v.pts.forEach(p => { if(!near(y(p[0]), p[1])) throw new Error("graph pt " + p + " off the curve"); });
        if(!(v.pts[0][0] === v.h && v.pts[0][1] === v.k && (c.vOnly || v.pts[1][0] === v.h - 1 && v.pts[2][0] === v.h + 1))) throw new Error("graph: pts are not vertex + one each side");
        if(Array.isArray(v.from)){ const g = c.p.walk.slice(0, c.step).map(s => s[2]).filter(q => q && q.t === "graph" && !q.zeros).pop(), w = g ? [g.a, g.h, g.k] : [1, 0, 0];
          if(v.from.join() !== w.join()) throw new Error("graph starts at " + v.from + ", the step before shows " + w);
          if(v.from.join() === [v.a, v.h, v.k].join()) throw new Error("graph does not move");
          if((v.a !== v.from[0]) + (v.h !== v.from[1]) + (v.a === v.from[0] && v.k !== v.from[2]) !== 1) throw new Error("graph makes more than one move"); }
        if(c.graph) c.graph(v, y, c);
      } break; }
    default: throw new Error("unknown viz " + v.t);
  }
}

// ---------- common checks ----------
function common(sk, p, ns, seen){
  if(!ns.includes(p._n)) return fail(sk, p, "bad _n"); seen.add(p._n);
  ["q", "ex", "c", "why"].forEach(k => { if(typeof p[k] !== "string") fail(sk, p, k + " not a string"); });
  if(!p.q || !p.c || !p.why) fail(sk, p, "empty field");
  if(!Array.isArray(p.w) || p.w.length !== 3) return fail(sk, p, "w is not 3");
  const all = [p.c, ...p.w]; if(new Set(all).size !== 4) fail(sk, p, "answers not distinct");
  if(!Array.isArray(p.walk) || p.walk.length < 3 || p.walk.length > 7) fail(sk, p, "walk length " + (p.walk && p.walk.length));
  const js = JSON.stringify(p); if(/NaN|undefined|null|Infinity(?!\b)/.test(js.replace(/∞/g, ""))) fail(sk, p, "NaN/undefined in output");
  strs(p).forEach(s => { if(s.replace(/[xy]-axis/g, "").includes("-")) fail(sk, p, "hyphen-minus in: " + s); if(s.includes("*")) fail(sk, p, "asterisk: " + s); });
  p.walk.forEach((st, i) => {
    if(!Array.isArray(st) || typeof st[0] !== "string" || typeof st[1] !== "string") return fail(sk, p, "walk step " + i + " shape");
    if(words(st[1]) > 10) fail(sk, p, "caption over 10 words: " + st[1]);
    if(!st[1].trim() || !st[0].trim()) fail(sk, p, "empty step");
    if(/trinomial/i.test(st[1])){ const sides = st[0].split(/=|:/)[0]; if(st[0].split(/ or | and /).some(seg => seg.split("=").some(sd => terms(sd) >= 4))) fail(sk, p, "4+ term line with 'trinomial' caption: " + st[0]); void sides; }
  });
  if(!p.walk[p.walk.length - 1][0].includes(p.c)) fail(sk, p, "last walk line does not contain the answer");
  if(/[/÷]/.test(p.ex) ) fail(sk, p, "division/fraction in ex");
  [p.ex, (/f\(x\) = ([^.]+)\./.exec(p.q) || [])[1] || ""].forEach(t => { t.split("=").forEach(sd => { try { ev(sd, { x: 1, f: x => x, g: x => x, h: x => x }); if(terms(sd) >= 4) fail(sk, p, "4-term polynomial in the question: " + sd); } catch(e){} }); });
  if(p.walk.length && p.walk[0][0].length === 0) fail(sk, p, "first step empty");
}
function lineCheckGeneric(sk, p, fn){ p.walk.forEach((st, i) => guard(sk, p, "line " + i + " [" + st[0] + "]", () => fn(st[0], i))); }
function runViz(sk, p, c){ p.walk.forEach((st, i) => { if(st[2]) guard(sk, p, "viz of step " + i, () => checkViz(st[2], Object.assign({ sk, p, step: i, line: st[0], last: i === p.walk.length - 1 }, c))); }); }

// ---------- fvert ----------
function chkFvert(p){
  const m = /^([fgh])\(x\) = (.+)$/.exec(p.ex); if(!m) return fail("fvert", p, "ex shape");
  const E = {}; const f = F(m[2], E); E[m[1]] = f;
  const a = (f(1) + f(-1)) / 2 - f(0), b = (f(1) - f(-1)) / 2, X = -b / (2 * a), Y = f(X);
  const wholeX = Number.isInteger(X) && Number.isInteger(Y); if(!wholeX) fail("fvert", p, "vertex not whole");
  if(p.q !== "Find the vertex and the axis of symmetry.") fail("fvert", p, "q wording");
  const parse = s => { const q = /^Vertex \((−?\d+), (−?\d+)\); axis ([xy]) = (−?\d+)$/.exec(s); if(!q) return null; return q.slice(1).map((v, i) => i === 2 ? v : num(v)).join("|"); };
  const truth = [X, Y, "x", X].join("|");
  if(parse(p.c) !== truth) fail("fvert", p, "right answer wrong: truth " + truth);
  const ws = p.w.map(parse); ws.forEach((k, i) => { if(k === null) fail("fvert", p, "wrong answer format " + p.w[i]); else if(k === truth) fail("fvert", p, "a wrong answer is right: " + p.w[i]); });
  if(new Set(ws).size !== 3) fail("fvert", p, "wrong answers repeat in meaning");
  const std = !/\(x [−+] \d+\)²/.test(p.ex); if(std !== (p._n === 7)) fail("fvert", p, "_n 7 must be standard form, 8 vertex form");
  if(p._n === 8 && !(/\(x [−+] \d+\)²/.test(p.ex))) fail("fvert", p, "vertex form shape");
  lineCheckGeneric("fvert", p, (line) => {
    let t = line; const mm = /^x = (.+)$/.exec(t); if(mm){ try { const v = ev(mm[1], {}); if(!near(v, X)) throw new Error("x line " + v + " != " + X); bump("fvert:xline"); } catch(e){ if(/x line/.test(e.message)) throw e; } return; }
    if(/^Vertex/.test(t) || /^[ahkb] = /.test(t)) return;
    const ch = t.split("="); if(ch.length < 2) return;
    const vals = ch.map(s => { try { return F(s, E); } catch(e){ return null; } });
    let ok = 0; vals.forEach(v => { if(v) ok++; }); if(ok < ch.length) return;
    if(!ch.every(s => { try { ev(s, Object.assign({ x: 1 }, E)); return true; } catch(e){ return false; } })) return;
    if(!eqF(vals[0], vals[vals.length - 1])) throw new Error("line sides differ"); bump("fvert:line");
  });
  const plug = (v, c) => {
    const key = parseKey(v), ks = Object.keys(key).join(","), join = v.parts.map(q => q.to || q.s).join("");
    if(ks === "a,b" && /c$/.test(join)){ if(num(key.a) !== a || num(key.b) !== b) throw new Error("plug a,b wrong"); }
    else if(ks === "a,b"){ if(!near(ev(join.replace(/^x = /, ""), {}), X)) throw new Error("plug x formula = " + join); if(num(key.a) !== a || num(key.b) !== b) throw new Error("plug a,b"); }
    else if(ks === "x"){ if(!near(ev(join, {}), Y) && !near(ev(join, {}), f(num(key.x)))) throw new Error("plug y"); if(num(key.x) !== X) throw new Error("plug x key"); if(!near(f(num(key.x)), Y)) throw new Error("plug f"); if(!near(ev(join, {}), Y)) throw new Error("plug value " + join); }
    else if(ks === "h,k" && /x/.test(join)){ if(num(key.h) !== X || num(key.k) !== Y) throw new Error("plug h,k"); if(!eqF(F(join, {}), f)) throw new Error("plug function != question: " + join); }
    else if(ks === "h,k"){ if(num(key.h) !== X || num(key.k) !== Y) throw new Error("plug vertex"); }
    else throw new Error("plug keys " + ks);
    void c;
  };
  runViz("fvert", p, { env: E, plug, zeros: [], graph: (v, y) => { if(!eqF(y, f)) throw new Error("graph is not the question's function"); if(v.h !== X || v.k !== Y) throw new Error("graph vertex"); if(p.walk[p.walk.length - 1][2] !== v || !v.axis) throw new Error("axis flag"); } });
}

// ---------- ftrans ----------
const DOMT = [-Infinity, false, Infinity, false];
function parseIv(s){ const m = /^(−?\d+|−∞) (<|≤) [xy] (<|≤) (\d+|−\d+|∞)$/.exec(s.trim()); if(!m) return null; const lo = m[1] === "−∞" ? -Infinity : num(m[1]), hi = m[4] === "∞" ? Infinity : num(m[4]); return [lo, m[2] === "≤", hi, m[3] === "≤"]; }
function pDesc(s){ let a = 1, h = 0, k = 0; const t = s.toLowerCase(); if(/reflected over the x-axis/.test(t)) a = -1; let m = /stretched by (\d+)/.exec(t); if(m) a *= +m[1]; m = /(right|left) (\d+)/.exec(t); if(m) h = m[1] === "right" ? +m[2] : -m[2]; m = /(up|down) (\d+)/.exec(t); if(m) k = m[1] === "up" ? +m[2] : -m[2]; return [a, h, k].join("|"); }
function applyMoves(q, f0){
  const part = q.replace(/^.*Write g\(x\) if f is /, "").replace(/\.$/, "").split(", then ");
  let g = f0;
  part.forEach(ph => { let m;
    if(/reflected over the x-axis/.test(ph)){ const o = g; g = x => -o(x); }
    else if((m = /stretched vertically by (\d+)/.exec(ph))){ const o = g, k = +m[1]; g = x => k * o(x); }
    else if((m = /moved right (\d+)/.exec(ph))){ const o = g, d = +m[1]; g = x => o(x - d); }
    else if((m = /moved left (\d+)/.exec(ph))){ const o = g, d = +m[1]; g = x => o(x + d); }
    else if((m = /moved up (\d+)/.exec(ph))){ const o = g, d = +m[1]; g = x => o(x) + d; }
    else if((m = /moved down (\d+)/.exec(ph))){ const o = g, d = +m[1]; g = x => o(x) - d; }
    else throw new Error("cannot parse move " + ph); });
  return g;
}
function chkFtrans(p){
  const sk = "ftrans";
  if(p._n === 1 || p._n === 2 || p._n === 5 || p._n === 6){
    const m = /^([a-z])\(x\) = (.+)$/.exec(p.ex); if(!m) return fail(sk, p, "ex shape");
    const E = {}; const f = F(m[2], E); E[m[1]] = f; const abs = /\|/.test(m[2]);
    const grid = []; for(let x = -12; x <= 12; x++) grid.push([x, f(x)]);
    const mn = grid.reduce((u, v) => v[1] < u[1] ? v : u), mx = grid.reduce((u, v) => v[1] > u[1] ? v : u);
    const up = (f(12) + f(-12)) / 2 > (mn[1] + mx[1]) / 2, V = up ? mn : mx, h = V[0], k = V[1], a = f(h + 1) - f(h);
    if(near(f(h + 2) - f(h), abs ? 2 * a : 4 * a) === false) fail(sk, p, "shape not parent-like");
    if(!Number.isInteger(a) || !Number.isInteger(h) || !Number.isInteger(k)) fail(sk, p, "non-integer params");
    const shapeOk = p._n === 1 ? Math.abs(a) >= 2 && k === 0 && h !== 0 : p._n === 2 ? a === 1 && k === 0 && h !== 0 : p._n === 5 ? a === 1 && k !== 0 && h !== 0 : a < 0 && k === 0 && h !== 0;
    if(!shapeOk) fail(sk, p, "_n does not match the shape (a,h,k)=" + [a, h, k]);
    let truthKeyF, kf;
    if(/^Describe the transformation/.test(p.q)){ const tr = [a, h, k].join("|"); kf = pDesc; if(pDesc(p.c) !== tr) fail(sk, p, "describe answer wrong, truth " + tr); const ws = p.w.map(pDesc); ws.forEach((x, i) => { if(x === tr) fail(sk, p, "wrong describe is right: " + p.w[i]); }); if(new Set(ws).size !== 3) fail(sk, p, "wrong describes repeat"); }
    else if(/^State the domain and range/.test(p.q)){
      const prs = s => { const z = s.split(", "); if(z.length !== 2) return null; const d = parseIv(z[0]), r = parseIv(z[1]); return d && r ? JSON.stringify([d, r]) : null; };
      const truth = JSON.stringify([DOMT, up ? [k, true, Infinity, false] : [-Infinity, false, k, true]]);
      if(prs(p.c) !== truth) fail(sk, p, "domain/range wrong; truth " + truth);
      const ws = p.w.map(prs); ws.forEach((x, i) => { if(x === null) fail(sk, p, "dr format " + p.w[i]); else if(x === truth) fail(sk, p, "wrong dr is right: " + p.w[i]); }); if(new Set(ws).size !== 3) fail(sk, p, "wrong dr repeat");
      if(p.w.some(w => w.split(", ")[0] !== M + "∞ < x < ∞") || true) bump("ftrans:drWrongDomain");
    } else fail(sk, p, "q wording");
    if(p.words !== 1) fail(sk, p, "words flag");
    void truthKeyF; void kf;
    lineCheckGeneric(sk, p, line => { if(/^[a-z]\(x\) = /.test(line)){ if(!eqF(F(line.split("=")[1], E), f)) throw new Error("g line != ex"); bump("ftrans:gline"); } });
    const P0 = abs ? "abs" : "sq";
    runViz(sk, p, { vOnly: /^State the domain/.test(p.q), env: E, zeros: [], graph: (v, y, c) => { if(v.f !== P0) throw new Error("graph parent"); if(![1, a].includes(v.a) || ![0, h].includes(v.h) || ![0, k].includes(v.k)) throw new Error("graph stage");  if(c.last && !eqF(y, f)) throw new Error("final graph != ex"); } , plug: () => { throw new Error("plug"); } });
    return;
  }
  if(p._n === 3 || p._n === 4){
    const m = /^f\(x\) = (.+)$/.exec(p.ex); if(!m || !/^Write g\(x\) if f is /.test(p.q)) return fail(sk, p, "q shape");
    const E = {}; const f = F(m[1], E); E.f = f; const g = applyMoves(p.q, f);
    const cm = /^g\(x\) = (.+)$/.exec(p.c); if(!cm || !eqF(F(cm[1], E), g)) fail(sk, p, "right answer wrong");
    const ws = p.w.map(w => { const wm = /^g\(x\) = (.+)$/.exec(w); if(!wm) return null; return keyF(F(wm[1], E)); });
    ws.forEach((k, i) => { if(k === null) fail(sk, p, "wrong format"); else if(k === keyF(g)) fail(sk, p, "wrong answer is right: " + p.w[i]); }); if(new Set(ws).size !== 3) fail(sk, p, "wrong answers repeat");
    if(p._n === 4 && !(/\|/.test(m[1]) || /²/.test(m[1]))) fail(sk, p, "#4 f shape");
    E.g = g;
    lineCheckGeneric(sk, p, line => { if(/^[fg0-9−]*f?\(?x?\)?/.test(line) && line.includes("=")){ const ch = line.split("="); if(ch.length === 2 && /f\(/.test(ch[0]) || /^g\(x\)/.test(ch[0])){ if(!eqF(F(ch[0], E), F(ch[1], E))) throw new Error("line sides differ"); bump("ftrans:wline"); } else if(ch.length === 2){ if(!eqF(F(ch[0], E), F(ch[1], E))) throw new Error("line sides differ"); bump("ftrans:wline"); } } });
    const last = p.walk[p.walk.length - 1]; if(!eqF(F(last[0].split("=")[1], E), g)) fail(sk, p, "last line != truth");
    runViz(sk, p, { env: E, zeros: [], graph: (v, y, c) => {  const st = p.walk[c.step][0]; const rhs = st.split("=").pop(); try { if(!eqF(y, F(rhs, E))) throw new Error("graph != its line " + st); } catch(e){ if(/graph !=/.test(e.message)) throw e; } if(c.last && !eqF(y, g)) throw new Error("final graph != truth"); }, plug: () => { throw new Error("plug"); } });
    return;
  }
  if(p._n === 47 || p._n === 48){
    const m = /^Let f\(x\) = (.+?)\. Write g\(x\) as a polynomial\.$/.exec(p.q); if(!m) return fail(sk, p, "q shape");
    const E = {}; const f = F(m[1], E); E.f = f; const gm = /^g\(x\) = (.+)$/.exec(p.ex); if(!gm) return fail(sk, p, "ex shape");
    const g = F(gm[1], E); E.g = g;
    if((p._n === 47) !== /f\(x\) [+−] \d+$/.test(p.ex)) fail(sk, p, "_n vs ex shape");
    if(terms(m[1]) > 3) fail(sk, p, "f has too many terms");
    const cm = /^g\(x\) = (.+)$/.exec(p.c); if(!cm || !eqF(F(cm[1], {}), g)) fail(sk, p, "right answer wrong");
    const ws = p.w.map(w => { const wm = /^g\(x\) = (.+)$/.exec(w); return wm ? keyF(F(wm[1], {})) : null; });
    ws.forEach((k, i) => { if(k === null) fail(sk, p, "wrong format"); else if(k === keyF(g)) fail(sk, p, "wrong answer is right: " + p.w[i]); }); if(new Set(ws).size !== 3) fail(sk, p, "wrong answers repeat");
    p.w.forEach(w => { if(terms(w.replace("g(x) = ", "")) > 3 && p._n === 48) fail(sk, p, "wrong answer has too many terms"); });
    lineCheckGeneric(sk, p, line => { const ch = line.split("="); if(ch.length === 2 && ch[0].trim() === "g(x)"){ if(!eqF(F(ch[1], E), g)) throw new Error("g line != truth"); bump("ftrans:pline"); } });
    runViz(sk, p, { env: E, zeros: [], plug: (v) => { const key = parseKey(v); const rhs = v.parts.map(q => q.to || q.s).join("").replace(/^g\(x\) = /, ""); if(!eqF(F(rhs, {}), g)) throw new Error("plug != g: " + rhs); if(!eqF(F(key["f(x)"], {}), f)) throw new Error("plug key != f"); } });
    return;
  }
  fail(sk, p, "unknown _n");
}

// ---------- ffac ----------
function polyCoefs(f, deg){ // exact integer coefficients of a polynomial of degree <= deg from values at 0..deg
  const xs = []; for(let i = 0; i <= deg; i++) xs.push(i); const A = xs.map(x => xs.map((_, j) => Math.pow(x, j))), b = xs.map(x => f(x));
  const n = xs.length; for(let i = 0; i < n; i++){ let piv = i; for(let r = i + 1; r < n; r++) if(Math.abs(A[r][i]) > Math.abs(A[piv][i])) piv = r; [A[i], A[piv]] = [A[piv], A[i]]; [b[i], b[piv]] = [b[piv], b[i]];
    for(let r = 0; r < n; r++){ if(r === i) continue; const t = A[r][i] / A[i][i]; for(let c = i; c < n; c++) A[r][c] -= t * A[i][c]; b[r] -= t * b[i]; } }
  const co = b.map((v, i) => v / A[i][i]); for(let x = 5; x < 8; x++){ if(!near(co.reduce((s, c, j) => s + c * Math.pow(x, j), 0), f(x))) throw new Error("degree too high"); }
  return co.map(v => Math.round(v * 1e6) / 1e6);
}
function irreducible(coefs){ // coefs low->high of a bracket polynomial
  const c = coefs.slice(); while(c.length > 1 && c[c.length - 1] === 0) c.pop();
  const g = c.reduce((s, v) => { v = Math.abs(v); while(v){ [s, v] = [v, s % v]; } return s; }, 0);
  if(g !== 1) return "has a common number " + g;
  if(c[0] === 0) return "has a common x";
  if(c.length === 2) return "";
  if(c.length === 3){ const D = c[1] * c[1] - 4 * c[2] * c[0]; if(D < 0) return ""; const r = Math.sqrt(D); return Number.isInteger(r) ? "quadratic factors further" : ""; }
  return "degree " + (c.length - 1);
}
function chkFfac(p){
  const sk = "ffac"; if(p.q !== "Factor completely.") fail(sk, p, "q");
  const f = F(p.ex, {}); let co; try { co = polyCoefs(f, 4); } catch(e){ return fail(sk, p, "ex not a polynomial"); }
  const deg = co.reduce((d, c, i) => c ? i : d, 0), lo = co.findIndex(c => c);
  const key = s => { const h = F(s, {}); return keyF(h); };
  if(key(p.c) !== keyF(f)) fail(sk, p, "right answer does not multiply back to ex");
  const ws = p.w.map(key); ws.forEach((k, i) => { if(k === keyF(f)) fail(sk, p, "wrong answer equals the question: " + p.w[i]); }); if(new Set(ws).size !== 3) fail(sk, p, "wrong answers repeat in meaning");
  // shape of the right answer by sheet number, recomputed from the printed answer
  const m = /^(\d*x?)((?:\([^()]*\)²?)+)$/.exec(p.c); if(!m) fail(sk, p, "answer shape " + p.c);
  else {
    const br = m[2].match(/\([^()]*\)²?/g); let allOk = true;
    br.forEach(b => { const inn = b.replace(/²$/, "").slice(1, -1); let cs; try { cs = polyCoefs(F(inn, {}), 2); } catch(e){ allOk = false; return fail(sk, p, "bracket " + b); } const r = irreducible(cs); if(r) fail(sk, p, "answer is not completely factored: " + b + " " + r); if(/²$/.test(b)) fail(sk, p, "square in the answer"); });
    const pre = m[1];
    if(p._n === 9 || p._n === 11 || p._n === 10){ if(pre !== "" || br.length !== 2) fail(sk, p, "answer shape for #" + p._n); }
    if(p._n === 9 && !(co[2] === 1 && co[1] !== 0 && deg === 2)) fail(sk, p, "#9 not a monic trinomial");
    if(p._n === 9){ const rts = rootsOf(f); if(rts.length !== 2) fail(sk, p, "#9 repeated/none roots"); if(rts.some(r => !Number.isInteger(Math.round(r * 1e6) / 1e6))) fail(sk, p, "#9 non-integer roots"); }
    if(p._n === 10){ if(![2, 3, 5].includes(co[2]) || co[0] === 0 || co[1] === 0) fail(sk, p, "#10 shape " + co); if(Math.abs(co[2] * co[0]) > 45) fail(sk, p, "#10 numbers big"); }
    if(p._n === 11){ if(!(co[1] === 0 && co[0] < 0 && deg === 2 && Number.isInteger(Math.sqrt(co[2])) && Number.isInteger(Math.sqrt(-co[0])))) fail(sk, p, "#11 not a difference of squares"); }
    if(p._n === 12){ if(!(pre !== "" && (br.length === 1 || br.length === 2))) fail(sk, p, "#12 needs a GCF out front: " + p.c); if(deg < 2 || co.some((c, i) => c && i !== 0 && i !== 1 && i !== 2 && i !== 3)) fail(sk, p, "#12 degree"); const noX = lo === 0; void noX; const gcfn = co.filter(c => c).reduce((s, v) => { v = Math.abs(v); while(v){ [s, v] = [v, s % v]; } return s; }, 0); if(gcfn < 1) fail(sk, p, "gcf"); if(br.length === 1 && lo > 0 && ![1, 3].includes(deg)) fail(sk, p, "#12 degree odd"); }
    if(p._n === 12 && p.ex.split(/ [−+] /).length !== 2) fail(sk, p, "#12 should be a two-term polynomial");
  }
  // lines
  lineCheckGeneric(sk, p, line => {
    let t = line.replace(/^a · c = /, ""); t = t.split(": ")[0];
    const segs = t.split(" and ");
    if(segs.length > 1 || /^-?\d/.test(t) && !/x/.test(t)){ segs.forEach(sg => { const ch = sg.split("="); if(ch.length < 2) return; const vs = ch.map(s => { try { return F(s, {}); } catch(e){ return null; } }); if(vs.some(v => !v)) return; if(!vs.every(v => eqF(v, vs[0]))) throw new Error("segment sides differ: " + sg); bump("ffac:seg"); }); return; }
    if(/^GCF/.test(t)) return;
    const ch = t.split("="); let vs; try { vs = ch.map(s => F(s, {})); vs.forEach(v => v(1)); } catch(e){ return; }
    if(!vs.every(v => eqF(v, f))) throw new Error("line is not equivalent to the question"); bump("ffac:line");
  });
  const rootsGood = (v, c) => {};
  runViz(sk, p, { env: {}, zeros: [], plug: () => { throw new Error("plug in ffac"); } });
  void rootsGood;
  // sheet-specific: the walk of #10 follows the teacher's 5 moves, each its own step
  if(p._n === 10){
    const types = p.walk.map(s => s[2] && s[2].t); const want = [undefined, "calc", "x", "like", "groups", "arrows"];
    if(JSON.stringify(types) !== JSON.stringify(want)) fail(sk, p, "#10 walk viz order " + JSON.stringify(types));
    if(!/split the middle term/i.test(p.walk[3][1])) fail(sk, p, "#10 4-term caption must say split middle term");
    if(terms(p.walk[3][0]) !== 4) fail(sk, p, "#10 split line must have 4 terms");
  }
}

// ---------- fqsol ----------
function solSet(str){ const out = []; str.split(" or ").forEach(pc => { const m = /^x = (.+)$/.exec(pc.trim()); if(!m) throw new Error("answer piece " + pc); for(const s of [1, -1]){ const v = ev(m[1], { s }); if(!/±/.test(m[1]) && s === -1) continue; out.push(v); } }); return rset(out); }
function chkFqsol(p){
  const sk = "fqsol";
  const m = /^(.+) = (.+)$/.exec(p.ex); if(!m) return fail(sk, p, "ex shape");
  const truth = (() => { const r = rootsOf(x => ev(m[1], { x }) - ev(m[2], { x })); return rset(r); })();
  const roots = rootsOf(x => ev(m[1], { x }) - ev(m[2], { x })); if(roots.length !== 2) fail(sk, p, "needs two different real solutions, got " + roots.length);
  const want = (p._n === 13 || p._n === 14) ? "Solve by factoring." : "Solve using square roots.";
  if(p.q !== want) fail(sk, p, "q should be " + want);
  guard(sk, p, "answer", () => { if(solSet(p.c) !== truth) throw new Error("right answer set " + solSet(p.c) + " vs " + truth); });
  const ws = p.w.map(w => { try { return solSet(w); } catch(e){ return "bad"; } });
  ws.forEach((k, i) => { if(k === truth) fail(sk, p, "wrong answer is right: " + p.w[i]); if(k === "bad") fail(sk, p, "wrong format " + p.w[i]); }); if(new Set(ws).size !== 3) fail(sk, p, "wrong answers repeat in meaning");
  const format = p._n === 15 ? /^x = ±(\d+|√\d+)$/ : p._n === 16 ? /^x = −?\d+ ± √\d+$/ : /^x = −?\d+(\/\d+)? or x = −?\d+(\/\d+)?$/;
  if(!format.test(p.c)) fail(sk, p, "answer format for #" + p._n);
  if(p._n === 13 && !(roots.every(r => Number.isInteger(Math.round(r * 1e6) / 1e6)))) fail(sk, p, "#13 needs whole roots");
  if(p._n === 14 && !roots.some(r => !Number.isInteger(Math.round(r * 1e6) / 1e6))) fail(sk, p, "#14 needs a fraction root");
  lineCheckGeneric(sk, p, line => {
    if(/, so /.test(line)) return;
    let t = line.replace(/^a · c = /, "");
    const segs = t.split(" and ");
    if(segs.length > 1 || (!/x/.test(t) && t.includes("="))){ segs.forEach(sg => { const ch = sg.split("="); const vs = ch.map(s => ev(s, {})); if(!vs.every(v => near(v, vs[0]))) throw new Error("numbers differ in " + sg); bump("fqsol:num"); }); return; }
    if(!t.includes("=") || !/x/.test(t)) return;
    const got = []; t.split(" or ").forEach(pc => { eqRoots(pc).forEach(r => got.push(r)); });
    const gs = rset(got);
    if(/^\(?x/.test(t) && false) return;
    if(gs !== truth && !/ or /.test(t)) {
      // a single-branch line such as "x + 8 = 0" is only half of the answer: allowed only inside an "or" line
      throw new Error("equation line has solutions " + gs + " not " + truth);
    }
    if(/ or /.test(t) && gs !== truth) throw new Error("or-line solutions " + gs + " vs " + truth);
    bump("fqsol:eq");
  });
  runViz(sk, p, { env: {}, zeros: [], plug: () => { throw new Error("plug in fqsol"); } });
  if(p._n === 14){ const types = p.walk.map(s => s[2] && s[2].t); if(types.slice(1, 5).join() !== "calc,x,like,groups") fail(sk, p, "#14 follows #10: " + types.join()); }
}

// ---------- fzero ----------
function parseZ(s){
  const rest = s.replace(/ \(none repeated\)$/, ""); const none = rest !== s;
  const items = rest.split(", ").map(t => { const m = /^(−?\d+)( \(repeated\))?$/.exec(t); return m ? [num(m[1]), !!m[2]] : null; });
  if(items.some(i => !i)) return null;
  return JSON.stringify([items.map(i => i[0]).sort((a, b) => a - b), items.filter(i => i[1]).map(i => i[0]), none]);
}
function chkFzero(p){
  const sk = "fzero";
  if(p._n === 46){
    const m = /^([fgh])\(x\) = (.+)$/.exec(p.ex); if(!m) return fail(sk, p, "ex shape");
    const E = {}; const f = F(m[2], E); E[m[1]] = f; let co; try { co = polyCoefs(f, 4); } catch(e){ return fail(sk, p, "not a polynomial"); }
    const lo = co.findIndex(c => c), deg = co.reduce((d, c, i) => c ? i : d, 0);
    if(!(deg === 3 || deg === 4) || lo < 1 || deg - lo !== 2) fail(sk, p, "#46 must be x^m(x²+bx+c): " + co);
    if(terms(m[2]) !== 3) fail(sk, p, "#46 must have 3 terms");
    if(co[deg] !== 1) fail(sk, p, "#46 trinomial must be monic");
    const g = x => f(x) / Math.pow(x, lo); const qr = rootsOf(x => (x === 0 ? co[lo] : g(x)));
    const q2 = [co[lo + 2], co[lo + 1], co[lo]]; const D = q2[1] * q2[1] - 4 * q2[0] * q2[2]; if(D <= 0 || !Number.isInteger(Math.sqrt(D))) fail(sk, p, "#46 inner trinomial must have two whole zeros");
    const r2 = [(-q2[1] + Math.sqrt(D)) / 2, (-q2[1] - Math.sqrt(D)) / 2]; if(r2.some(r => r === 0)) fail(sk, p, "#46 zero in trinomial"); void qr;
    const zs = [0, ...r2].sort((a, b) => a - b), rep = lo >= 2 ? [0] : [];
    const truth = JSON.stringify([zs, rep, lo < 2]);
    if(parseZ(p.c) !== truth) fail(sk, p, "right answer wrong; truth " + truth);
    const ws = p.w.map(parseZ); ws.forEach((k, i) => { if(k === null) fail(sk, p, "wrong format " + p.w[i]); else if(k === truth) fail(sk, p, "wrong answer is right: " + p.w[i]); }); if(new Set(ws).size !== 3) fail(sk, p, "wrong answers repeat");
    if(!/Find the zeros/.test(p.q) || !/repeated/.test(p.q)) fail(sk, p, "q wording");
    lineCheckGeneric(sk, p, line => {
      const t = line; if(/^[fgh]\(x\) = /.test(t)){ if(!eqF(F(t.split("=")[1], E), f)) throw new Error("line != ex"); bump("fzero:line"); return; }
      if(/ or /.test(t)){ const got = []; t.split(" or ").forEach(pc => eqRoots(pc).forEach(r => got.push(r))); if(rset(got) !== rset(zs)) throw new Error("or-line zeros " + rset(got)); bump("fzero:or"); return; }
      if(/ and /.test(t)){ t.split(" and ").forEach(sg => { const ch = sg.split("=").map(s => ev(s, {})); if(!ch.every(v => near(v, ch[0]))) throw new Error("numbers differ"); }); bump("fzero:num"); }
    });
    const mult = zs.map(z => [z, z === 0 ? lo : 1]);
    runViz(sk, p, { env: E, zeros: mult, zerosFull: false, plug: () => { throw new Error("plug in fzero"); }, graph: (v, y, c) => {} });
    const lastViz = p.walk[p.walk.length - 1][2]; if(!lastViz || !lastViz.zeros || lastViz.zeros.length !== 3) fail(sk, p, "#46 last step needs the sketch");
    return;
  }
  if(p._n === 45){
    if(!/Crosses|Touches/.test(p.ex)) fail(sk, p, "ex does not trigger the graph wrapper");
    if(!Array.isArray(p._zs)) return fail(sk, p, "_zs missing");
    const crossPart = /Crosses the x-axis at ([^.]+)\./.exec(p.ex), touchPart = /Touches the x-axis at x = (−?\d+) and turns/.exec(p.ex);
    const pickN = s => (s.match(/x = (−?\d+)/g) || []).map(t => num(t.slice(4)));
    const cross = crossPart ? pickN(crossPart[1]) : [], touch = touchPart ? num(touchPart[1]) : null;
    const zsTruth = cross.map(r => [r, 1]).concat(touch === null ? [] : [[touch, 2]]).sort((a, b) => a[0] - b[0]);
    if(JSON.stringify(p._zs) !== JSON.stringify(zsTruth)) fail(sk, p, "_zs does not match the description: " + JSON.stringify(p._zs));
    if(new Set(zsTruth.map(z => z[0])).size !== zsTruth.length) fail(sk, p, "zeros not distinct");
    if(p.walk[0][0] !== p.ex) fail(sk, p, "first walk step must be the ex line (the wrapper replaces it)");
    const truth = touch === null ? "N" : "Y" + touch;
    const pr = s => { if(s === "No repeated real solution") return "N"; const m = /^Yes, x = (−?\d+) is repeated$/.exec(s); return m ? "Y" + num(m[1]) : "bad"; };
    if(pr(p.c) !== truth) fail(sk, p, "right answer wrong, truth " + truth);
    const ws = p.w.map(pr); ws.forEach((k, i) => { if(k === truth) fail(sk, p, "wrong answer is right"); if(k === "bad") fail(sk, p, "format " + p.w[i]); }); if(new Set(ws).size !== 3) fail(sk, p, "wrong repeat");
    if(!/graph/.test(p.q) || !/repeated/.test(p.q)) fail(sk, p, "q wording");
    if(!p.walk.some(s => /bounce|Bounce/i.test(s[1]) || /cross/i.test(s[1]))) fail(sk, p, "walk must say bounce/cross");
    runViz(sk, p, { env: {}, zeros: zsTruth, zerosFull: false, plug: () => { throw new Error("plug in fzero"); } });
    const lastViz = p.walk[p.walk.length - 1][2]; if(!lastViz || lastViz.zeros.length !== zsTruth.length) fail(sk, p, "last graph must show every zero");
    return;
  }
  fail(sk, p, "unknown _n");
}

// ---------- run ----------
const SK = [
  ["fvert", [7, 8], chkFvert], ["ftrans", [1, 2, 3, 4, 5, 6, 47, 48], chkFtrans], ["ffac", [9, 10, 11, 12], chkFfac],
  ["fqsol", [13, 14, 15, 16], chkFqsol], ["fzero", [45, 46], chkFzero]
];
for(const [name, ns, chk] of SK){
  const seen = new Set(); const before = fails;
  for(let i = 0; i < NQ; i++){
    let p; try { p = G[name](); } catch(e){ fail(name, null, "generator threw: " + e.message); break; }
    const f0 = fails; common(name, p, ns, seen); if(fails === f0) { try { chk(p); } catch(e){ fail(name, p, "checker crashed: " + e.stack.split("\n").slice(0, 2).join(" ")); } }
    if(fails - before > 40) break;
  }
  ns.forEach(n => { if(!seen.has(n)) fail(name, { _n: n }, "sheet number " + n + " never appeared"); });
  console.log(name + ": " + (fails === before ? "ok" : "FAILED " + (fails - before)) + " (" + NQ + " questions, numbers seen " + [...seen].sort((a, b) => a - b).join(",") + ")");
}
const need = ["fvert:plug", "fvert:graph", "fvert:calc", "ftrans:graph", "ftrans:arrows", "ftrans:like", "ftrans:calc", "ftrans:plug", "ffac:x", "ffac:arrows", "ffac:groups", "ffac:like", "ffac:gcf", "ffac:calc", "fqsol:x", "fqsol:split", "fqsol:both", "fqsol:groups", "fqsol:calc", "fzero:gcf", "fzero:split", "fzero:graph", "fzero:x", "fzero:arrows"];
need.forEach(k => { if(!cnt[k]) { fails++; console.log("NEVER CHECKED: " + k); } });
console.log("checked: " + Object.keys(cnt).sort().map(k => k + "=" + cnt[k]).join(" "));
if(fails){ msgs.forEach(m => console.log(m)); console.log(fails + " FAILED"); process.exit(1); }
console.log("all ok");
