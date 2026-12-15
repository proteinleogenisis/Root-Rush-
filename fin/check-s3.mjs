// Independent math check for fin/s3.js (Chapter 5 sheet problems #49-70). Usage: node fin/check-s3.mjs
// Every right answer is recomputed from the question TEXT with its own expression parser (real roots, ±, unicode
// exponents, <sup> fractions); wrong answers are proven wrong; every walk line and every viz is checked numerically.
import { createRequire } from "module";
import path from "path";
import { fileURLToPath } from "url";
const require = createRequire(import.meta.url);
globalThis.window = {};
const here = path.dirname(fileURLToPath(import.meta.url));
const G = require(process.env.S3 || path.join(here, "s3.js"));
const N = +(process.env.N || 3000);
const fails = []; let total = 0;
const bad = (m) => { if (fails.length < 30) fails.push(m); else if (fails.length === 30) fails.push("..."); };
const ASSERT = (c, m) => { if (!c) throw new Error(m); };

// ---------------- expression parser ----------------
const SUPMAP = { "⁰": 0, "¹": 1, "²": 2, "³": 3, "⁴": 4, "⁵": 5, "⁶": 6, "⁷": 7, "⁸": 8, "⁹": 9 };
const FR = { "½": 1 / 2, "⅓": 1 / 3, "¼": 1 / 4, "⅕": 1 / 5, "¾": 3 / 4, "⅔": 2 / 3 };
function rroot(n, a) { if (a < 0) return n % 2 ? -Math.pow(-a, 1 / n) : NaN; return Math.pow(a, 1 / n); }
function pow(b, e) {
  if (Number.isInteger(e)) return Math.pow(b, e);
  if (b >= 0) return Math.pow(b, e);
  for (let q = 2; q <= 16; q++) { const p = e * q; if (Math.abs(p - Math.round(p)) < 1e-9) return q % 2 ? Math.pow(rroot(q, b), Math.round(p)) : NaN; }
  return NaN;
}
function tokenize(s) {
  const t = []; let i = 0, pend = null;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (/[0-9.]/.test(ch)) { let j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++; t.push({ k: "num", v: parseFloat(s.slice(i, j)) }); i = j; continue; }
    if (/[a-z]/.test(ch)) { t.push({ k: "var", v: ch }); i++; continue; }
    if (ch === "<") { if (s.startsWith("<sup>", i)) { const j = s.indexOf("</sup>", i); if (j < 0) throw new Error("bad sup"); t.push({ k: "sup", s: s.slice(i + 5, j) }); i = j + 6; continue; } throw new Error("tag " + s.slice(i, i + 8)); }
    if (ch === "⁻" || ch in SUPMAP) {
      let j = i, neg = false, v = 0, any = false;
      if (s[j] === "⁻") { neg = true; j++; }
      while (j < s.length && s[j] in SUPMAP) { v = v * 10 + SUPMAP[s[j]]; j++; any = true; }
      if (!any) throw new Error("bad superscript"); if (neg) v = -v;
      let k = j; while (s[k] === " ") k++;
      const pk = t.length ? t[t.length - 1] : null;
      const afterAtom = pk && (pk.k === "num" || pk.k === "var" || pk.k === "sup" || pk.k === "supn" || (pk.k === "op" && pk.v === ")"));
      if (s[k] === "√" && !afterAtom) pend = v; else t.push({ k: "supn", v });
      i = j; continue;
    }
    if (ch === "√" || ch === "∛" || ch === "∜") { const n = ch === "√" ? (pend || 2) : ch === "∛" ? 3 : 4; pend = null; t.push({ k: "rad", n }); i++; continue; }
    if (ch in FR) { t.push({ k: "num", v: FR[ch] }); i++; continue; }
    if ("+-*/()".includes(ch)) { t.push({ k: "op", v: ch }); i++; continue; }
    throw new Error("unparsed char '" + ch + "' in: " + s);
  }
  return t;
}
function parse(str) {
  const toks = tokenize(str.replace(/−/g, "-").replace(/·|×/g, "*").replace(/÷/g, "/"));
  let p = 0; const rads = [];
  const peek = () => toks[p];
  const isOp = (t, v) => t && t.k === "op" && t.v === v;
  const atomStart = (t) => t && (t.k === "num" || t.k === "var" || t.k === "rad" || isOp(t, "("));
  function expr() {
    let l = term();
    while (peek() && (isOp(peek(), "+") || isOp(peek(), "-"))) { const o = toks[p++].v; const r = term(); const a = l; l = o === "+" ? (e) => a(e) + r(e) : (e) => a(e) - r(e); }
    return l;
  }
  function term() {
    let l = unary();
    for (;;) {
      const t = peek(); if (!t) break;
      if (isOp(t, "*") || isOp(t, "/")) { p++; const r = unary(); const a = l; l = t.v === "*" ? (e) => a(e) * r(e) : (e) => a(e) / r(e); }
      else if (atomStart(t)) { const r = power(); const a = l; l = (e) => a(e) * r(e); }
      else break;
    }
    return l;
  }
  function unary() {
    if (isOp(peek(), "-")) { p++; const v = unary(); return (e) => -v(e); }
    if (isOp(peek(), "+")) { p++; return unary(); }
    return power();
  }
  function power() {
    let b = primary();
    while (peek() && (peek().k === "sup" || peek().k === "supn")) {
      const t = toks[p++]; const ef = t.k === "supn" ? () => t.v : parse(t.s); const bb = b; b = (e) => pow(bb(e), ef(e));
    }
    return b;
  }
  function primary() {
    const t = toks[p++]; if (!t) throw new Error("unexpected end: " + str);
    if (isOp(t, "(")) { const v = expr(); if (!isOp(toks[p++], ")")) throw new Error("missing ): " + str); return v; }
    if (t.k === "num") return () => t.v;
    if (t.k === "var") return (e) => { if (!(t.v in e)) throw new Error("unbound " + t.v + " in " + str); return e[t.v]; };
    if (t.k === "rad") {
      const o = toks[p++]; let f;
      if (isOp(o, "(")) { f = expr(); if (!isOp(toks[p++], ")")) throw new Error("missing ) after radical"); }
      else if (o && o.k === "num") f = () => o.v;
      else if (o && o.k === "var") f = (e) => { if (!(o.v in e)) throw new Error("unbound " + o.v); return e[o.v]; };
      else throw new Error("bad radical operand: " + str);
      rads.push({ n: t.n, f });
      return (e) => rroot(t.n, f(e));
    }
    throw new Error("unexpected token " + JSON.stringify(t) + " in " + str);
  }
  const fn = expr(); if (p < toks.length) throw new Error("trailing tokens in: " + str);
  fn.rads = rads; return fn;
}
function variants(s) { const i = s.indexOf("±"); if (i < 0) return [s]; return variants(s.slice(0, i) + "+" + s.slice(i + 1)).concat(variants(s.slice(0, i) + "−" + s.slice(i + 1))); }
const cache = new Map();
function mk(s) { let f = cache.get(s); if (!f) { f = parse(s); cache.set(s, f); if (cache.size > 20000) cache.clear(); } return f; }
function vals(s, env) { return variants(s).map((v) => mk(v)(env || {})); }
const strip = (s) => s.replace(/<\/?sup>/g, "");
function lettersOf(s) { const o = new Set(); for (const ch of strip(s)) if (/[a-z]/.test(ch)) o.add(ch); return [...o]; }
function envK(ls, k) { const e = {}; ls.forEach((l) => { const ci = l.charCodeAt(0) - 96; e[l] = 1.2 + ((ci * 37 + k * 101) % 97) / 31 + ci / 1000; }); return e; }
const near = (a, b, tol = 1e-8) => (Number.isNaN(a) && Number.isNaN(b)) || Math.abs(a - b) <= tol * (1 + Math.abs(a) + Math.abs(b));
function sameSet(a, b, tol) {
  const x = a.slice().sort((p, q) => p - q), y = b.slice().sort((p, q) => p - q);
  const dd = (arr) => { const o = []; arr.forEach((v) => { if (!o.length || Math.abs(v - o[o.length - 1]) > 1e-6) o.push(v); }); return o; };
  const X = dd(x), Y = dd(y); return X.length === Y.length && X.every((v, i) => Math.abs(v - Y[i]) <= tol);
}
function subsetOf(a, b, tol) { return a.every((v) => b.some((w) => Math.abs(v - w) <= tol)); }

// ---------------- root finding ----------------
function rootsOf(L, R) {
  const out = [];
  for (const lv of variants(L)) for (const rv of variants(R)) {
    const lf = mk(lv), rf = mk(rv); const F = (x) => lf({ x }) - rf({ x });
    let px = null, pv = NaN;
    for (let x = -300; x <= 300; x += 0.25) {
      const v = F(x);
      if (Number.isFinite(v)) {
        if (Math.abs(v) < 1e-9) out.push(x);
        else if (px !== null && Number.isFinite(pv) && Math.sign(pv) !== Math.sign(v) && Math.abs(pv) > 1e-9) {
          let a = px, b = x, fa = pv;
          for (let it = 0; it < 70; it++) { const m = (a + b) / 2, fm = F(m); if (!Number.isFinite(fm)) break; if (Math.sign(fm) === Math.sign(fa)) { a = m; fa = fm; } else b = m; }
          out.push((a + b) / 2);
        }
      }
      px = x; pv = v;
    }
  }
  const u = []; out.sort((a, b) => a - b).forEach((v) => { if (!u.length || Math.abs(v - u[u.length - 1]) > 1e-5) u.push(v); });
  return u;
}
function isIdentity(A, B, ls) {
  for (let k = 0; k < 4; k++) {
    const e = envK(ls, k);
    const sa = vals(A, e), sb = vals(B, e);
    if (sa.some(Number.isNaN) || sb.some(Number.isNaN)) return false;
    if (!sameSet(sa, sb, 1e-7 * (1 + Math.abs(sa[0])))) return false;
  }
  return true;
}

// ---------------- answer parsing ----------------
function parseSol(s) {
  if (/^No (real )?solution$/.test(s)) return { none: true, set: [] };
  const set = [];
  for (const piece of s.split(" or ")) {
    const m = piece.match(/^x\s*[=≈]\s*(.+)$/); ASSERT(m, "bad solution piece: " + s);
    for (const v of vals(m[1])) { ASSERT(Number.isFinite(v), "answer is not a finite number: " + s); set.push(v); }
  }
  return { none: false, set, approx: /≈/.test(s) };
}
function solSig(s) { const r = parseSol(s); return r.none ? "none" : r.set.map((v) => +v.toFixed(6)).sort((a, b) => a - b).join(","); }

// ---------------- viz checks ----------------
const VIZ = new Set(["x", "arrows", "gcf", "groups", "like", "split", "plug", "calc", "both", "roots", "swap", "fexp", "flip", "check", "graph", "disc"]);
const SAMPLE_X = [-30, -15, -9, -6.3, -4.5, -3.5, -2, -0.5, 0.7, 1.5, 2.6, 4, 6.5, 9, 14, 31];
function parseOpApply(op, n, env) {
  // returns function v -> new value for a side, or null for the special ops handled elsewhere
  let m;
  if ((m = op.match(/^\+ (.+)$/))) { const t = mk(m[1])(env); return (v) => v + t; }
  if ((m = op.match(/^[−-] (.+)$/))) { const t = mk(m[1])(env); return (v) => v - t; }
  if ((m = op.match(/^× (.+)$/))) { const t = mk(m[1])(env); return (v) => v * t; }
  if ((m = op.match(/^÷ (.+)$/))) { const t = mk(m[1])(env); return (v) => v / t; }
  if (op === "square") return (v) => v * v;
  if (op === "cube") return (v) => v * v * v;
  if ((m = op.match(/^\^(\d+)$/))) { const k = +m[1]; return (v) => Math.pow(v, k); }
  return null;
}
function rootIndex(op) { if (op === "√") return 2; if (op === "∛") return 3; if (op === "∜") return 4; const m = op.match(/^([⁰¹²³⁴⁵⁶⁷⁸⁹]+)√$/); if (m) { let v = 0; for (const ch of m[1]) v = v * 10 + SUPMAP[ch]; return v; } return 0; }
function checkBoth(v, ctx) {
  const all = [v.l, v.r, v.l2, v.r2]; const ls = [...new Set(all.flatMap(lettersOf))];
  ASSERT(ls.every((c) => c === "x" || c === "y"), "both uses letters " + ls);
  const hasY = ls.includes("y");
  let envs;
  if (hasY) { ASSERT(ctx.curve, "both with y outside a finv walk"); envs = ctx.curve.post; }
  else envs = SAMPLE_X.map((x) => ({ x }));
  // op relation
  const ri = rootIndex(v.op); let m;
  let tested = 0;
  for (const e of envs) {
    const l = vals(v.l, e)[0], r = vals(v.r, e)[0];
    if (ri) {
      const l2 = vals(v.l2, e)[0]; if (Number.isFinite(l) && Number.isFinite(l2)) { ASSERT(near(Math.pow(l2, ri), l, 1e-7), `root op: ${v.l2}^${ri} != ${v.l} at ${JSON.stringify(e)}`); tested++; }
      for (const r2 of vals(v.r2, e)) if (Number.isFinite(r)) ASSERT(near(Math.pow(r2, ri), r, 1e-7), `root op: (${v.r2})^${ri} != ${v.r}`);
    } else if ((m = v.op.match(/^\^\((\d+)\/(\d+)\)$/))) {
      const p = +m[1], q = +m[2]; const l2 = vals(v.l2, e)[0];
      if (Number.isFinite(l)) { ASSERT(near(pow(Math.abs(l2), q / p), l, 1e-7), `power op on left`); tested++; }
      for (const r2 of vals(v.r2, e)) ASSERT(near(pow(Math.abs(r2), q / p), r, 1e-7), `power op on right`);
    } else {
      const f = parseOpApply(v.op, 0, e); ASSERT(f, "unknown op " + v.op);
      const l2 = vals(v.l2, e)[0], r2 = vals(v.r2, e)[0];
      if (Number.isFinite(l)) { ASSERT(near(f(l), l2, 1e-7), `op ${v.op}: left ${v.l} -> ${v.l2} wrong at ${JSON.stringify(e)} (${f(l)} vs ${l2})`); tested++; }
      if (Number.isFinite(r)) ASSERT(near(f(r), r2, 1e-7), `op ${v.op}: right ${v.r} -> ${v.r2} wrong`);
    }
  }
  ASSERT(tested > 0, "op never testable: " + v.op);
  if (hasY) {
    for (const e of envs) {
      const a = vals(v.l, e), b = vals(v.r, e), c = vals(v.l2, e), d = vals(v.r2, e);
      ASSERT(sameSet(a, b, 1e-6) , `both: ${v.l} != ${v.r} on the curve`);
      ASSERT(sameSet(c, d, 1e-6), `both: ${v.l2} != ${v.r2} on the curve`);
    }
  } else {
    const pre = rootsOf(v.l, v.r), post = rootsOf(v.l2, v.r2);
    if (v.op === "square") ASSERT(subsetOf(pre, post, 1e-6), "square lost a solution");
    else ASSERT(sameSet(pre, post, 1e-6), `both changes solutions: {${pre}} -> {${post}} for ${v.l} = ${v.r} op ${v.op}`);
    ASSERT(post.length > 0 || pre.length === 0, "post has no solution");
  }
}
function checkViz(v, step, ctx) {
  ASSERT(v && typeof v === "object" && VIZ.has(v.t), "bad viz type " + (v && v.t));
  const line = step[0];
  switch (v.t) {
    case "calc":
      ASSERT(v.rows.length >= 1, "empty calc");
      for (const [a, b] of v.rows) { const x = vals(a)[0], y = vals(b)[0]; const tol = /\./.test(b) ? 0.0051 : 1e-9; ASSERT(Math.abs(x - y) <= tol * (/\./.test(b) ? 1 : 1 + Math.abs(y)), `calc row ${a} = ${b} is false (${x})`); }
      break;
    case "roots": {
      ASSERT(v.items.length <= 12 && v.items.length >= v.n, "roots items count " + v.items.length);
      const ls = [...new Set(v.items.concat([v.out, v.left || "1"]).flatMap(lettersOf))];
      const cnt = new Map(); v.items.forEach((s) => cnt.set(s, (cnt.get(s) || 0) + 1));
      for (let k = 0; k < 3; k++) {
        const e = envK(ls, k); let eo = 1, el = 1, prod = 1;
        for (const [s, c] of cnt) { const val = vals(s, e)[0]; eo *= Math.pow(val, Math.floor(c / v.n)); el *= Math.pow(val, c % v.n); prod *= Math.pow(val, c); }
        ASSERT(near(vals(v.out, e)[0], eo, 1e-9), `roots out ${v.out} != ${eo}`);
        ASSERT(near(vals(v.left || "1", e)[0], el, 1e-9), `roots left ${v.left} != ${el}`);
        const rads = [];
        for (const part of line.split(/[=≈]/)) for (const pv of variants(part)) { try { rads.push(...mk(pv).rads); } catch (er) { /* part may be non-expression */ } }
        ASSERT(rads.some((r) => r.n === v.n && near(r.f(e), prod, 1e-9)), `no radical in the line "${line}" has index ${v.n} and operand = product of items`);
      }
      break;
    }
    case "fexp": {
      const b = vals(v.base)[0], p = +v.p, r = +v.r, root = vals(v.root)[0], ans = vals(v.ans)[0];
      ASSERT(near(Math.pow(root, r), b), `fexp root^r ${root}^${r} != ${b}`);
      ASSERT(near(Math.pow(root, p), ans), `fexp root^p != ans`);
      const expect = pow(b, (v.neg ? -1 : 1) * p / r); ASSERT(near(expect, v.neg ? 1 / ans : ans, 1e-9), "fexp value");
      if (ctx.fexpEx) ASSERT(near(expect, ctx.fexpEx, 1e-9), "fexp differs from the question");
      break;
    }
    case "flip": {
      const ls = [...new Set([v.from, v.stay, v.move, v.out].flatMap(lettersOf))];
      ASSERT(/⁻|<sup>−/.test(v.from) || /⁻|<sup>-/.test(v.from), "flip from has no negative exponent: " + v.from);
      for (let k = 0; k < 3; k++) { const e = envK(ls, k); const f = vals(v.from, e)[0], q = vals(v.stay, e)[0] / vals(v.move, e)[0], o = vals(v.out, e)[0];
        ASSERT(near(f, q, 1e-9) && near(o, q, 1e-9), `flip: ${v.from} / ${v.stay}/${v.move} / ${v.out} disagree`); }
      break;
    }
    case "split": {
      const fromSet = rootsOf(v.from.split("=")[0], v.from.split("=")[1]);
      const sets = [];
      for (const side of [v.l, v.r]) {
        const a = rootsOf(side[0].split("=")[0], side[0].split("=")[1]), b = rootsOf(side[1].split("=")[0], side[1].split("=")[1]);
        ASSERT(sameSet(a, b, 1e-6) && a.length === 1, `split side ${side[0]} -> ${side[1]}`); sets.push(a[0]);
      }
      ASSERT(sameSet(sets, fromSet, 1e-6), `split halves {${sets}} != whole {${fromSet}}`);
      break;
    }
    case "both": checkBoth(v, ctx); break;
    case "arrows": {
      ASSERT(v.out.length === v.a.length * v.b.length, "arrows out length");
      const e = { x: 2.3 };
      v.a.forEach((a, i) => v.b.forEach((b, j) => ASSERT(near(vals(a, e)[0] * vals(b, e)[0], vals(v.out[i * v.b.length + j], e)[0]), `arrow ${a} * ${b} != ${v.out[i * v.b.length + j]}`)));
      break;
    }
    case "x": {
      const t = vals(v.top)[0], b = vals(v.bot)[0], l = vals(v.l)[0], r = vals(v.r)[0];
      ASSERT(near(l * r, t) && near(l + r, b), `X: ${v.l} ${v.r} vs top ${v.top} bottom ${v.bot}`);
      (v.tries || []).forEach(([p, q]) => ASSERT(near(vals(p)[0] * vals(q)[0], t) && !near(vals(p)[0] + vals(q)[0], b), "X tries"));
      break;
    }
    case "swap": {
      ASSERT(v.from.length === v.to.length, "swap lengths");
      const sw = (s) => s.replace(/[xy]/g, (c) => (c === "x" ? "y" : "x"));
      v.from.forEach((s, i) => ASSERT(v.to[i] === sw(s), `swap item ${i}: ${s} -> ${v.to[i]}`));
      ASSERT(v.from.some((s) => /[xy]/.test(s)), "swap has no x or y");
      break;
    }
    case "check": {
      ASSERT(ctx.eqSides, "check viz needs an equation question");
      for (const row of v.rows) {
        const x0 = vals(row.x)[0];
        const chain = (s) => s.split("=").map((p) => vals(p)[0]);
        const lc = chain(row.l), rc = chain(row.r);
        ASSERT(lc.every((q) => near(q, lc[0], 1e-9)), `check left chain not equal: ${row.l}`);
        ASSERT(rc.every((q) => near(q, rc[0], 1e-9)), `check right chain not equal: ${row.r}`);
        ASSERT(near(lc[0], vals(ctx.eqSides[0], { x: x0 })[0], 1e-9), `check left (${row.l}) is not the question's left side at x = ${x0}`);
        ASSERT(near(rc[0], vals(ctx.eqSides[1], { x: x0 })[0], 1e-9), `check right (${row.r}) is not the question's right side at x = ${x0}`);
        ASSERT(!!row.ok === near(lc[0], rc[0], 1e-9), `check ok flag wrong for x = ${row.x}`);
      }
      break;
    }
    default: throw new Error("unchecked viz " + v.t);
  }
}

// ---------------- walk checks ----------------
const words = (s) => s.trim().split(/\s+/).length;
function lineParts(line) {
  const parts = [], ops = []; let cur = "";
  for (const ch of line) { if (ch === "=" || ch === "≈") { parts.push(cur); ops.push(ch); cur = ""; } else cur += ch; }
  parts.push(cur); return { parts, ops };
}
// mode: "identity" | "solve" | "relation"
function checkLines(p, mode, ctx) {
  const lines = p.walk.map((s) => s[0]);
  lines.forEach((line, li) => {
    if (mode === "relation") {
      if (/^(Yes|No),/.test(line)) return;
      const pts = li === 0 ? ctx.curve.pre : ctx.curve.post;
      const { parts } = lineParts(line.replace(/f⁻¹\(x\)/g, "y"));
      if (parts.length < 2) { ASSERT(li === 0, "relation line without =: " + line); return; }
      for (let i = 0; i + 1 < parts.length; i++) for (const e of pts) {
        const a = vals(parts[i], e), b = vals(parts[i + 1], e);
        ASSERT(sameSet(a, b, 1e-6 * (1 + Math.abs(a[0]))), `line "${line}" is false at x=${e.x}, y=${e.y}`);
      }
      return;
    }
    const isLast = li === lines.length - 1;
    const allowed = isLast ? (ctx.ans || []) : (ctx.ans || []).concat(ctx.extra || []);
    const pieces = mode === "solve" ? line.split(" or ") : [line];
    const union = [];
    pieces.forEach((piece) => {
      const { parts, ops } = lineParts(piece); if(parts.length < 2){ ASSERT(li === 0, "walk line has no =: " + line); try { vals(piece, envK(lettersOf(piece), 0)); } catch (e) { throw new Error("restated line does not parse: " + line); } return; }
      for (let i = 0; i + 1 < parts.length; i++) {
        const A = parts[i], B = parts[i + 1]; const ls = [...new Set(lettersOf(A + " " + B))];
        if (!ls.length) {
          const sa = vals(A), sb = vals(B); const tol = ops[i] === "≈" || /\d\.\d/.test(A + B) ? 0.0051 : 1e-8;
          ASSERT(sameSet(sa, sb, tol * (1 + Math.abs(sa[0]))), `line "${line}": ${A} and ${B} differ (${sa} vs ${sb})`);
        } else if (mode === "identity") {
          ASSERT(isIdentity(A, B, ls), `line "${line}" is not an identity for positive variables: ${A} vs ${B}`);
        } else {
          ASSERT(ls.length === 1 && ls[0] === "x", "solve line with letters " + ls);
          let ident = false; try { ident = isIdentity(A, B, ls); } catch (e) { ident = false; }
          if (ident) continue;
          const r = rootsOf(A, B);
          if (pieces.length > 1) r.forEach((v) => union.push(v));
          else {
            ASSERT(subsetOf(ctx.ans, r, ctx.tol), `line "${line}": solutions {${r}} miss the answer {${ctx.ans}}`);
            ASSERT(subsetOf(r, allowed, ctx.tol), `line "${line}": solutions {${r}} are not within {${allowed}}`);
          }
        }
      }
    });
    if (pieces.length > 1) {
      ASSERT(subsetOf(ctx.ans, union, ctx.tol), `or-line "${line}" misses the answer`);
      ASSERT(subsetOf(union, allowed, ctx.tol), `or-line "${line}" has solutions outside {${allowed}}`);
    }
  });
}
function lastLineHas(p) {
  const last = p.walk[p.walk.length - 1][0].replace(/\s/g, "");
  if (p.words) ASSERT(p.walk[p.walk.length - 1][0] === p.c, "last line of a words answer should be the answer");
  else if (p.c.includes(" or ")) ASSERT(last === p.c.replace(/\s/g, ""), "last line should be the answer: " + p.walk[p.walk.length - 1][0]);
  else if (/^f⁻¹/.test(p.c)) ASSERT(last === p.c.replace(/\s/g, ""), "last line should be the answer");
  else { const core = p.c.replace(/^x\s*[=≈]\s*/, "").replace(/\s/g, ""); ASSERT(last.endsWith(core), `last line "${p.walk[p.walk.length - 1][0]}" does not end with the answer ${p.c}`); }
}
function generic(p, nums) {
  ASSERT(nums.includes(p._n), "bad _n " + p._n);
  for (const k of ["q", "ex", "c", "why"]) ASSERT(typeof p[k] === "string" && p[k].length > 0, "missing " + k);
  ASSERT(Array.isArray(p.w) && p.w.length === 3, "need 3 wrong answers");
  const all = [p.c].concat(p.w); ASSERT(new Set(all).size === 4, "answers not distinct: " + all.join(" | "));
  ASSERT(Array.isArray(p.walk) && p.walk.length >= 3 && p.walk.length <= 7, "walk length " + (p.walk && p.walk.length));
  ASSERT(![p.c, ...p.w].some((a) => /\/0(?!\d)/.test(a)), "division by zero in an answer"); const json = JSON.stringify(p); ASSERT(!/NaN|undefined|Infinity|null/.test(json), "NaN/undefined/null in the question");
  const texts = [p.q, p.ex, p.c, p.why].concat(p.w);
  p.walk.forEach((s) => { ASSERT(typeof s[0] === "string" && typeof s[1] === "string" && s[0] && s[1], "walk step shape"); texts.push(s[0], s[1]); });
  const walkStrings = (o) => { if (typeof o === "string") texts.push(o); else if (Array.isArray(o)) o.forEach(walkStrings); else if (o && typeof o === "object") Object.values(o).forEach(walkStrings); };
  p.walk.forEach((s) => s[2] && walkStrings(s[2]));
  texts.forEach((t) => ASSERT(!/-/.test(t), "hyphen-minus in text: " + t));
  p.walk.forEach((s) => ASSERT(words(s[1]) <= 10, `caption over 10 words: "${s[1]}"`));
  ASSERT(!p.walk.slice(0, -1).some((s) => /NaN/.test(s[0])), "NaN");
}
function vizAll(p, ctx) { p.walk.forEach((s, i) => { if (s[2]) { try { checkViz(s[2], s, ctx); } catch (e) { throw new Error(`step ${i + 1} viz ${s[2].t}: ${e.message}`); } } }); }
function eachQ(key, nums, fn) {
  const seen = new Set();
  for (let i = 0; i < N; i++) {
    let p; try { p = G[key](); } catch (e) { bad(`${key}: generator threw ${e.message}`); continue; }
    total++; seen.add(p._n);
    try { generic(p, nums); fn(p); } catch (e) { bad(`${key} #${p._n}: ${e.message} :: ${p.q} | ${p.ex} | c=${p.c}`); }
  }
  nums.forEach((n) => { if (!seen.has(n)) bad(`${key}: sheet number #${n} never appeared in ${N} questions`); });
}
// answer signature helpers
function funSig(s, ls) { return [0, 1, 2].map((k) => { const e = envK(ls, k); return vals(s, e).map((v) => +v.toFixed(6)).sort().join("/"); }).join("|"); }
function pickNum(p, re) { const m = p.ex.match(re); ASSERT(m, "cannot parse ex " + p.ex); return m; }

// ---------------- froot ----------------
eachQ("froot", [49, 50, 51, 52, 53, 54, 55], (p) => {
  const n = p._n;
  if (n === 49 || n === 50) {
    const m = pickNum(p, /^n = (\d+), a = (−?\d+)$/); const nn = +m[1], a = vals(m[2])[0];
    ASSERT(p.q === "Find the nth root of a.", "q wording");
    ASSERT((n === 50) === (a < 0), "#50 is the negative one"); if (a < 0) ASSERT(nn % 2 === 1, "negative needs odd n");
    const r = rroot(nn, a); ASSERT(Number.isInteger(Math.round(r)) && near(Math.pow(Math.round(r), nn), a), "not a perfect root");
    const c = vals(p.c)[0]; ASSERT(near(c, r), `right answer ${p.c} != ${r}`);
    p.w.forEach((w) => ASSERT(!near(vals(w)[0], r), "wrong answer equals right: " + w));
    ASSERT(new Set([p.c, ...p.w].map((s) => +vals(s)[0].toFixed(6))).size === 4, "numeric duplicates");
    checkLines(p, "solve", { ans: [r], tol: 1e-8 }); lastLineHas(p); vizAll(p, {});
  } else if (n === 51 || n === 52) {
    const m = pickNum(p, /^(\(?−?\d+\)?)<sup>(−?\d+)\/(\d+)<\/sup>$/);
    const base = vals(m[1])[0], e = vals(m[2])[0] / +m[3]; const v = pow(base, e);
    ASSERT(Number.isFinite(v), "ex not real"); if (n === 51) ASSERT(Number.isInteger(Math.round(v)) && near(v, Math.round(v), 1e-9) && e > 0 && base > 0, "#51 whole answer");
    else ASSERT(e < 0 && base < 0 && near(1 / v, Math.round(1 / v), 1e-9) && v > 0, "#52 1/something");
    ASSERT(near(vals(p.c)[0], v, 1e-9), `right answer ${p.c} != ${v}`);
    p.w.forEach((w) => ASSERT(!near(vals(w)[0], v, 1e-9), "wrong equals right: " + w));
    ASSERT(new Set([p.c, ...p.w].map((s) => +vals(s)[0].toFixed(9))).size === 4, "numeric duplicates");
    checkLines(p, "solve", { ans: [v], tol: 1e-8 }); lastLineHas(p); vizAll(p, { fexpEx: v });
    const fx = p.walk.map((s) => s[2]).filter((z) => z && z.t === "fexp"); ASSERT(fx.length === 1, "needs one fexp viz");
    ASSERT(near(vals(fx[0].base)[0], base) && +fx[0].p === Math.abs(vals(m[2])[0]) && +fx[0].r === +m[3] && !!fx[0].neg === (e < 0), "fexp viz does not match the question");
  } else {
    const [L, R] = p.ex.split(" = "); const rs = rootsOf(L, R); ASSERT(rs.length >= 1, "no solutions");
    if (n === 53) {
      ASSERT(p.q === "Solve for x. Round to two decimals.", "q wording"); ASSERT(rs.length === 1, "#53 needs one solution");
      const want = (rs[0] < 0 ? "−" : "") + Math.abs(Math.round(rs[0] * 100) / 100).toFixed(2); ASSERT(p.c === "x ≈ " + want, `right ${p.c} but real root rounds to ${want}`);
      p.w.forEach((w) => { const s = parseSol(w); ASSERT(Math.abs(s.set[0] - rs[0]) > 0.004, "wrong equals right: " + w); });
      checkLines(p, "solve", { ans: rs, tol: 0.0051 });
    } else if (n === 54) {
      ASSERT(rs.length === 1 && near(rs[0], Math.round(rs[0]), 1e-7), "#54 whole answer"); ASSERT(sameSet(parseSol(p.c).set, rs, 1e-6), "right answer wrong");
      p.w.forEach((w) => ASSERT(!sameSet(parseSol(w).set, rs, 1e-6), "wrong equals right: " + w));
      checkLines(p, "solve", { ans: rs, tol: 1e-6 });
    } else {
      ASSERT(rs.length === 2 && rs.every((v) => near(v, Math.round(v), 1e-7)), "#55 two whole answers"); ASSERT(sameSet(parseSol(p.c).set, rs, 1e-6), `right ${p.c} != {${rs}}`);
      p.w.forEach((w) => ASSERT(!sameSet(parseSol(w).set, rs, 1e-6), "wrong equals right: " + w));
      checkLines(p, "solve", { ans: rs, tol: 1e-6 });
    }
    ASSERT(new Set([p.c, ...p.w].map(solSig)).size === 4, "solution duplicates"); lastLineHas(p); vizAll(p, {});
  }
});

// ---------------- fprop ----------------
eachQ("fprop", [56, 57, 58, 59, 60, 61, 62, 63], (p) => {
  const n = p._n; const ls = lettersOf(p.ex);
  const ev = (s, k) => vals(s, envK(ls, k))[0];
  if (n <= 57 || n === 60 || n === 61) {
    const v = vals(p.ex)[0]; ASSERT(Number.isFinite(v), "ex not real");
    ASSERT(near(vals(p.c)[0], v, 1e-9), `right answer ${p.c} != ${v}`);
    p.w.forEach((w) => ASSERT(!near(vals(w)[0], v, 1e-9), "wrong equals right: " + w));
    ASSERT(new Set([p.c, ...p.w].map((s) => +vals(s)[0].toFixed(7))).size === 4, "numeric duplicates");
    if (n === 56) { ASSERT(Number.isInteger(v) && v <= 4096, "#56 whole"); ASSERT(/^\(\d+[²³]\)[²³]$/.test(p.ex), "#56 shape " + p.ex); }
    if (n === 57) { ASSERT(/^\d+[⁰¹²³⁴⁵⁶⁷⁸⁹]+\/\d+[⁰¹²³⁴⁵⁶⁷⁸⁹]+$/.test(p.ex) && v < 1 && near(1 / v, Math.round(1 / v), 1e-9), "#57 shape"); }
    if (n === 60) { const m = p.c.match(/^(\d+)√(\d+)$/); ASSERT(m && +m[1] >= 2, "#60 answer shape " + p.c); const s = +m[2]; for (let d = 2; d * d <= s; d++) ASSERT(s % (d * d), "radicand not simplest"); ASSERT(/^√\d+ · √\d+$/.test(p.ex), "#60 ex shape"); }
    if (n === 61) { ASSERT(Number.isInteger(Math.round(v)) && near(v, Math.round(v), 1e-9), "#61 whole answer"); ASSERT(/^[∛∜⁵]√?\d+ · [∛∜⁵√]+\d+$|^[∛∜]\d+ · [∛∜]\d+$|^⁵√\d+ · ⁵√\d+$/.test(p.ex), "#61 ex shape " + p.ex); }
  } else {
    ASSERT(ls.length >= 1, "no variables");
    for (let k = 0; k < 4; k++) {
      const v = ev(p.ex, k); ASSERT(Number.isFinite(v), "ex not real");
      ASSERT(near(ev(p.c, k), v, 1e-9), `right answer ${p.c} != ${p.ex} at sample ${k}`);
    }
    p.w.forEach((w) => ASSERT([0, 1, 2, 3].some((k) => !near(ev(w, k), ev(p.ex, k), 1e-9)), "wrong answer equals the question: " + w));
    ASSERT(new Set([p.c, ...p.w].map((s) => funSig(s, ls))).size === 4, "function duplicates");
    if (n === 58) ASSERT(/^\d[a-z]⁻[²³⁴⁵]$/.test(p.ex) && /^\d\/[a-z][²³⁴⁵]$/.test(p.c), "#58 shape");
    if (n === 59) ASSERT(/^\(\d[a-z]\)⁻[²³]$/.test(p.ex), "#59 shape");
    if (n === 62 || n === 63) {
      ASSERT(/Variables are positive\.$/.test(p.q), "positive wording"); ASSERT(!/\|/.test(p.c + p.ex), "no bars");
      ASSERT(!/\^|\*/.test(p.c), "answer shape");
      if (n === 62) { ASSERT(/^√\(\d+[a-z][⁰¹²³⁴⁵⁶⁷⁸⁹]*[a-z][⁰¹²³⁴⁵⁶⁷⁸⁹]*\)$/.test(p.ex), "#62 ex shape"); const m = p.c.match(/√(\([a-z]+\)|[a-z])$/); ASSERT(m, "#62 needs a leftover radical"); const inside = m[1].replace(/[()]/g, ""); ASSERT(new Set(inside).size === inside.length, "leftover has repeated letters"); ASSERT(!/√.*√/.test(p.c), "one radical only"); }
      else { ASSERT(!/[√∛]/.test(p.c), "#63 no radical left"); ASSERT(/^∛\(\d+[a-z][⁰¹²³⁴⁵⁶⁷⁸⁹]*[a-z][⁰¹²³⁴⁵⁶⁷⁸⁹]*\)$/.test(p.ex), "#63 ex shape"); }
    }
  }
  checkLines(p, "identity", {}); lastLineHas(p); vizAll(p, {});
});

// ---------------- frad ----------------
function curveFromRhs() { return null; }
void curveFromRhs;
eachQ("frad", [64, 65, 66, 67], (p) => {
  const n = p._n; ASSERT(p.q === "Solve. Check your answers.", "q wording");
  const [L, R] = p.ex.split(" = "); const rs = rootsOf(L, R);
  const ans = parseSol(p.c); ASSERT(!ans.none, "right answer says none"); ASSERT(rs.length >= 1, "equation has no solution but answer given");
  ASSERT(sameSet(ans.set, rs, 1e-6), `right answer ${p.c} != real solutions {${rs}} of ${p.ex}`);
  p.w.forEach((w) => { const s = parseSol(w); ASSERT(s.none || !sameSet(s.set, rs, 1e-6), "wrong answer equals right: " + w); });
  ASSERT(new Set([p.c, ...p.w].map(solSig)).size === 4, "solution duplicates");
  let extra = [];
  if (n === 67) {
    const m = p.ex.match(/^√\((.*)\) = (.*)$/); ASSERT(m, "#67 shape"); const inner = mk(m[1]), rhs = mk(m[2]);
    // roots of the squared equation inner = rhs^2, found independently
    const sq = []; for (let x = -300; x <= 300; x += 0.25) { const F = (t) => inner({ x: t }) - Math.pow(rhs({ x: t }), 2); if (Math.abs(F(x)) < 1e-9) sq.push(x); else if (F(x) * F(x + 0.25) < 0) { let a = x, b = x + 0.25; for (let it = 0; it < 60; it++) { const mid = (a + b) / 2; if (F(mid) * F(a) > 0) a = mid; else b = mid; } sq.push((a + b) / 2); } }
    extra = sq.filter((v) => !subsetOf([v], rs, 1e-6)); ASSERT(extra.length <= 1, "more than one extraneous root"); ASSERT(sq.length === 2, "squared equation should have two solutions");
    ASSERT(rs.every((v) => near(v, Math.round(v), 1e-7)), "whole solutions");
    ASSERT(/^x = \d|^x = −/.test(p.c), "answer shape");
    const checks = p.walk.filter((s) => s[2] && s[2].t === "check"); ASSERT(checks.length === 1 && p.walk[p.walk.length - 1][2].t === "check", "check viz must be last");
    const rows = checks[0][2].rows; ASSERT(rows.length === 2, "check shows both roots");
    ASSERT(rows.filter((r) => !r.ok).length === extra.length, "check rows ok flags disagree with extraneous count");
    ASSERT(new Set(rows.map((r) => vals(r.x)[0])).size === 2 && sameSet(rows.map((r) => vals(r.x)[0]), sq, 1e-6), "check rows should be the two squared solutions");
    if (extra.length) { ASSERT(p.walk.some((s) => s[2] && s[2].t === "arrows"), "needs arrows viz"); ASSERT(p.walk.some((s) => s[2] && s[2].t === "x"), "needs X viz"); }
    p.w.forEach((w) => ASSERT(/^x = /.test(w) || w === "No real solution", "wrong answer shape: " + w));
  }
  if (n === 65) { ASSERT(/^√\(.*\) = √\(.*\)$/.test(p.ex), "#65 shape"); ASSERT(rs.length === 1, "one solution"); const cv = p.walk[p.walk.length - 1][2]; ASSERT(cv && cv.t === "check" && cv.rows.length === 1 && cv.rows[0].ok === 1, "#65 needs a passing check viz last"); ASSERT(vals(L.replace(/^√/, "√"), { x: rs[0] })[0] >= 0, "radicand non-negative"); }
  if (n === 66) { ASSERT(rs.length === 2 && near(rs[0], -rs[1], 1e-6), "#66 is plus/minus"); ASSERT(/^x = ±/.test(p.c), "answer has ±"); ASSERT(/<sup>2\/3<\/sup>/.test(p.ex), "#66 shape"); const cv = p.walk[p.walk.length - 1][2]; ASSERT(cv && cv.t === "check" && cv.rows.length === 2 && cv.rows.every((r) => r.ok === 1), "#66 check viz"); }
  if (n === 64) { ASSERT(/^\d∛\(.*\) = −?\d+$/.test(p.ex), "#64 shape"); ASSERT(rs.length === 1 && near(rs[0], Math.round(rs[0]), 1e-7), "whole"); }
  const lastEq = p.walk[p.walk.length - 1][0]; void lastEq;
  const eqSides = [L, R];
  checkLines(p, "solve", { ans: rs, extra, tol: 1e-6 }); lastLineHas(p); vizAll(p, { eqSides });
});

// ---------------- finv ----------------
const UPTS = [-3, -1.5, 0.5, 2, 4.5, 7];
function curve(fexpr, dom) {
  const f = mk(fexpr); const us = dom === undefined ? UPTS : [0.5, 1, 2.5, 4, 6].map((d) => dom + d);
  return { pre: us.map((u) => ({ x: u, y: f({ x: u }) })), post: us.map((u) => ({ x: f({ x: u }), y: u })) };
}
function composeOK(f, g, dom, rng) {
  // g = f^-1 on domain: g(f(x)) = x for x in dom samples, f(g(x)) = x for x in range samples
  const us = dom === undefined ? UPTS : [0.5, 1, 2.5, 4, 6, 11].map((d) => dom + d);
  for (const u of us) { const y = vals(f, { x: u })[0]; for (const gv of vals(g, { x: y })) if (!near(gv, u, 1e-7)) return false; }
  const ws = dom === undefined ? UPTS : [0.5, 1, 2.5, 4, 6, 11].map((d) => rng + d);
  for (const w of ws) for (const gv of vals(g, { x: w })) { const back = vals(f, { x: gv })[0]; if (!near(back, w, 1e-7)) return false; }
  return true;
}
eachQ("finv", [68, 69, 70], (p) => {
  const n = p._n;
  if (n === 68 || n === 69) {
    ASSERT(p.q === "Find the inverse of f.", "q wording");
    const m = p.ex.match(/^f\(x\) = (.*?)(?:, x ≥ (−?\d+))?$/); ASSERT(m, "ex shape");
    const f = m[1], dom = m[2] === undefined ? undefined : vals(m[2])[0];
    ASSERT((n === 69) === (dom !== undefined), "domain only in #69");
    const cm = p.c.match(/^f⁻¹\(x\) = (.*)$/); ASSERT(cm, "answer shape");
    let rng;
    if (dom !== undefined) { rng = vals(f, { x: dom })[0]; ASSERT(!/±/.test(p.c), "#69 answer must have no ±"); ASSERT(/√/.test(p.c), "#69 has the root"); }
    ASSERT(composeOK(f, cm[1], dom, rng), `right answer ${p.c} is not the inverse of ${p.ex}`);
    p.w.forEach((w) => { const wm = w.match(/^f⁻¹\(x\) = (.*)$/); ASSERT(wm, "wrong answer shape " + w); ASSERT(!composeOK(f, wm[1], dom, rng), "wrong answer is a valid inverse: " + w); });
    const sig = (s) => (dom === undefined ? UPTS : [0.5, 1, 2.5, 4, 6, 11].map((d) => rng + d)).map((x) => vals(s.replace(/^f⁻¹\(x\) = /, ""), { x }).map((v) => +v.toFixed(6)).sort().join("/")).join("|");
    ASSERT(new Set([p.c, ...p.w].map(sig)).size === 4, "function duplicates");
    const cv = curve(f, dom); checkLines(p, "relation", { curve: cv }); lastLineHas(p); vizAll(p, { curve: cv });
    // hand-over shape: an undoing step each, swap first
    ASSERT(p.walk.some((s) => s[2] && s[2].t === "swap"), "needs a swap viz");
    if (n === 69) p.walk.forEach((s) => ASSERT(!/±/.test(s[0]), "no ± inside the #69 walk"));
  } else {
    ASSERT(p.words === 1, "words flag"); ASSERT(p.q === "Are f and g inverses of each other?", "q wording");
    const m = p.ex.match(/^f\(x\) = (.*), g\(x\) = (.*)$/); ASSERT(m, "ex shape"); const f = m[1], g = m[2];
    const yes = composeOK(f, g, undefined, undefined);
    const stmt = (s) => { const mm = s.match(/^(Yes|No), f⁻¹\(x\) = (.*)$/); ASSERT(mm, "answer shape " + s); return mm; };
    const trueInv = (e) => composeOK(f, e, undefined, undefined);
    const truth = (s) => { const [, yn, e] = stmt(s); if (yn === "Yes") return e === "g(x)" ? yes : false; return !yes ? trueInv(e) : false; };
    // right answer
    const cm = stmt(p.c); ASSERT(truth(p.c), `right answer is false: ${p.c} for ${p.ex} (inverse? ${yes})`);
    if (yes) ASSERT(cm[1] === "Yes" && cm[2] === "g(x)", "yes-answer shape"); else ASSERT(cm[1] === "No", "no-answer shape");
    // wrong answers
    p.w.forEach((w) => { const [, yn, e] = stmt(w); const claimedTrue = yn === "Yes" ? (e === "g(x)" && yes) : (!yes && trueInv(e)); ASSERT(!claimedTrue, "wrong answer is actually right: " + w); });
    const gm = p.w.concat([p.c]).filter((s) => /^No/.test(s)).map((s) => s.match(/= (.*)$/)[1]).filter((e) => e !== "g(x)");
    ASSERT(new Set(gm.map((e) => funSig(e, ["x"]))).size === gm.length, "two answers state the same inverse");
    const cv = curve(f); checkLines(p, "relation", { curve: cv }); lastLineHas(p); vizAll(p, { curve: cv });
    // compare line: the walk's own inverse must be the one in the answer for No
    const renameLine = p.walk[p.walk.length - 2][0]; const rm = renameLine.match(/^f⁻¹\(x\) = (.*)$/); ASSERT(rm && trueInv(rm[1]), "rename line is not the inverse");
    if (!yes) ASSERT(cm[2].replace(/\s/g, "") === rm[1].replace(/\s/g, "") && !composeOK(f, g, undefined, undefined), "No answer shows the true inverse");
    p.__yes = yes;
  }
});
// half yes, half no
{
  let y = 0, t = 0; for (let i = 0; i < 2000; i++) { const p = G.finv(); if (p._n === 70) { t++; if (p.c.startsWith("Yes")) y++; } }
  const frac = y / t; total++; if (frac < 0.4 || frac > 0.6) bad(`finv #70 yes share ${frac.toFixed(2)} is not about half`);
}

if (fails.length) { console.log("FAILED " + fails.length + (fails.length > 30 ? "+" : "") + " of " + total + " checks"); fails.forEach((f) => console.log(" - " + f)); process.exit(1); }
console.log("all ok  (" + total + " questions checked)");
