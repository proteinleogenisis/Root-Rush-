// Independent check of ch6/a.js and ch6/b.js. Reads only what the student sees (never _p, never check-a / check-b),
// solves it with its own parser and math, and calls anything it cannot read a FAILURE.
//   node ch6/verify.mjs [questionsPerType=2000] [folder with a.js and b.js] [seed]
import { fork } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";
import os from "node:os";

const PER_TYPE = +(process.argv[2] || 2000), LT_DRAWS = 500;
const DIR = path.resolve(process.argv[3] || path.dirname(fileURLToPath(import.meta.url)));
const SEED = +(process.argv[4] || Date.now() % 1e9);
const TYPES = {
  xgrow: [6101, 6102, 6103, 6104], xmodel: [6111, 6112, 6113, 6114], xesimp: [6201, 6202, 6203, 6204], xecont: [6211, 6212, 6213, 6214],
  xlform: [6301, 6302, 6303], xleval: [6311, 6312, 6313, 6314], xlinv: [6321, 6322, 6323, 6324, 6325],
  xgkey: [6401, 6402, 6403, 6404, 6405], xgmove: [6411, 6412, 6413, 6414], xsame: [6601, 6602, 6603, 6604], xuselog: [6611, 6612, 6613, 6614],
  xmtype: [6701, 6702, 6703, 6704, 6705], xmwrite: [6711, 6712, 6713, 6714, 6715], xlprop: [6501, 6502, 6503, 6504, 6505], xlsolve: [6621, 6622, 6623, 6624]
};

/* ---------- text -> numbers ---------- */
const need = (ok, msg) => { if (!ok) throw new Error(msg); return true; };
const SUB = "₀₁₂₃₄₅₆₇₈₉", LOG = "(?:log[₀-₉]*|ln)";
const plain = s => String(s).replace(/−/g, "-");
const memo = new Map(), fin = Number.isFinite;
function tokens(src) {
  const s = plain(src).replace(/<sup>(.*?)<\/sup>/g, "^($1)").replace(/²/g, "^(2)").replace(/³/g, "^(3)")
    .replace(/(\d),(?=\d{3}(?!\d))/g, "$1").replace(/[·×]/g, "*").replace(/÷/g, "/").replace(/\$/g, "");
  const out = []; let i = 0, m;
  while (i < s.length) {
    const r = s.slice(i);
    if ((m = /^\s+/.exec(r))) { i += m[0].length; continue; }
    if ((m = /^\d+(\.\d+)?/.exec(r))) out.push({ k: "n", v: +m[0] });
    else if ((m = /^log([₀-₉]*)/.exec(r))) out.push({ k: "f", b: m[1] ? +[...m[1]].map(c => SUB.indexOf(c)).join("") : 10 });
    else if ((m = /^ln/.exec(r))) out.push({ k: "f", b: Math.E });
    else if ((m = /^√/.exec(r))) out.push({ k: "r" });
    else if ((m = /^[xytabrPAe]/.exec(r))) out.push({ k: "v", v: m[0] });
    else if ((m = /^[-+*/^()%]/.exec(r))) out.push({ k: m[0] });
    else throw new Error("cannot read math: " + src);
    i += m[0].length;
  }
  return out;
}
// log arguments without brackets take the whole product that follows (log₂ 3x = log₂ (3x)); a/bc means a/(bc)
function parse(src) {
  if (memo.has(src)) return memo.get(src);
  const t = tokens(src); let p = 0;
  const at = k => t[p] && t[p].k === k, eat = k => { need(at(k), "expected " + k + " in " + src); p++; };
  const sum = () => { let a = prod(); while (at("+") || at("-")) { const o = t[p++].k, l = a, r = prod(); a = o === "+" ? e => l(e) + r(e) : e => l(e) - r(e); } return a; };
  const prod = () => { let a = run(); while (at("*") || at("/")) { const o = t[p++].k, l = a, r = run(); a = o === "*" ? e => l(e) * r(e) : e => l(e) / r(e); } return a; };
  const starts = noLog => t[p] && (["n", "v", "(", "r"].includes(t[p].k) || (!noLog && t[p].k === "f"));
  const run = noLog => {
    if (at("-")) { p++; const a = run(noLog); return e => -a(e); }
    let a = pow(); while (starts(noLog)) { const l = a, r = pow(); a = e => l(e) * r(e); } return a;
  };
  const pow = () => {
    let a = atom();
    while (at("^") || at("%")) { const l = a; if (t[p++].k === "%") { a = e => l(e) / 100; continue; } eat("("); const r = sum(); eat(")"); a = e => Math.pow(l(e), r(e)); }
    return a;
  };
  const atom = () => {
    const c = t[p++]; need(c, "ends early: " + src);
    if (c.k === "n") return () => c.v;
    if (c.k === "v") return c.v === "e" ? () => Math.E : e => { if (!(c.v in e)) throw new Error("no value for " + c.v + " in " + src); return e[c.v]; };
    if (c.k === "(") { const a = sum(); eat(")"); return a; }
    if (c.k === "r") { const a = pow(); return e => Math.sqrt(a(e)); }
    if (c.k === "f") { let a; if (at("(")) { p++; a = sum(); eat(")"); } else a = run(true); const lb = Math.log(c.b); return e => { const v = a(e); return v > 0 ? Math.log(v) / lb : NaN; }; }
    throw new Error("unexpected " + c.k + " in " + src);
  };
  const f = sum(); need(p === t.length, "left over text in " + src);
  if (memo.size > 60000) memo.clear();
  memo.set(src, f); return f;
}
const num = (s, env = {}) => parse(s)(env);
const near = (a, b, tol = 1e-9) => a === b || fin(a) && fin(b) && Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
const tight = (a, b) => a === b || fin(a) && fin(b) && Math.abs(a - b) <= 1e-9 * Math.max(Math.abs(a), Math.abs(b));   // relative, so tiny powers count too
const XS = [0.37, 1.3, 2.9, 7.7, 12.1, 31.3, 47.9, -0.6, -2.3, -4.7], POS = [0.37, 1.3, 2.9, 7.7, 31.3];
function same(A, B, v = "x", pts = XS) {   // equal wherever both exist, on at least 3 points
  let n = 0;
  for (const x of pts) { const a = A({ [v]: x }), b = B({ [v]: x }); if (!fin(a) || !fin(b)) continue; if (!tight(a, b)) return false; n++; }
  need(n >= 3, "too few common points to compare"); return true;
}
const rhs = (s, v) => { const m = new RegExp("^" + v + " = (.*)$").exec(s); need(m, "expected " + v + " = …, got " + s); return m[1]; };
const get = (re, s, what = "text") => { const m = re.exec(s); need(m, "cannot read " + what + ": " + s); return m; };
const N = s => { const v = +plain(s).replace(/[,$\s]/g, ""); need(!Number.isNaN(v), "not a number: " + s); return v; };
const up = a => [...a].sort((x, y) => x - y);
const setEq = (a, b) => a.length === b.length && up(a).every((v, i) => near(v, up(b)[i]));
const logBase = f => Math.exp(1 / num(f + " e"));

/* ---------- solving what the student sees: SOLVE[type](q, ex) -> { judge(option), envs, ... } ---------- */
const GROW = b => b > 1 ? "grow" : b > 0 && b < 1 ? "decay" : need(false, "base " + b);
const UNIT = "(week|day|month|year|hour|minute)";
function table(ex) {
  const row = h => [...get(new RegExp("<th>" + h + "</th>(.*?)</tr>"), ex, "table")[1].matchAll(/<td>(.*?)<\/td>/g)].map(m => m[1] === "?" ? NaN : num(m[1]));
  const xs = row("x"), ys = row("y"); need(xs.length === ys.length && xs.length >= 3, "table shape");
  xs.forEach((x, i) => need(!i || x === xs[i - 1] + 1, "x not by 1")); return { xs, ys };
}
const diffs = a => a.slice(1).map((v, i) => v - a[i]), ratios = a => a.slice(1).map((v, i) => v / a[i]);
const allNear = a => a.every(v => near(v, a[0]));
const curve = (g, x) => g.f === "exp" ? g.a * Math.pow(g.b, x - g.h) + g.k : x > g.h ? g.a * Math.log(x - g.h) / Math.log(g.b) + g.k : NaN;
function graph(s) {
  let m = /^y = (−)?(?:(\d+) · )?(\d+|e|\(1\/2\))<sup>x(?: ([+−]) (\d+))?<\/sup>(?: ([+−]) (\d+))?$/.exec(s), f = "exp";
  if (!m) { f = "log"; m = get(/^y = (−)?(?:(\d+) )?(log[₀-₉]*|ln) (?:x|\(x ([+−]) (\d+)\))(?: ([+−]) (\d+))?$/, s, "graph"); }
  const g = { f, b: f === "exp" ? num(m[3]) : logBase(m[3]), h: m[4] ? (m[4] === "+" ? -m[5] : +m[5]) : 0, k: m[6] ? (m[6] === "+" ? +m[7] : -m[7]) : 0, a: (m[1] ? -1 : 1) * (m[2] || 1) };
  g.fn = e => curve(g, e.x); need(same(g.fn, parse(rhs(s, "y"))), "graph read wrong: " + s); return g;
}
function interval(s, v) {
  const m = get(new RegExp("^(−∞|−?\\d+) ([<≤]) " + v + " ([<≤]) (∞|−?\\d+)$"), s, "interval");
  return [m[1] === "−∞" ? -Infinity : N(m[1]), m[2], m[4] === "∞" ? Infinity : N(m[4]), m[3]].join();
}
function moves(text) {   // "Flip over x-axis, stretch × 2, left 1" -> list of moves
  return text.toLowerCase().split(", ").map(w => {
    let m;
    if (w === "flip over x-axis") return ["a", -1];
    if ((m = /^stretch × (\d+)$/.exec(w))) return ["a", +m[1]];
    m = get(/^(left|right|up|down) (\d+)$/, w, "move");
    return [/left|right/.test(m[1]) ? "h" : "k", /left|down/.test(m[1]) ? -m[2] : +m[2]];
  });
}
const applyMoves = (f, list) => list.reduce((g, [t, v]) => t === "a" ? e => v * g(e) : t === "h" ? e => g({ x: e.x - v }) : e => g(e) + v, f);
const strict = (A, B) => XS.every(x => { const a = A({ x }), b = B({ x }); return fin(a) === fin(b) && (!fin(a) || near(a, b)); });

const words = (yes, re) => o => yes(get(re, o, "option"));
const funcT = target => o => same(parse(rhs(o, "y")), target, "t", [0, 1, 2, 3, 4.5]);
const model = (start, f, per, pct, extra = {}) => ({ start, f, per, pct, envs: [], judge: funcT(e => start * Math.pow(f, e.t)), ...extra });
const exact = target => o => tight(num(o), target);
const pctF = (dir, p) => 1 + (/^(up|growth)$/i.test(dir) ? 1 : -1) * p / 100;

function readModel(q, ex) {
  const m = get(new RegExp("^Start (\\d+), (up|down) (\\d+)% each " + UNIT + "(?:, (\\d+) " + UNIT + "s)?$"), ex, "short line");
  if (q) {
    const st = N(get(/(?:has|for|is worth|costs|take|lasts) \$?([\d,]+)/, q, "start in story")[1]), pc = +get(/(\d+)% each/, q, "percent in story")[1];
    const dir = /grows|goes up/.test(q) ? "up" : /drops/.test(q) ? "down" : need(false, "direction in story");
    need(st === +m[1] && pc === +m[3] && dir === m[2] && q.includes("% each " + m[4] + "."), "story and short line disagree");
    need(q.includes(m[5] ? `after ${m[5]} ${m[6]}s?` : `after t ${m[4]}s?`) && (!m[6] || m[6] === m[4]), "time in story");
  }
  return model(+m[1], pctF(m[2], m[3]), m[4], +m[3], { time: +m[5] });
}
const equivTo = ex => { const f = parse(ex); return { f, equiv: ex, envs: [], judge: o => same(parse(o), f) }; };
function linearRoot(L, R) {   // both sides b^(line): take logs, the difference is a line
  const g = x => Math.log(L({ x })) - Math.log(R({ x })), g0 = g(0), g1 = g(1);
  need(fin(g0) && fin(g1) && near(g(2), 2 * g1 - g0, 1e-8) && Math.abs(g1 - g0) > 1e-9, "not a one-step exponent equation"); return -g0 / (g1 - g0);
}
const line = s => { const f = parse(s), c = f({ x: 0 }), m = f({ x: 1 }) - c; need(near(f({ x: 5 }), 5 * m + c), "inside not a line"); return [m, c]; };
const xset = o => o === "No solution" ? [] : rhs(o, "x").split(" or ").map(t => num(t.replace(/^x = /, "")));
const inEq = (ex, x) => { const [l, r] = ex.split(" = ").map(s => num(s, { x })); return fin(l) && fin(r) && near(l, r, 1e-8); };
function expEq(q, ex) {
  const [l, r] = ex.split(" = "), x0 = linearRoot(parse(l), parse(r)); need(inEq(ex, x0), "root does not work");
  return { x0, envs: [{ x: x0 }], judge: o => setEq(xset(o), [x0]) };
}
function logDec(q, ex) {
  const Q = expEq(q, ex);
  Q.judge = o => {
    const m = get(/^x = (.+?) ≈ (\d+\.\d{3})$/, o, "option with a 3-place decimal"), v = num(m[1]);
    need(Math.abs(v - m[2]) <= 0.0005 + 1e-9, "decimal is not the rounded value: " + o);
    const ok = near(v, Q.x0); if (!ok) need(Math.abs(m[2] - Q.x0) > 0.0015, "a wrong option rounds to the right decimal: " + o);
    return ok;
  };
  return Q;
}
const points = ex => [...ex.matchAll(/\((−?\d+), (−?\d+)\)/g)].map(m => [N(m[1]), N(m[2])]);
function through(pts) {
  need(pts.length >= 2, "need two points"); const [[x1, y1], [x2, y2]] = pts, b = Math.pow(y2 / y1, 1 / (x2 - x1)), a = y1 / Math.pow(b, x1);
  pts.forEach(([x, y]) => need(near(a * Math.pow(b, x), y), "points not exponential"));
  return { a, b, pts, envs: [{ a, b }], fn: e => a * Math.pow(b, e.x), judge: o => { const f = parse(rhs(o, "y")); return pts.every(([x, y]) => near(f({ x }), y)); } };
}
function pattern(ys) {
  const d = diffs(ys), r = ratios(ys), s = diffs(d), kind = allNear(d) ? "Linear" : allNear(r) ? "Exponential" : allNear(s) ? "Quadratic" : "None";
  const judge = o => {
    let m;
    if ((m = /^Linear: ([+−]) (\d+) each time$/.exec(o))) return d.every(v => near(v, m[1] === "+" ? +m[2] : -m[2]));
    if ((m = /^Exponential: × ([\d/]+) each time$/.exec(o))) return r.every(v => near(v, num(m[1])));
    if ((m = /^Quadratic: second difference (−?\d+)$/.exec(o))) return kind === "Quadratic" && s.every(v => near(v, N(m[1])));
    if (["Linear", "Exponential", "Quadratic"].includes(o)) return o === kind;
    if (o === "None of these") return kind === "None"; throw new Error("cannot read option " + o);
  };
  return { ys, d, r, s, kind, judge, envs: [] };
}
function readForm(o) {   // [base, exponent, result] of a power or a log statement
  let m;
  if ((m = /^(.+?)<sup>(.+?)<\/sup> = (.+)$/.exec(o)) || (m = /^(.+?)([²³]) = (.+)$/.exec(o))) return { to: "exp", t: [num(m[1]), m[2] === "²" ? 2 : m[2] === "³" ? 3 : num(m[2]), num(m[3])] };
  m = get(/^(log[₀-₉]*|ln) (.+?) = (.+)$/, o, "form"); return { to: "log", t: [logBase(m[1]), num(m[3]), num(m[2])] };
}
const formTrue = ([b, p, v]) => near(Math.pow(b, p), v);
function rewrite(ex, from, to) {
  const F = readForm(ex); need(F.to === from, "already in that form"); need(formTrue(F.t), "question is a false statement"); const [b, p, v] = F.t;
  return { b, p, inside: v, envs: [], judge: o => { const r = readForm(o); return r.to === to && r.t.every((x, i) => near(x, F.t[i])); }, alsoTrue: o => formTrue(readForm(o).t) };
}
function solveX(s) {   // the x > 0 (or any x written alone) that makes a one-x statement true
  const [l, r] = s.split(" = "); if (r === "x") return num(l); if (l === "x") return num(r);
  const L = parse(l), R = parse(r), g = u => { const x = Math.exp(u), v = L({ x }) - R({ x }); return Number.isNaN(v) ? -Infinity : v; };
  let lo = -40, hi = 40; need(g(hi) > 0 !== g(lo) > 0, "no positive x in " + s); const inc = g(hi) > 0;
  for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if ((g(m) > 0) === inc) hi = m; else lo = m; } return Math.exp((lo + hi) / 2);
}
function logQ(ex) {
  const v = num(ex), m = get(/^(log[₀-₉]*|ln) (.+)$/, ex, "log");
  return { v, b: logBase(m[1]), inside: num(m[2]), equiv: ex, f: () => v, envs: [], judge: exact(v) };
}
function inverse(q, ex) {
  const f = parse(rhs(ex, "y")), ps = [0.4, 1.3, 2.2, 3.1, 6.5, 9.8, 15.5].filter(x => fin(f({ x })));
  need(ps.length >= 3, "too few points");
  return { judge: o => { const g = parse(rhs(o, "y")); return ps.every(x => Math.abs(g({ x: f({ x }) }) - x) < 1e-6); }, first: ps.slice(0, 4).map(x => ({ x, y: f({ x }) })), envs: ps.slice(0, 4).map(x => ({ x: f({ x }), y: x })), inv: 1, isExp: /<sup>/.test(ex), shift: (/ ([+−] \d+)\)?$/.exec(ex) || [])[1] };
}
function logSolve(q, ex) {
  let m, cand; const Q = {};
  if ((m = /^(log[₀-₉]*|ln) \((.+)\) = (log[₀-₉]*|ln) \((.+)\)$/.exec(ex)) && m[1] === m[3]) {
    const [a, b] = line(m[2]), [c, d] = line(m[4]); need(a !== c, "same slope"); cand = [(d - b) / (a - c)]; Q.inside = a * cand[0] + b;
  } else if ((m = /^(log[₀-₉]*|ln) x \+ (log[₀-₉]*|ln) \(x ([+−]) (\d+)\) = (\d+)$/.exec(ex)) && m[1] === m[2]) {
    const p = m[3] === "+" ? +m[4] : -m[4], c = Math.round(Math.pow(logBase(m[1]), +m[5])), D = Math.sqrt(p * p + 4 * c); cand = [(-p + D) / 2, (-p - D) / 2]; Q.sum = p; Q.c = c;
  } else {
    m = get(/^(?:(\d+) )?(log[₀-₉]*|ln) (x|\(.+?\))(?: ([+−]) (\d+))? = (−?\d+)$/, ex, "log equation");
    const [a, b] = line(m[3]); Q.inside = Math.pow(logBase(m[2]), (N(m[6]) - (m[4] ? N(m[4] + m[5]) : 0)) / (m[1] || 1)); cand = [(Q.inside - b) / a];
  }
  cand = cand.map(v => near(v, Math.round(v)) ? Math.round(v) : v); const xs = cand.filter(x => inEq(ex, x));
  return { ...Q, cand, xs, x0: xs[0], envs: cand.map(x => ({ x })), judge: o => setEq(xset(o), xs), logs: 1 };
}
const countLogs = s => (s.match(/log|ln/g) || []).length;
const tab = (q, ex) => pattern(table(ex).ys), pts = (q, ex) => through(points(ex)), tabPts = (q, ex) => { const { xs, ys } = table(ex); return through(xs.map((x, i) => [x, ys[i]])); };
const eq1 = (q, ex) => equivTo(ex), lq = (q, ex) => logQ(ex);
function props(q, ex) {
  const f = parse(ex), want = /number part|^Write it as one log/.test(q) ? 1 : 2;
  return { f, equiv: ex, envs: [], P: POS, judge: o => { const r = same(parse(o), f, "x", POS); if (r) need(countLogs(o) === want, "right value but not the form asked for: " + o); return r; } };
}
function keyFacts(q, ex) {
  const g = graph(ex), D = g.f === "exp" ? "-Infinity,<,Infinity,<" : `${g.h},<,Infinity,<`, R = g.f === "log" ? "-Infinity,<,Infinity,<" : g.a > 0 ? `${g.k},<,Infinity,<` : `-Infinity,<,${g.k},<`;
  return { g, D, R, envs: [{ x: g.h }], judge: o => { const [a, b] = o.split(", "); need(b, "two intervals"); return interval(a, "x") === D && interval(b, "y") === R; } };
}
function asym(q, ex) { const g = graph(ex); return { g, envs: [{ x: g.h }], judge: words(o => o[1] === (g.f === "exp" ? "y" : "x") && N(o[2]) === (g.f === "exp" ? g.k : g.h), /^(x|y) = (−?\d+)$/) }; }
function describe(q, ex) {
  const p = graph(get(/^Describe the moves from the parent (y = .+)\.$/, q)[1]), g = graph(ex); need(p.a === 1 && !p.h && !p.k && p.f === g.f && near(p.b, g.b), "parent");
  return { g, target: g, envs: [], judge: o => strict(applyMoves(p.fn, moves(o)), g.fn), loose: o => { const l = moves(o); return strict(applyMoves(p.fn, [...l.filter(v => v[0] !== "a"), ...l.filter(v => v[0] === "a")]), g.fn); } };
}
const SOLVE = {
  6101(q, ex) { const m = get(/^y = ([\d.]+)\((.+)\)<sup>x<\/sup>$/, ex), b = num(m[2]), g = GROW(b); return { a: +m[1], b, g, envs: [], judge: words(o => (o[1] === "Growth" ? "grow" : "decay") === g && near(num(o[2]), b), /^(Growth|Decay), factor (.+)$/) }; },
  6102(q, ex) { const m = get(/^y = ([\d.]+)\(([\d.]+)\)<sup>t<\/sup>$/, ex), b = +m[2], g = GROW(b), pct = Math.round(Math.abs(b - 1) * 1e6) / 1e4; return { a: +m[1], b, g, pct, envs: [], judge: words(o => near(+o[1], pct) && (o[2] === "growth") === (g === "grow"), /^([\d.]+)% (growth|decay)$/) }; },
  6103(q, ex) { const m = get(new RegExp("^(up|down) (\\d+)% each " + UNIT + "$"), ex), b = pctF(m[1], m[2]); need(q === `What is the ${m[1] === "up" ? "growth" : "decay"} factor?`, "wording"); return { b, a: 100, g: GROW(b), pct: +m[2], envs: [], judge: exact(b) }; },
  6104(q, ex) { const g = get(/^Which function shows (growth|decay)\?$/, q)[1] === "growth" ? "grow" : "decay", read = o => { const m = get(/^y = ([\d.]+)\((.+)\)<sup>x<\/sup>$/, o); return [+m[1], num(m[2])]; }; return { pick: 1, read, g, envs: [], judge: o => GROW(read(o)[1]) === g }; },
  6111: readModel,
  6112(q, ex) { const Q = readModel(q, ex), v = Q.start * Math.pow(Q.f, Q.time), u = /\$/.test(q) ? "$" : get(/(followers|players|mg|minutes)/, q)[1]; need(near(v * 100, Math.round(v * 100)), "answer not exact"); if (u !== "$" && u !== "mg") need(near(v, Math.round(v)), "part of a " + u); return { ...Q, a: Q.start, b: Q.f, envs: [{ y: v, t: Q.time }], v, judge: o => { need(u === "$" ? /^\$[\d,.]+$/.test(o) : o.endsWith(" " + u), "unit in " + o); return near(N(o.replace(u, "")), v); } }; },
  6113(q, ex) { const m = get(/^y = ([\d.]+)\(([\d.]+)\)<sup>t<\/sup>$/, ex), per = get(new RegExp("after t " + UNIT + "s\\."), q)[1], b = +m[2], pct = Math.abs(b - 1) * 100; return { a: +m[1], b, g: GROW(b), per, pct, envs: [], judge: words(o => +o[1] === +m[1] && (o[2] === "up") === (b > 1) && near(+o[3], pct) && o[4] === per, new RegExp("^Starts at ([\\d.]+), (up|down) ([\\d.]+)% each " + UNIT + "$")) }; },
  6114(q, ex) {
    const W = { doubles: 2, triples: 3, "multiplied by 4": 4, "cut in half": 0.5 }, m = get(new RegExp("^Start (\\d+), (doubles|triples|multiplied by 4|cut in half) each " + UNIT + "$"), ex), f = W[m[2]];
    need(q.includes(m[2] + " every " + m[3]) && q.includes(`after t ${m[3]}s?`) && new RegExp("(has|gets|have|holds) " + m[1] + " ").test(q), "story and short line disagree"); return { ...model(+m[1], f, m[3]), a: +m[1], b: f };
  },
  6201: eq1, 6202: eq1, 6203: eq1,
  6204(q, ex) { const Q = equivTo(ex), j = Q.judge; Q.judge = o => { const r = j(o); if (r) need(!/<sup>−/.test(o), "still a minus exponent"); return r; }; return Q; },
  6211(q, ex) { const m = get(/^y = ([\d.]+)e<sup>(−?)([\d.]*)x<\/sup>$/, ex), r = (m[2] ? -1 : 1) * (m[3] || 1); return { a: +m[1], rate: r, g: r > 0 ? "grow" : "decay", envs: [], judge: words(o => (o[1] === "Growth") === r > 0 && N(o[2]) === +m[1], /^(Growth|Decay), starts at (−?[\d.]+)$/) }; },
  6212(q, ex) { const Q = SOLVE[6213](q, ex); Q.judge = o => near(num(rhs(o, "A")), Q.A); return Q; },
  6213(q, ex) {
    const m = get(/^P = (\d+), r = (\d+)%, t = (\d+)$/, ex), s = get(/^\$([\d,]+) earns (\d+)% a year, compounded continuously\. .* after (\d+) years?[.?]$/, q, "story");
    need(N(s[1]) === +m[1] && s[2] === m[2] && s[3] === m[3], "story and short line disagree"); const P = +m[1], r = m[2] / 100, t = +m[3], A = P * Math.exp(r * t);
    return { P, r, t, A, pct: +m[2], envs: [{ P, r, t, A }], judge: o => { need(/^\$[\d,]+\.\d\d$/.test(o), "not cents: " + o); return Math.abs(N(o) - A) <= 0.005 + 1e-9; } };
  },
  6214(q, ex) {
    const s = get(new RegExp("^Here y is (mg|grams|thousands) of [a-z ]+ after t " + UNIT + "s\\. Find y after (\\d+) \\2s\\.$"), q), t = +s[3], f = parse(rhs(ex, "y")), v = f({ t }), u = s[1] === "thousands" ? "thousand" : s[1];
    need(/ left /.test(q) === v < f({ t: 0 }), "story direction"); return { t, v, envs: [{ t, y: v }], judge: o => { need(o.endsWith(" " + u) && /^\d+\.\d /.test(o), "unit or tenths: " + o); return Math.abs(parseFloat(o) - v) <= 0.05 + 1e-9; } };
  },
  6301: (q, ex) => rewrite(ex, "log", "exp"), 6302: (q, ex) => rewrite(ex, "exp", "log"),
  6303(q, ex) { const x0 = solveX(ex), toLog = q === "Rewrite in log form."; need(toLog || q === "Rewrite in power form.", "wording"); need(toLog === /<sup>/.test(ex), "already in that form"); return { x0, hidden: 1, envs: [{ x: x0 }], ex, judge: o => near(solveX(o), x0, 1e-7) && toLog === /log|ln/.test(o) }; },
  6311: lq, 6312: lq, 6313: lq, 6314: lq, 6321: eq1, 6322: eq1, 6323: eq1, 6324: inverse, 6325: inverse,
  6401: asym, 6402: keyFacts, 6403: asym, 6404: keyFacts,
  6405(q, ex) { const g = graph(ex), y = g.fn({ x: 0 }); return { g, envs: [{ y }], judge: o => { const [p] = points(o); need(p, "point"); return p[0] === 0 && near(p[1], y); } }; },
  6411: describe, 6412: describe, 6413: describe,
  6414(q, ex) {
    const p = graph(ex); let m, list;
    if ((m = /^Move this graph (left|right) (\d+) and (up|down) (\d+)\. Write the new equation\.$/.exec(q))) list = moves(`${m[1]} ${m[2]}, ${m[3]} ${m[4]}`);
    else if ((m = /^Stretch this graph vertically by (\d+), then move it (\w+ \d+)\. Write the new equation\.$/.exec(q))) list = moves(`stretch × ${m[1]}, ${m[2]}`);
    else list = moves("flip over x-axis, " + get(/^Flip this graph over the x-axis, then move it (\w+ \d+)\. Write the new equation\.$/, q)[1]);
    const F = applyMoves(p.fn, list), target = { ...p }; list.forEach(([t, v]) => { if (t === "a") target.a *= v; else target[t] += v; }); need(strict(F, e => curve(target, e.x)), "moves");
    return { g: p, target, write: 1, envs: [], judge: o => strict(parse(rhs(o, "y")), F) };
  },
  6601: expEq, 6602: expEq, 6603: expEq, 6604: expEq, 6611: logDec, 6612: logDec, 6613: logDec, 6614: logDec,
  6701: tab, 6702: tab, 6703: tab, 6704: tab,
  6705(q, ex) {
    const k = get(/^This table is (exponential|linear|quadratic)\. What is the missing y\?$/, q)[1], { ys } = table(ex); need(ys.length === 4 && Number.isNaN(ys[3]) && ys.slice(0, 3).every(fin), "one gap at the end");
    const [a, b, c] = ys, v = k === "linear" ? 2 * c - b : k === "exponential" ? c * c / b : 3 * c - 3 * b + a;
    need(k === "linear" ? b - a === c - b : k === "exponential" ? near(b / a, c / b) : b - a !== c - b, "table is not " + k); return { ys: [a, b, c], k, v, jump: v - c, envs: [], judge: exact(v), d: [b - a, c - b], r: [b / a, c / b], s: [c - 2 * b + a] };
  },
  6711: tabPts, 6713: tabPts, 6712: pts, 6714: pts, 6715: pts, 6501: props, 6502: props, 6503: props, 6504: props,
  6505(q, ex) { const v = num(ex); return { v, equiv: ex, f: () => v, envs: [], judge: exact(v) }; },
  6621: logSolve, 6622: logSolve, 6623: logSolve, 6624: logSolve
};

/* ---------- one line of work ---------- */
const parts = s => s.split(/ [=≈] /), ends = s => { const p = parts(s); return [p[0], p[p.length - 1]]; };
const GEN = [{ x: 0.83, y: 1.91, a: 1.7, b: 2.6, t: 1.4 }, { x: 13.7, y: 17.3, a: 3.1, b: 0.7, t: 2.2 }];
const same2 = (a, b) => GEN.every(e => { const x = num(a, e), y = num(b, e); return (!fin(x) && !fin(y)) || near(x, y); });
function eqLine(s, envs, only) {   // every part equal for every env; with `only`, that letter must really matter
  const ps = parts(s); need(ps.length > 1, "not an equation: " + s); const E = envs.length ? envs : [{}];
  const moved = only && { ...E[0], [only]: E[0][only] + 0.77 };
  // powers can be tiny (125 to the −6), so lines with exponents are compared by ratio
  const holds = e => { const v = ps.map(p => num(p, e)); return v.every(fin) && v.every((a, i) => (near(a, v[0], 1e-7) && (!/<sup>/.test(s) || a * v[0] === 0 || Math.abs(a / v[0] - 1) < 1e-7)) || (/≈/.test(s) && i === v.length - 1 && Math.abs(a - v[0]) <= 0.0005 + 1e-9)); };
  for (const e of E) need(holds(e), "false line: " + s);
  if (only) need(!ps.every(p => tight(num(p, moved), num(ps[0], moved))), `line says nothing about ${only}: ${s}`);
  return true;
}
function readMark(m) { const r = get(/^([+−×]) ([\d./]+)$/, m, "mark"); return r[1] === "×" ? ["×", num(r[2])] : ["+", N(r[1] + r[2])]; }
const marksOk = (list, d, r) => list.map(readMark).every(([o, v], i, A) => { const t = o === "×" ? r : d; return A.length === t.length && near(v, t[i]); });
function describes(s, g) {   // "x + 4: left 4", "− 4: down 4", "−3 in front: flip over x-axis, stretch × 3"
  const [w, t] = s.split(": "), mv = moves(t); let m;
  if ((m = /^x ([+−]) (\d+)$/.exec(w))) return mv.length === 1 && mv[0][0] === "h" && mv[0][1] === g.h && g.h === -N(m[1] + m[2]);
  if ((m = /^([+−]) (\d+)$/.exec(w))) return mv.length === 1 && mv[0][0] === "k" && mv[0][1] === g.k && g.k === N(m[1] + m[2]);
  const a = w === "minus in front" ? -1 : N(get(/^(−?\d+) in front$/, w)[1]); return a === g.a && mv.every(v => v[0] === "a") && mv.reduce((p, v) => p * v[1], 1) === a;
}
const hiddenBase = ex => { const m = new RegExp("^(" + LOG + ") ").exec(ex); return m ? logBase(m[1]) : num(get(/^(.+?)(?:<sup>|[²³])/, ex)[1]); };
const hiddenVal = Q => { const [l, r] = Q.ex.split(" = "); return /log|ln/.test(l) ? num(l.replace(/^(log[₀-₉]*|ln) /, ""), Q.envs[0]) : num(r, Q.envs[0]); };
const logIn = Q => logBase(get(new RegExp(LOG), Q.equiv)[0]);
const baseOf = Q => Q.b ?? (Q.ex ? hiddenBase(Q.ex) : logIn(Q));
const expoOk = (Q, t) => Q.hidden ? near(num(t, Q.envs[0]), Math.log(hiddenVal(Q)) / Math.log(hiddenBase(Q.ex))) : near(num(t), Q.p);
function checkLine(s, i, last, Q, item) {
  let m;
  if (item) { if (i === last) return need(s === item.c, "last line is not the answer: " + s); if (i === 0 && s === item.ex) return; }
  if ((m = /^y: (.+)$/.exec(s))) { const v = m[1].split(", ").map(t => t === "?" ? NaN : num(t)), w = Q.ys || Q.pts.map(p => p[1]); return need(w.every((y, j) => y === v[j]) && (v.length === w.length || (Q.k && v.length === 4 && Number.isNaN(v[3]))), "list: " + s); }
  if (/^\((−?\d+), (−?\d+)\)(, \(|$)/.test(s)) return need(JSON.stringify(points(s)) === JSON.stringify(Q.pts), "points: " + s);
  if ((m = /^base = (.+)$/.exec(s))) return need(near(num(m[1]), baseOf(Q)), "false line: " + s);
  if ((m = /^exponent = (.+)$/.exec(s))) return need(Q.rate !== undefined ? near(num(m[1], { x: 1 }), Q.rate) : expoOk(Q, m[1]), "false line: " + s);
  if ((m = /^([\d./]+) is (above 1|between 0 and 1)$/.exec(s))) return need(GROW(num(m[1])) === (m[2] === "above 1" ? "grow" : "decay") && (Q.pick ? near(num(m[1]), Q.read(item.c)[1]) : near(num(m[1]), Q.b)), "false line: " + s);
  if ((m = /^Bases: (.+)$/.exec(s))) return need(JSON.stringify(m[1].split(", ").map(t => num(t))) === JSON.stringify(up([item.c, ...item.w].map(o => Q.read(o)[1]))), "false line: " + s);
  if ((m = /^Starts at ([\d.]+)$/.exec(s))) return need(+m[1] === Q.a, "false line: " + s);
  if ((m = /^factor = ([\d.]+)$/.exec(s))) return need(+m[1] === Q.b, "false line: " + s);
  if ((m = /^(\S+) to what power is (.+)\?$/.exec(s))) return need(near(num(m[1]), Q.b) && near(num(m[2]), Q.inside), "false line: " + s);
  if ((m = /^log base = (.+), power base = (.+)$/.exec(s))) return need(near(num(m[1]), logIn(Q)) && near(num(m[2]), num(get(/(\d+|e)<sup>/, Q.equiv)[1])), "false line: " + s);
  if ((m = /^(?:end:|asymptote y =) (−?\d+)$/.exec(s))) return need(N(m[1]) === Q.g.k, "false line: " + s);
  if ((m = /^(x [+−] \d+) > 0$/.exec(s))) return need(near(num(m[1], { x: Q.g.h }), 0), "false line: " + s);
  if (/^\S+ [<≤] x [<≤] \S+$/.test(s)) return need(interval(s, "x") === Q.D, "false line: " + s);
  if (/^\S+ [<≤] y [<≤] \S+$/.test(s)) return need(interval(s, "y") === Q.R, "false line: " + s);
  if (/^(x [+−] \d+|[+−] \d+|−?\d+ in front|minus in front): /.test(s)) return need(describes(s, Q.target), "false line: " + s);
  if ((m = /^(.+): (the same|not the same)$/.exec(s))) { const l = m[1].split(", "); return need(marksOk(l, l.length < Q.d.length ? Q.s : Q.d, Q.r) && allNear(l.map(t => readMark(t)[1])) === (m[2] === "the same"), "false line: " + s); }
  if (/^[+−×] \S+, [+−×] \S+$/.test(s)) return need(marksOk(s.split(", "), Q.d, Q.r), "false line: " + s);
  if ((m = /^next jump: (.+)$/.exec(s))) return need(near(readMark(m[1])[1], Q.jump), "false line: " + s);
  if ((m = /^(\(x.*\)\(x.*\)) = 0: x = (−?\d+) or (−?\d+)$/.exec(s))) { const r = [N(m[2]), N(m[3])]; return need(r.every(x => near(num(m[1], { x }), 0)) && setEq(r, Q.cand), "false line: " + s); }
  if (/^\d+(, \d+)+$/.test(s)) { const v = s.split(", ").map(Number); return need(v[0] === Q.a && ratios(v).every(r => near(r, Q.b)), "false line: " + s); }
  if (Q.write) return need(/^y = /.test(s), "cannot read line: " + s);   // each step's picture pins the line (see graph)
  if (/ [=≈] /.test(s)) {
    if (Q.fn && /x/.test(s)) return need(Q.judge(s), "false line: " + s);
    if (Q.inv) return eqLine(s, i ? Q.envs : Q.first, "x");
    if (Q.equiv && /x/.test(s)) return need(parts(s).every(p => same(parse(p), parse(parts(s)[0]))), "false line: " + s);
    if (Q.cand) return eqLine(s, i ? Q.envs : Q.xs.map(x => ({ x })), /x/.test(s) ? "x" : null);
    return eqLine(s.replace("<sup>rt</sup>", "<sup>r · t</sup>"), Q.envs, Q.x0 !== undefined && /x/.test(s) ? "x" : null);
  }
  if (Q.equiv) return need(same(parse(s), Q.f, "x", Q.P || XS), "not equal to the question: " + s);
  throw new Error("cannot read line: " + s);
}

/* ---------- both sides, captions, reasons ---------- */
function bothSides(L, R, op, L2, R2) {
  let n = 0; const m = op === "√" ? null : get(/^([+−÷]) (.+)$/, op, "operation");
  for (const e of GEN) {
    const t = m && num(m[2], e), f = v => !m ? Math.sqrt(v) : m[1] === "+" ? v + t : m[1] === "−" ? v - t : v / t, l = f(num(L, e)), r = f(num(R, e)), a = num(L2, e), b = num(R2, e);
    if (![l, r, a, b].every(fin)) continue; n++; need((near(l, a) && near(r, b)) || (near(l, b) && near(r, a)), `"${op}" on both sides of ${L} = ${R} is not ${L2} = ${R2}`);
  }
  return need(n, `could not test ${L} ${op}`);
}
const step = (op, c) => bothSides(...ends(c.prev), op, ...ends(c.cur));
const T = () => true, ok = list => [new RegExp("^(?:" + list + ")$"), T];
const powerOf = (n, b) => near(Math.log(n) / Math.log(b), Math.round(Math.log(n) / Math.log(b)));
function badX(Q, x, ex) { need(Q.cand.some(v => near(v, x)) && !Q.xs.some(v => near(v, x)), "not the dropped x: " + x); const ins = [...ex.matchAll(/(?:log[₀-₉]*|ln) (x|\(.+?\))/g)].map(m => num(m[1], { x })); return need(ins.some(v => v < 0), `no inside is negative at ${x}`); }
const xLine = (s, Q) => eqLine(s, Q.envs, "x");
// [sentence, is it true here?]  Sentences that name no numbers were read by hand; the test pins WHEN they may appear.
const SAY = [
  ok("Look at the base only|The base has the exponent on it|The percent is the distance from 1|Skip a|Look at the base b only|List the four bases|This function has that base|The base is the factor|Move the dot two places right"),
  [/^Above 1: it grows$|^Above 1, so growth$/, (m, Q) => Q.g === "grow"], [/^Between 0 and 1: it decays$|^Below 1, so decay$/, (m, Q) => Q.g === "decay"],
  [/^([\d./]+) is (above 1|between 0 and 1)(?:, so it (grows|decays))?$/, (m, Q, c) => { const g = GROW(num(m[1])); return g === (m[2] === "above 1" ? "grow" : "decay") && (!m[3] || m[3].startsWith(g)) && near(num(m[1]), Q.pick ? Q.read(c.item.c)[1] : Q.b) && Q.g === g; }],
  [/^The percent is the distance from 1: (.+?)(?:, so ([\d.]+)%)?$/, (m, Q) => eqLine(m[1], []) && near(num(parts(m[1]).at(-1)) * 100, Q.pct) && (!m[2] || near(+m[2], Q.pct))],
  ok("The factor is 1, plus or minus the percent|Write the percent as a decimal|Each time, multiply by this factor|Find the start and the percent|Find the start, the percent and the time|Start in front, factor gets the exponent|Start in front, time is the exponent|Write the answer with its unit|Start in front|Two looks: the front, then the base|The number in front is the start|The front is the start|Put the start and the percent together|Find the start and the factor|The word tells you what to multiply by"),
  [/^Down: (take it|take) away from 1$/, (m, Q) => (Q.b ?? Q.f) < 1], [/^Up: (add it|add) to 1$/, (m, Q) => (Q.b ?? Q.f) > 1],
  [/^Down: take (\d+)% away from 1$/, (m, Q) => Q.f < 1 && +m[1] === Q.pct], [/^Up: add (\d+)% to 1$/, (m, Q) => Q.f > 1 && +m[1] === Q.pct],
  [/^(?:The factor is )?(1 [+−] [\d.]+) = ([\d.]+)$/, (m, Q) => near(num(m[1]), +m[2]) && near(+m[2], Q.b ?? Q.f)],
  [/^Multiply by the factor (\d+) times$/, (m, Q) => +m[1] === Q.time], [/^Multiply by ([\d.]+) once for each (\w+): (.+)$/, (m, Q) => +m[1] === Q.f && m[2] === Q.per && eqLine(m[3], []) && near(num(parts(m[3])[1]), Q.v)],
  [/^Cut in half means multiply by 0\.5$|^Half means the factor is 0\.5, and it gets the exponent$/, (m, Q) => Q.f === 0.5], [/^The factor is (\d+), and it gets the exponent$/, (m, Q) => +m[1] === Q.f],
  ok("Treat e like any letter|Multiply the plain numbers|Multiplying: add the exponents|Put it back on e|Divide the plain numbers|Dividing: subtract the exponents|The outside power hits everything inside|The plain number gets the power|Power on a power: multiply the exponents|Look for the minus exponent|Minus exponent: e moves to the bottom|Only e has the minus exponent, so only e moves to the bottom"),
  [/^(Multiplying|Dividing) with the same letter e: (add|subtract) the exponents$/, (m, Q) => /\/\(/.test(Q.equiv) === (m[1] === "Dividing") && (m[2] === "subtract") === (m[1] === "Dividing")],
  [/^(−?[\dx]+ [+−] (?:\(−[\dx]+\)|[\dx]+) = −?[\dx]+)$/, m => same2(...parts(m[1]))],
  [/^The (\d+) gets the power too$/, (m, Q) => Q.equiv.startsWith("(" + m[1] + "e")], [/^The (\d+) has no minus, so it stays$/, (m, Q) => Q.equiv.startsWith(m[1] + "e")],
  ok("Two looks: the exponent's sign, then the front|Put the two looks together|The front number is the start|Read the start, the rate and the time|Put in P, r and t|Multiply the exponent first|Type it in the calculator, round to (?:cents|tenths|3 places)|Find t in the exponent|Put the time in for t"),
  [/^No minus in the exponent: (it grows|growth)$/, (m, Q) => Q.rate > 0], [/^Minus in the exponent: (it decays|decay)$/, (m, Q) => Q.rate < 0],
  [/^Continuously means (use base e|A = Pe<sup>rt<\/sup>|base e: A = Pe<sup>rt<\/sup>(, with the percent as a decimal)?)$/, (m, Q) => Q.P > 0],
  [/^The exponent is (.+ · (\d+) = .+)$/, (m, Q) => eqLine(m[1], []) && +m[2] === Q.t], [/^Put in t = (\d+)$/, (m, Q) => +m[1] === Q.t],
  ok("Find the base, then the exponent|The small number is the base|It stays|The log IS the exponent|The exponent IS the log|Base to the exponent makes the inside|The base stays the base|Log of the result equals the exponent|A log asks for an exponent|Read the log as a question|Power on top, root on the bottom"),
  [/^1 over means a minus exponent$/, (m, Q) => Q.inside < 1], [/^No small number means base 10$|^Base 10 means write plain log$/, (m, Q) => near(baseOf(Q), 10)], [/^ln is just log with base e$|^Base e means write ln$/, (m, Q) => near(baseOf(Q), Math.E)],
  [/^Count the (\d+)s you multiply$/, (m, Q) => near(+m[1], Q.b)], [/^Ask: (\S+) to what power is (.+)\?$/, (m, Q) => near(num(m[1]), Q.b) && near(num(m[2]), Q.inside)],
  [/^((?:\d+|e)(?:<sup>[^<]+<\/sup>|[²³]) = [\de/]+)$/, (m, Q) => eqLine(m[1], []) && near(num(parts(m[1])[1]), Q.inside)], [/^(1 over means a minus exponent|Any base to the [01] is (?:1|itself)|A root is a fraction exponent): (.+)$/, (m, Q) => eqLine(m[2], []) && near(num(parts(m[2])[1]), Q.inside)],
  [/^Skip the 1 over: what power makes (\d+)\?$/, (m, Q) => near(1 / Q.inside, +m[1])], [/^Any base to the 1 is itself$/, (m, Q) => near(Q.b, Q.inside)], [/^Any base to the 0 is 1$/, (m, Q) => near(1, Q.inside)],
  [/^The (square|cube) root of (\d+) is (\d+)$/, m => (+m[3]) ** (m[1] === "square" ? 2 : 3) === +m[2]],
  ok("Look at the two bases|Same base: they undo each other|They cancel|Keep what is left|Make the bases match first|Swap x and y|Write y first|Log form: the base stays the base|Power form: the base stays the base"),
  [/^Same base (\S+), so the log and the power undo each other$/, (m, Q) => near(num(m[1]), logIn(Q))], [/^(.+) = (.+), so the bases match and undo each other$/, m => near(num(m[1]), num(m[2]))],
  [/^The inverse of a power is a log( with the same base)?$/, (m, Q) => Q.isExp], [/^The inverse of a log is a power( with the same base)?$/, (m, Q) => !Q.isExp], [/^(Undo|Then undo) the ([+−] \d+)( first)?$/, (m, Q) => Q.shift === m[2]],
  [/^(?:Inside is opposite: )?(add|subtract) (\S+) (?:to|from) both sides$/i, (m, Q, c) => step((/add/i.test(m[1]) ? "+ " : "− ") + m[2], c)], [/^Divide both sides by (\S+)$/, (m, Q, c) => step("÷ " + m[1], c)], [/^Square root both sides; b is positive$/, (m, Q, c) => step("√", c)], [/^Multiply out, subtract (\d+) from both sides$/, (m, Q, c) => step("− " + m[1], c)],
  ok("Exponential graph: look at the number at the end|The graph flattens out at that height|Look at three things: shape, end, front|An exponent takes any x|Any x works|Domain and range together|Look inside the bracket first|A log graph reaches every y|A log reaches every y|A log needs a positive inside|The asymptote is where the inside is 0|On the y-axis, x is 0|Put 0 in for x|Put in x = 0|Any number to the power 0 is 1|Work out the number|Write the point: x is 0|Log graph: look inside the bracket"),
  [/^(?:The number at the end is|Look at the number at the end:|The graph flattens out along y =|The number at the end is the asymptote, y =) (−?\d+)$/, (m, Q) => Q.g.k === N(m[1])],
  [/^No number at the end means (0|the asymptote is y = 0)$/, (m, Q) => Q.g.k === 0], [/^Minus in front: below (it|the asymptote)$/, (m, Q) => Q.g.a < 0], [/^No minus in front: above (it|the asymptote)$/, (m, Q) => Q.g.a > 0],
  [/^Look inside the bracket: (x [+−] \d+)$/, (m, Q) => near(num(m[1], { x: Q.g.h }), 0)], [/^(?:It is 0 when x =|Inside is opposite: x is above|A log needs a positive inside, so x is above) (−?\d+)$/, (m, Q) => N(m[1]) === Q.g.h], [/^Any number to the power 0 is 1, so (y = .+)$/, (m, Q) => eqLine(m[1], Q.envs)],
  ok("Compare it with the parent graph|Put the moves together|The parent graph we start with|Inside is opposite, the end is as it looks"),
  [/^Inside is opposite: ([+−]) (\d+) goes (left|right)$/, (m, Q) => Q.target.h === -N(m[1] + m[2]) && (m[3] === "right") === Q.target.h > 0], [/^The end is as it looks: ([+−]) (\d+) goes (up|down)$/, (m, Q) => Q.target.k === N(m[1] + m[2]) && (m[3] === "up") === Q.target.k > 0],
  [/^The number in front stretches it$|^Inside is opposite, the end is as it looks, the front stretches$/, (m, Q) => Q.target.a > 1], [/^A minus in front flips it$|^Inside is opposite, the end is as it looks, the front flips$|^Flip: put a minus in front$/, (m, Q) => Q.target.a === -1], [/^Minus in front flips it; the size stretches it$|^Inside is opposite, the end is as it looks, the front flips and stretches$/, (m, Q) => Q.target.a < -1],
  [/^(Left|Right) (\d+) goes inside as the opposite: ([+−]) (\d+)$/, (m, Q) => m[2] === m[4] && Q.target.h === -N(m[3] + m[4]) && (m[3] === "+") === (m[1] === "Left")], [/^(Up|Down) (\d+) goes at the end as it looks$/, (m, Q) => Q.target.k === (m[1] === "Up" ? +m[2] : -m[2])], [/^Stretch: put (\d+) in front$/, (m, Q) => Q.target.a === +m[1]],
  ok("Same base, so the exponents are equal|Power of a power: multiply the exponents|Move it up: the exponent turns negative|The power is already alone|Get the power alone first|Write it as a log: the exponent goes alone"),
  [/^(?:Look for one small base:|Write both sides with base) (\d+)$/, (m, Q, c) => [2, 3, 5, 10].includes(+m[1]) && [...c.ex.replace(/<sup>.*?<\/sup>/g, " ").matchAll(/\d+/g)].every(n => powerOf(+n[0], +m[1]))],
  [/^Write (\d+)(?: and (\d+))? with base (\d+)$/, m => [m[1], m[2]].filter(Boolean).every(n => powerOf(+n, +m[3]))], [/^1\/(\d+) is (\d+) with a negative exponent$/, m => m[1] === m[2]],
  [/^(?:Same base, so|The power is alone, so|Get the (?:power|log) alone:|Then|The base stays:|Plus becomes times:) ([^ln]*x.* = .+)$/, (m, Q) => xLine(m[1], Q)], [/^(?:The power is alone, so|Get the log alone:|Then) (.*x.* = .+)$/, (m, Q) => xLine(m[1], Q)],
  [/^(x goes up by 1, so compare neighbor y's|Look for the same [+×] each time|Subtract again: look for the same second difference|Find the [+×] between neighbors)$/, T],
  [/^Same \+ each time = linear$/, (m, Q) => Q.kind === "Linear"], [/^Same × each time = exponential$/, (m, Q) => Q.kind === "Exponential"], [/^Same second difference = quadratic$|^That is quadratic$/, (m, Q) => Q.kind === "Quadratic"],
  [/^The y's do not add or multiply by the same, but the second difference is always (−?\d+)$/, (m, Q) => Q.kind === "Quadratic" && Q.s.every(v => v === N(m[1]))],
  [/^(Exponential|Linear|Quadratic) means same (× each time|\+ each time|second difference)$/, (m, Q) => Q.k === m[1].toLowerCase() && { E: "×", L: "+", Q: "s" }[m[1][0]] === m[2][0]],
  [/^The jumps change by (−?\d+) each time$/, (m, Q) => Q.k === "quadratic" && N(m[1]) === Q.s[0]],
  [/^Multiply the last y by (.+)$/, (m, Q) => Q.k === "exponential" && near(num(m[1]), Q.r[0])], [/^(Add|Subtract) (\d+) (?:to|from) the last y$/, (m, Q) => near(Q.jump, m[1] === "Add" ? +m[2] : -m[2])],
  [/^Same [×+] each time: (.+ = .+)$/, (m, Q) => eqLine(m[1], []) && near(num(parts(m[1])[1]), Q.v)], [/^Same second difference, so the next jump is (.+): (−?\d+)$/, (m, Q) => near(readMark(m[1])[1], Q.jump) && N(m[2]) === Q.v],
  ok("Find a and b from the (?:table|points)|a is y at x = 0|b is the times number|Put a and b into the function|Put in the other point|Divide the y's to get b²|Go back one step to x = 0: divide"), [/^The table starts at x = 1, not 0$/, (m, Q) => Q.pts[0][0] === 1], [/^x goes up 2, so y is multiplied twice$/, (m, Q) => Q.pts[1][0] - Q.pts[0][0] === 2],
  [/^(?:a is y at x = 0, so a =|One step back to x = 0 gives a =) (.+)$/, (m, Q) => near(num(m[1]), Q.a)], [/^b is the times number, so b = (.+)$/, (m, Q) => near(num(m[1]), Q.b)], [/^Two steps multiply by b² = (.+), so b = (.+)$/, (m, Q) => near(num(m[1]), Q.b ** 2) && near(num(m[2]), Q.b)],
  ok("The exponent comes to the front|Look for a number in front first|The number in front goes back up|The number in front goes back up as an exponent|Work out the inside|Same base, so make one log"),
  [/^(Times becomes plus|Divide becomes minus|Plus becomes times|Minus becomes divide)$/, (m, Q) => (countLogs(Q.equiv) === 1) === /^(Times|Divide)/.test(m[1]) && (m[1][0] === "T" ? !/\/\d/.test(Q.equiv) : m[1][0] === "D" ? /\/\d/.test(Q.equiv) : m[1][0] === "P" ? / \+ /.test(Q.equiv) : / − /.test(Q.equiv))],
  [/^Look inside: (.+) (times|divided by) (.+)$/, (m, Q) => same(parse(`(${m[1]}) ${m[2] === "times" ? "·" : "÷"} (${m[3]})`), parse(Q.equiv.replace(/^(log[₀-₉]*|ln) /, "")), "x", POS)],
  [/^Work out ((?:log[₀-₉]*|ln) \d+): (\d+) to what power\?$/, m => near(hiddenBase(m[1]), +m[2]) && near(num(m[1]), Math.round(num(m[1])))], [/^(?:Times becomes plus|Divide becomes minus): (.+)$/, (m, Q) => same(parse(m[1]), Q.f, "x", POS)], [/^(?:Plus becomes times|Minus becomes divide): (log.+|ln.+)$/, (m, Q) => eqLine(m[1], []) && near(num(parts(m[1])[1]), Q.v)], [/^And ((?:log|ln).+ = \d+)$/, m => eqLine(m[1], [])],
  [/^Then the exponent (\d+) comes to the front of (.+)$/, (m, Q) => Q.equiv.replace("²", "<sup>2</sup>").replace("³", "<sup>3</sup>").includes("x<sup>" + m[1] + "</sup>") && Q.equiv.startsWith(m[2].slice(0, -1))],
  ok("One log: look at its base|Write it as a power: the base stays|Get the log alone first|Same log on both sides|Same log, so the insides are equal|Two logs added: make one log|Plus becomes times inside"),
  [/^Check: a log needs a positive inside$/, (m, Q) => Q.xs.length > 0], [/^Check: (−?\d+) makes (?:an|the) inside negative$/, (m, Q, c) => badX(Q, N(m[1]), c.ex)], [/^The inside is (\d+), (?:so it is allowed|which is positive)$/, (m, Q) => near(Q.inside, +m[1]) && Q.xs.length === 1],
  [/^The insides are equal, so x = (.+)$/, (m, Q) => near(num(m[1]), Q.cand[0])], [/^But the inside is (−\d+), and a log needs a positive inside$/, (m, Q) => near(Q.inside, N(m[1])) && !Q.xs.length],
  [/^Multiply to (−?\d+), add to (−?\d+), flip signs$/, (m, Q) => near(N(m[1]), Q.cand[0] * Q.cand[1]) && near(N(m[2]), -Q.cand[0] - Q.cand[1])], [/^That gives (−?\d+) and (−?\d+), but (−?\d+) makes an inside negative$/, (m, Q, c) => setEq([N(m[1]), N(m[2])], Q.cand) && badX(Q, N(m[3]), c.ex)]
];
const cut = s => s.replace(/\.$/, "").split(/(?<=[^A-Z])\. (?=[A-Z]|[−\d]|a is|b is|x is|e )/).flatMap(t => t.split(/(?<=\?) (?=\S)/));
function say(text, Q, c) {
  const one = t => { const h = SAY.filter(([re]) => re.test(t)); if (!h.length) return false; need(h.some(([re, f]) => f(re.exec(t), Q, c)), "not true here: " + t); return true; };
  for (const t of cut(text)) need(one(t), "cannot read sentence: " + t);
}

/* ---------- pictures ---------- */
function rowOk([l, r], Q, item) {
  let m;
  if (/^(log |power )?base$/.test(l)) return Q.pick ? [item.c, ...item.w].some(o => near(Q.read(o)[1], num(r))) : near(num(r), baseOf(Q));
  if (l === "exponent") return expoOk(Q, r);
  if (l.includes("?")) return near(num(l.replace("?", "x"), { x: Q.v }), num(r));
  if ((m = /^about ([\d.]+)$/.exec(r))) return Math.abs(num(l) - m[1]) <= 0.5 * 10 ** -(m[1].split(".")[1] || "").length + 1e-9;
  if ((m = /^([\d.]+)…$/.exec(r))) { const p = 10 ** m[1].split(".")[1].length; return Math.floor(num(l) * p + 1e-9) === Math.round(m[1] * p); }
  return /[xyb]/.test(l + r) ? same(parse(l), parse(r)) : near(num(l), num(r));
}
const V = {
  calc: (v, Q, c) => v.rows.every(r => need(rowOk(r, Q, c.item), "picture row " + r.join(" = "))),
  grow(v, Q, c) { const m = readMark(v.m)[1], a = v.vals.map(t => num(t)), Z = Q.pick ? Q.read(c.item.c) : [Q.a ?? Q.start, Q.b ?? Q.f]; return near(m, Z[1]) && near(a[0], Z[0]) && ratios(a).every(r => near(r, m)) && v.xs.every((x, i) => +x === i) && v.xs.length === a.length; },
  pct: (v, Q) => near(v.r, Q.pct) && near(num(v.out), pctF(v.up ? "up" : "down", v.r)) && near(num(v.out), Q.b ?? Q.f),
  plug(v, Q, c) {
    const s = v.parts.map(p => p.to ?? p.s).join("").replace(/\^\((.*)\)$/, "<sup>$1</sup>").replace(/\)\^(\d)$/, ")<sup>$1</sup>"), bare = t => t.replace(/<\/?sup>/g, "").replace(/^\((.*)\)$/, "$1");
    v.parts.filter(p => p.to).forEach(p => need(v.key.some(([k, val]) => k === p.s && val === bare(p.to)), "plug key " + p.s)); const [a, b] = parts(s), [a2, b2] = parts(c.cur); return a === a2 && same2(b, b2);
  },
  both(v, Q, c) {
    const [pl, pr] = ends(c.prev), [cl, cr] = ends(c.cur); need((same2(pl, v.l) && same2(pr, v.r)) || (same2(pr, v.l) && same2(pl, v.r)), "picture does not start from the line above"); need((same2(cl, v.l2) && same2(cr, v.r2)) || (same2(cr, v.l2) && same2(cl, v.r2)), "picture does not end at this line");
    if (/^undo /.test(v.op)) { const f = v.op.slice(5); return v.l === `${f} (${v.l2})` && v.r === `${f} (${v.r2})`; } return bothSides(v.l, v.r, v.op, v.l2, v.r2);
  },
  flip: v => { const a = parse(v.from), s = parse(v.stay), d = parse(v.move); return same(a, e => s(e) / d(e)) && same(a, parse(v.out)); },
  loop: (v, Q) => (Q.envs.length ? Q.envs : [{}]).every(e => near(Math.pow(num(v.b), num(v.p, e)), num(v.v, e), 1e-7)) && (v.to === "log" || v.to === "exp"),
  fexp: v => near(Math.pow(+v.base, v.p / v.r), +v.ans) && near(Math.pow(+v.root, +v.r), +v.base) && !v.neg,
  swap: (v, Q, c) => v.from.join("") === c.item.ex && v.to.join("") === c.cur && v.from.length === v.to.length,
  undo(v, Q) { const lg = t => /^(log|ln)/.test(t), base = t => lg(t) ? logBase(t) : num(t); return lg(v.f) !== lg(v.g) && near(base(v.f), base(v.g)) && v.x === v.out && same(parse(v.out), Q.f); },
  graph(v, Q, c) {
    const g = { ...v, b: v.b === "e" ? Math.E : v.b }; need(g.asym === 1 && v.pts.length, "no points"); v.pts.forEach(([x, y]) => need(near(curve(g, x), y), `point (${x}, ${y}) is not on the curve`));
    if (Q.fn) return same(e => curve(g, e.x), Q.fn);
    const Z = Q.target || Q.g, all = g.a === Z.a && g.h === Z.h && g.k === Z.k; need(g.f === Z.f && near(g.b, Z.b), "wrong curve"); if (!Q.target) return all;
    if (v.from) { need(JSON.stringify(v.from) === JSON.stringify(c.st.g || [1, 0, 0]), "does not start at the step before"); need((v.from[0] !== g.a) + (v.from[1] !== g.h) + (v.from[2] !== g.k) === 1, "not one move"); }
    need([[g.a, Z.a, 1], [g.h, Z.h, 0], [g.k, Z.k, 0]].every(([n, t, z]) => n === t || n === z), "not on the way to the answer"); if (Q.write) need(strict(e => curve(g, e.x), parse(rhs(c.cur, "y"))), "picture is not this line: " + c.cur);
    c.st.g = [g.a, g.h, g.k]; return !c.last || all;
  },
  bases: (v, Q) => v.out === `${v.l} = ${v.r}` && xLine(v.out, Q) && [2, 3, 5, 10].includes(+v.b),
  arrows: v => v.out.length === v.a.length * v.b.length && v.out.every((o, i) => same2(o, `${v.a[Math.floor(i / v.b.length)]} · (${v.b[i % v.b.length]})`)),
  table(v, Q) {
    const ys = v.ys.map(t => num(t)), W = Q.ys || Q.pts.map(p => p[1]), d = diffs(ys), r = ratios(ys), s = diffs(d); need(ys.length === W.length && ys.every((y, i) => y === W[i]) && v.xs.length === ys.length, "table values");
    need(marksOk(v.marks, d, r) && (v.kind === "ratio") === (v.marks[0][0] === "×"), "marks"); if (v.kind === "diff2") need(marksOk(v.marks2, s, []), "second marks");
    const same1 = allNear(v.kind === "diff" ? d : v.kind === "ratio" ? r : s), t = v.kind === "diff" ? "+" : "×"; if (v.kind === "diff2") return s.length > 1 ? same1 && v.say === "same second difference" : N(get(/^second difference (−?\d+)$/, v.say)[1]) === s[0];
    return v.say === (same1 ? `same ${t} each time` : `not the same ${t}`);
  },
  logs: v => ["+", "−"].includes(v.op) && same(parse(v.one), e => parse(v.parts[0])(e) + (v.op === "+" ? 1 : -1) * parse(v.parts[1])(e), "x", [27.9, 39.7, 52.1, 91.3]),
  drop: v => same(parse(v.from), parse(v.out)) && (v.up ? v.from : v.out).startsWith(v.p + " "),
  x: (v, Q) => near(N(v.l) * N(v.r), N(v.top)) && near(N(v.l) + N(v.r), N(v.bot)) && setEq([-N(v.l), -N(v.r)], Q.cand) && N(v.top) === -Q.c && N(v.bot) === Q.sum,
  check(v, Q) {
    need(setEq(v.rows.map(r => num(r.x)), Q.cand), "check rows"); const good = r => Q.xs.some(x => near(x, num(r.x)));
    return v.rows.every(r => { if (r.ok) return good(r) && eqLine(r.l + " = " + r.r, []); const ins = r.l.split(" = ").map(t => num(get(/^(?:log[₀-₉]*|ln) (\(.+\))$/, t)[1])); return !good(r) && r.r === "not real" && ins.every(z => z <= 0 && near(z, ins[0])); });
  }
};

/* ---------- lightning: statement -> true or false ---------- */
const fnTrue = (l, r) => same(parse(l), parse(r), "x", POS), list4 = s => pattern(s.split(", ").map(Number));
const LT = [
  [/^y = [\d.]+\((.+)\)<sup>x<\/sup> (grows|decays|shows growth|shows decay)$/, m => (GROW(num(m[1])) === "grow") === /gro/.test(m[2])],
  [/^Factor ([\d.]+) means ([\d.]+)% (growth|decay)$/, m => near(pctF(m[3], m[2]), +m[1])], [/^(Up|Down) (\d+)% means multiply by ([\d.]+)$/, m => near(pctF(m[1], m[2]), +m[3])],
  [/^(y = .+) starts at (.+)$/, m => near(num(rhs(m[1], "y"), { x: 0 }), N(m[2]))],
  [/^Start (\d+), (up|down) (\d+)%: (y = .+)$/, m => funcT(e => m[1] * pctF(m[2], m[3]) ** e.t)(m[4])], [/^Start (\d+), (doubles|triples): (y = .+)$/, m => funcT(e => m[1] * (m[2] === "doubles" ? 2 : 3) ** e.t)(m[3])],
  [/^Start (\d+), (up|down) (\d+)% twice gives (\d+)$/, m => near(m[1] * pctF(m[2], m[3]) ** 2, +m[4])],
  [/^e is about ([\d.]+)$/, m => Math.abs(Math.E - m[1]) < 0.0005], [/^y = [\d.]+e<sup>(−?)[\d.]*x<\/sup> (grows|decays)$/, m => (m[1] === "") === (m[2] === "grows")],
  [/^In A = Pe<sup>rt<\/sup>, (\d+)% goes in as ([\d.]+)$/, m => near(m[1] / 100, +m[2])], [/^\$(\d+) at (\d+)% continuously, (\d+) years: (.+)$/, m => near(num(m[4]), m[1] * Math.exp(m[2] * m[3] / 100))],
  [/^(?:Compounded continuously means use|ln means log with) base (e|10)$/, m => m[1] === "e"],
  [/^((?:log|ln|\d).* = .+) means (.+ = .+)$/, m => { if (/x/.test(m[1])) return near(solveX(m[1]), solveX(m[2]), 1e-7); const a = readForm(m[1]).t, b = readForm(m[2]).t; need(formTrue(a), "premise false: " + m[1]); return a.every((v, i) => near(v, b[i])); }],
  [/^In ((?:log[₀-₉]*|ln) \d+), the base is (.+)$/, m => near(hiddenBase(m[1]), num(m[2]))], [/^The inverse of (y = .+) is (y = .+)$/, m => inverse("", m[1]).judge(m[2])],
  [/^The asymptote of (y = .+) is ([xy] = −?\d+)$/, m => asym("", m[1]).judge(m[2])], [/^The graph of (y = .+) is (above|below) y = (−?\d+)$/, m => { const g = graph(m[1]); return [-3, 0, 2, 9].every(x => curve(g, x) > N(m[3]) === (m[2] === "above")); }],
  [/^x = (−?\d+) is (?:in the domain of y =|allowed in) (.+)$/, m => fin(num(m[2], { x: N(m[1]) }))], [/^(y = .+) crosses the y-axis at (−?\d+)$/, m => near(num(rhs(m[1], "y"), { x: 0 }), N(m[2]))],
  [/^An? (exponential|log) graph has domain −∞ < x < ∞$/, m => m[1] === "exponential"], [/^The asymptote of a log graph is a line ([xy]) = number$/, m => m[1] === "x"],
  [/^(y = .+) moves ((?:left|right|up|down) \d+)$/, m => { const g = graph(m[1]); need(g.a === 1, "front"); return strict(applyMoves(e => curve({ ...g, h: 0, k: 0 }, e.x), moves(m[2])), g.fn); }],
  [/^(y = .+) is flipped over the x-axis$/, m => graph(m[1]).a < 0], [/^y = (.+) is (\S+) (moved up|stretched by) (\d+)$/, m => fnTrue(m[1], m[3] === "moved up" ? m[2] + " + " + m[4] : m[4] + " · " + m[2])],
  [/^If (.*x.* = .+), then x = (.+)$/, m => inEq(m[1], num(m[2]))], [/^(\d+) and (\d+) can be written with the same whole-number base$/, m => [2, 3, 5, 6, 7, 10].some(b => powerOf(+m[1], b) && powerOf(+m[2], b))],
  [/^In (\d+) · 2<sup>x<\/sup> = (\d+), the easiest first step is: (.+)$/, m => m[3] === `divide both sides by ${m[1]}` ? true : m[3] === `take the log of ${m[2]}` ? false : need(false, m[3])],
  [/^From (\d+)x = ln \d+, the next step is: (divide|multiply) by (\d+)$/, m => m[2] === "divide" && m[1] === m[3]], [/^(log[₀-₉]* \d+) is between (\d+) and (\d+)$/, m => num(m[1]) > +m[2] && num(m[1]) < +m[3]],
  [/^(\d+(?:, \d+){3}) is (linear|exponential|quadratic)$/, m => list4(m[1]).kind.toLowerCase() === m[2]], [/^(\d+(?:, \d+){3}) is × (\d+) each time$/, m => list4(m[1]).r.every(r => near(r, +m[2]))],
  [/^Same × each time means (.+)$/, m => m[1] === "exponential"], [/^Same second difference means (.+)$/, m => m[1] === "quadratic"], [/^Linear: (.+), then (\d+)$/, m => { const v = m[1].split(", ").map(Number); need(allNear(diffs(v)), "not linear"); return 2 * v.at(-1) - v.at(-2) === +m[2]; }],
  [/^In (y = .+), y at x = 0 is (\d+)$/, m => near(num(rhs(m[1], "y"), { x: 0 }), +m[2])], [/^In (y = \d.+), y is multiplied by (\d+) each time$/, m => { const f = parse(rhs(m[1], "y")); return near(f({ x: 1 }) / f({ x: 0 }), +m[2]); }],
  [/^(y = .+) goes through \((\d+), (\d+)\)$/, m => near(num(rhs(m[1], "y"), { x: +m[2] }), +m[3])], [/^Through (\(.+\)) and (\(.+\)): b = (\d+)$/, m => near(through(points(m[1] + m[2])).b, +m[3])], [/^If b = (\d+) and y = (\d+) at x = 1, then a = (\d+)$/, m => near(m[2] / m[1], +m[3])], [/^In y = ab<sup>x<\/sup>, if b² = (\d+), then b = (\d+)$/, m => near(Math.sqrt(+m[1]), +m[2])],
  [/^A log needs a positive inside$|^A negative x is fine if the inside is positive$/, T], [/^The inside of a log can be negative$|^A negative x is never allowed in a log equation$/, () => false],
  [/^In log₂ x \+ (\d+) = \d+, the easiest first step is: (.+)$/, m => m[2] === `subtract ${m[1]}` ? true : m[2] === "write it as a power" ? false : need(false, m[2])],
  [/^([^:A-Z]+) = ([^:A-Z]+)$/, m => /x/.test(m[0]) ? fnTrue(m[1], m[2]) : tight(num(m[1]), num(m[2]))]
];
function lightTruth(s) { for (const [re, f] of LT) { const m = re.exec(s); if (m) return !!f(m); } throw new Error("cannot read lightning: " + s); }
const yOf = st => graph(get(/(y = .+?) (?:is|moves)/, st)[1]), ifOf = st => get(/^If (.+), then/, st)[1], nums = st => list4(st.split(" is")[0]), sgn = m => m[1] === "M";
const HAND = new Set(`Skip the front|Doubles means times 2|Triples means times 3|Down: take away from 1|Up: add to 1|Only e has the minus exponent, so only e moves|e is a number, about 2.718|Continuously means A = Pe<sup>rt</sup>|e<sup>0</sup> = 1, so only the front is left|ln is just log with base e|No small number means base 10|1 over means a minus exponent|Any base to the 0 is 1|Any base to the 1 is itself|Same base: they undo each other|The inverse of a power is a log with the same base|ln has base e, so its inverse is a power of e|An exponent takes any x|A log needs a positive inside|Logs stop at a wall on the side: x = a number|A number in front stretches it|A 1/ means a negative exponent|Base e uses ln|Base 10 uses plain log|Get the power alone first|Same × is exponential; same + is linear|Subtract twice and get the same: quadratic|Times becomes plus|Divide becomes minus|The exponent comes to the front|The plus goes between two logs, not inside one|No power of a positive base is negative or 0|Get the log alone first|Check the inside, not x|In log (x + 5), x = −2 gives 3`.split("|"));
const WHY = [   // [reason, does it fit the statement st?]
  [/^([\d./]+) is (above 1|between 0 and 1)$/, (m, st) => GROW(num(m[1])) === (m[2] === "above 1" ? "grow" : "decay") && st.includes(`(${m[1]})`)],
  [/^The distance from 1 is (\d+)%$/, (m, st) => near(Math.abs(+get(/Factor ([\d.]+)/, st)[1] - 1) * 100, +m[1])], [/^The number in front is the start: ([\d.]+)$/, (m, st) => new RegExp("^y = " + m[1].replace(".", "\\.") + "[(e]").test(st)],
  [/^The factor is ([\d.]+)$/, (m, st) => { const p = get(/(up|down) (\d+)%/, st); return near(pctF(p[1], p[2]), +m[1]); }], [/^Multiply by ([\d.]+) two times: (\d+)$/, (m, st) => { const p = get(/Start (\d+), (up|down) (\d+)%/, st); return near(pctF(p[2], p[3]), +m[1]) && near(p[1] * m[1] ** 2, +m[2]); }],
  [/^(Up|Down): (1 [+−] [\d.]+ = [\d.]+)$/, (m, st) => eqLine(m[2], []) && near(num(parts(m[2])[1]), pctF(m[1], get(/(\d+)%/, st)[1]))],
  [/^The (\d+) is squared too: (\d+)$/, (m, st) => m[1] ** 2 === +m[2] && st.startsWith("(" + m[1] + "e")], [/^(\S+) to what power is (.+)\? (\S+)$/, (m, st) => near(num(m[1]) ** num(m[3]), num(m[2])) && st.includes(" " + m[2] + " = ") && near(num(m[1]), hiddenBase(st))],
  [/^(\d+) is the (square|cube) root of (\d+), so the power is 1\/(\d)$/, (m, st) => m[1] ** +m[4] === +m[3] && (m[2] === "square" ? "2" : "3") === m[4] && near(num(st.split(" = ")[0]), 1 / m[4])],
  [/^(\S+) is left$/, (m, st) => fnTrue(st.split(" = ")[0], m[1])], [/^(\d+) = (.+), so (\d+x) is left$/, (m, st) => near(+m[1], num(m[2])) && fnTrue(st.split(" = ")[0], m[3])], [/^Undo \+ (\d+) by subtracting (\d+)$/, (m, st) => m[1] === m[2] && st.includes(`+ ${m[1]} is`)],
  [/^The number at the end is (−?\d+)$/, (m, st) => yOf(st).k === N(m[1])], [/^The inside is 0 when x = (−?\d+)$/, (m, st) => yOf(st).h === N(m[1])], [/^The inside is (−?\d+)(; a log needs a positive inside)?$/, (m, st) => { const p = get(/x = (−?\d+) is .* \((x [+−] \d+)\)/, st); return near(num(p[2], { x: N(p[1]) }), N(m[1])); }],
  [/^At x = 0 the power is 1, so y = (.+)$/, (m, st) => near(num(m[1]), num(get(/y = (.+) crosses/, st)[1], { x: 0 }))], [/^(No m|M)inus in front: (above|below) the asymptote$/, (m, st) => sgn(m) === /^The graph of y = −/.test(st) && sgn(m) === (m[2] === "below")], [/^(No m|M)inus in the exponent: it (grows|decays)$/, (m, st) => sgn(m) === /<sup>−/.test(st) && sgn(m) === (m[2] === "decays")],
  [/^There is (no|a) minus in front$/, (m, st) => (m[1] === "a") === /^y = −/.test(st)], [/^Inside is opposite: ([+−] \d+) goes (left|right)$/, (m, st) => yOf(st).h === -N(m[1]) && (m[2] === "right") === N(m[1]) < 0], [/^The end is as it looks: ([+−] \d+) goes (up|down)$/, (m, st) => yOf(st).k === N(m[1]) && (m[2] === "up") === N(m[1]) > 0], [/^The \+ (\d+) is at the end, not inside, so it goes up$/, (m, st) => yOf(st).k === +m[1]],
  [/^The (?:exponents|insides) are equal: (.+) = (.+)$/, (m, st) => { const [l, r] = ifOf(st).split(" = "), z = t => /^ln /.test(t) ? t.replace(/^ln /, "") : `log${[...get(/^\d+/, t)[0]].map(d => SUB[d]).join("")} ${t}`; return same2(m[1], z(l)) && same2(m[2], z(r)); }],
  [/^(x [+−] \d+ = \d+), so x = (\d+)$/, (m, st) => inEq(m[1], +m[2]) && inEq(ifOf(st), +m[2])], [/^(\d+) is (\S+), so multiply x by (\d)$/, (m, st) => near(+m[1], num(m[2])) && st.startsWith(m[1] + "<") && fnTrue(st.split(" = ")[0], `${get(/= (\d+)</, st)[1]}<sup>${m[3]}x</sup>`)],
  [/^Both are powers of (\d+)$/, (m, st) => { const p = get(/^(\d+) and (\d+)/, st); return powerOf(+p[1], +m[1]) && powerOf(+p[2], +m[1]); }], [/^They share no small base$/, (m, st) => !lightTruth(st)],
  [/^(?:The base stays the base: |The exponent IS the log: |The log IS the exponent, so )(.+)$/, (m, st) => /^x = /.test(m[1]) ? inEq(ifOf(st), num(rhs(m[1], "x"))) : /x/.test(m[1]) ? near(solveX(m[1]), solveX(get(/^(.+) means/, st)[1]), 1e-7) : readForm(m[1]).t.every((v, i) => near(v, readForm(get(/^(.+) means/, st)[1]).t[i]))],
  [/^The small number is the base: (\d+)$/, (m, st) => near(hiddenBase(get(/In (.+),/, st)[1]), +m[1])], [/^(\d+)x means (\d+) times x, so divide$/, (m, st) => m[1] === m[2] && st.includes(`From ${m[1]}x`)], [/^(2.+) = (\d+), just under (\d+)$/, (m, st) => near(num(m[1]), +m[2]) && +m[3] === +m[2] + 1 && st.startsWith(`log₂ ${m[3]} is`)],
  [/^Same × each time: × (.+)$/, (m, st) => nums(st).r.every(r => near(r, num(m[1])))], [/^The second difference is always (\d+)$/, (m, st) => nums(st).s.every(r => r === +m[1])], [/^(Same \+ each time|Same × each time|The \+ changes; it is same × each time)(?:, so it is (linear|exponential))?$/, (m, st) => nums(st).kind === (m[1] === "Same + each time" ? "Linear" : "Exponential") && (!m[2] || m[2] === nums(st).kind.toLowerCase())],
  [/^Add (\d+) to the last y$/, (m, st) => { const v = get(/: (.+), then/, st)[1].split(", "); return v[1] - v[0] === +m[1]; }], [/^a is y at x = 0, and a = (\d+)$/, (m, st) => st.includes(`y = ${m[1]} ·`)], [/^b is the times number, and b = (\d+)$/, (m, st) => st.includes(`· ${m[1]}<sup>x`)],
  [/^x = (\d.* = \d+)$/, (m, st) => eqLine(m[1], []) && inEq(ifOf(st), num(parts(m[1])[1]))], [/^(?:Multiplying: add the exponents, |Dividing: subtract the exponents, |Power on a power: multiply the exponents, |Plus becomes times: |Minus becomes divide: |Go back one step: |Ask for the power, do not divide: |The exponent is )(.+ = .+)$/, m => eqLine(m[1], [])],
  [/^([\d(][^A-Z]* = [^A-Z]+)$/, m => !/[,;]/.test(m[1]) && eqLine(m[1], [])]
];
function lightWhy(st, why) {
  const one = t => { const h = WHY.filter(([re]) => re.test(t)); if (h.length) { need(h.some(([re, f]) => f(re.exec(t), st)), "reason does not fit: " + t); return true; } if (!HAND.has(t)) return false;
    if (/^(Down|Up): |^(Doubles|Triples)/.test(t)) need(st.toLowerCase().includes(t.split(/[: ]/)[0].toLowerCase()), t); if (t === "Any base to the 0 is 1") need(/ 1 = /.test(st), t); if (t === "Any base to the 1 is itself") need(near(num(st.split(" = ")[0]), 1), t); return true; };
  if (one(why.replace(/\.$/, ""))) return; for (const t of cut(why)) need(one(t), "cannot read reason: " + t);
}

/* ---------- lessons: [type whose solver reads it, question wording, problem as that type words it] ---------- */
const LES = {
  xgrow: [[6101], [6102]], xmodel: [[6111, "", "Start 300, down 10% each year"], [6112, "A savings account has $200. It grows 50% each year. How much is in it after 2 years?", "Start 200, up 50% each year, 2 years"]], xesimp: [[6201], [6203]], xecont: [[6211], [6213, "$300 earns 5% a year, compounded continuously. Find the balance after 2 years.", "P = 300, r = 5%, t = 2"]],
  xlform: [[6301], [6303, "Rewrite in power form."]], xleval: [[6311], [6312]], xlinv: [[6321], [6325]], xgkey: [[6402], [6404]], xgmove: [[6411, "Describe the moves from the parent y = 2<sup>x</sup>."], [6411, "Describe the moves from the parent y = 2<sup>x</sup>."]],
  xsame: [[6601], [6603]], xuselog: [[6612], [6613]], xmtype: [[0], [0]], xmwrite: [[6712], [6715]], xlprop: [[6503], [6505]], xlsolve: [[6621], [6624]]
};
const CHK = [   // check questions, read from their own wording -> which option is right
  [/^Which one grows\?$/, () => o => { const f = parse(rhs(o, "y")); return f({ x: 1 }) > f({ x: 0 }); }], [/^What does the factor ([\d.]+) mean\?$/, m => words(r => near(pctF(r[2], r[1]), +m[1]), /^(\d+)% (growth|decay)$/)],
  [/^(Start \d+, (?:up|down) \d+% each \w+)\. Which model\?$/, m => readModel("", m[1]).judge], [/^Start (\d+), (up|down) (\d+)% each hour\. What is left after (\d+) hours\?$/, m => exact(m[1] * pctF(m[2], m[3]) ** m[4])],
  [/^Simplify (.+)$/, m => equivTo(m[1]).judge], [/^Write (.+) with a positive exponent$/, m => SOLVE[6204]("", m[1]).judge], [/^\$(\d+) at (\d+)% continuously for (\d+) years$/, m => o => near(num(rhs(o, "A")), m[1] * Math.exp(m[2] * m[3] / 100))],
  [/^Rewrite (log.+) in power form$/, m => SOLVE[6301]("", m[1]).judge], [/^Rewrite (.+) in log form$/, m => SOLVE[6303]("Rewrite in log form.", m[1]).judge], [/^Evaluate (.+)$/, m => logQ(m[1]).judge], [/^Inverse of (.+)$/, m => inverse("", m[1]).judge],
  [/^What is the range of (.+)\?$/, m => { const Q = keyFacts("", m[1]); return o => interval(o, "y") === Q.R; }], [/^What is the asymptote of (.+)\?$/, m => asym("", m[1]).judge], [/^Describe (y = −?(log[₀-₉]+) .+)\.$/, m => describe(`Describe the moves from the parent y = ${m[2]} x.`, m[1]).judge],
  [/^Solve (log.+)\.$/, m => logSolve("", m[1]).judge], [/^Solve (.+)\.$/, m => expEq("", m[1]).judge], [/^What kind of pattern is y: (.+)\?$/, m => list4(m[1]).judge], [/^Write the function through (.+)\.$/, m => through(points(m[1])).judge],
  [/^Points (.+)\. What are a and b\?$/, m => { const Q = through(points(m[1])); return words(r => near(+r[1], Q.a) && near(+r[2], Q.b), /^a = (\d+), b = (\d+)$/); }], [/^Expand (.+)\.$/, m => props("Expand the log.", m[1]).judge], [/^Write (.+) as one log\.$/, m => props("Write it as one log.", m[1]).judge],
  [/^You get x = (−?\d+) or x = (−?\d+) from (.+)\. What is the answer\?$/, m => o => setEq(xset(o), [N(m[1]), N(m[2])].filter(x => inEq(m[3], x)))]
];
function lesson(key, i, L, fail) {
  const tryIt = (w, f) => { try { f(); } catch (e) { fail(`lesson ${i + 1} ${w}: ${e.message}`); } };
  tryIt("check question", () => { const h = CHK.find(([re]) => re.test(L.chk.q)); need(h, "cannot read: " + L.chk.q); const j = h[1](h[0].exec(L.chk.q)); need(L.chk.o.length === 4 && new Set(L.chk.o).size === 4, "4 options"); L.chk.o.forEach((o, k) => need(j(o) === (k === L.chk.a), `option "${o}" is marked ${k === L.chk.a ? "right" : "wrong"} but is not`)); });
  tryIt("steps", () => {
    need(LES[key][i], "no solver for this lesson"); const [n, q = "", exIn] = LES[key][i], ex = exIn || L.prob;
    if (exIn) need((ex + q).match(/\d+/g).every(d => new RegExp("(^|\\D)" + d + "(\\D|$)").test(L.prob)) || key === "xmodel" && L.prob.includes("$" + /\d+/.exec(ex)[0]) && L.prob.includes(/\d+%/.exec(ex)[0]), "problem text changed");
    const Q = n ? SOLVE[n](q, ex) : pattern(ex.replace("y: ", "").split(", ").map(Number)), last = L.steps.length - 1;
    L.steps.forEach(([s], k) => { if (k === 0 && (s === ex || s === ex.replace(" and ", ", "))) return; let good; try { good = Q.judge(s); } catch { good = false; } if (!good) checkLine(s, k, last, Q, null); });
    const end = L.steps[last][0]; if (!["40, 20, 10", "−3 < y < ∞", "−∞ < y < ∞", "log₂ 16 = 4"].includes(end)) need(Q.judge(end), "ends on a wrong answer: " + end);
  });
}

/* ---------- run ---------- */
function question(it) {
  need(SOLVE[it._n], "no solver for this type"); const Q = SOLVE[it._n](it.q, it.ex); let loose = 0;
  need(it.w.length === 3 && new Set([it.c, ...it.w]).size === 4, "4 different options"); need(Q.judge(it.c) === true, `marked right but wrong: ${it.c}`);
  for (const w of it.w) { need(Q.judge(w) === false, `a "wrong" option is also right: ${w}`); if (Q.alsoTrue) need(!Q.alsoTrue(w), `a "wrong" option is a true statement: ${w}`); if (Q.loose && Q.loose(w)) loose = 1; }
  const last = it.walk.length - 1, st = {}; need(last >= 2, "short walk");
  it.walk.forEach(([s, cap, viz], i) => {
    const c = { cur: s, prev: i ? it.walk[i - 1][0] : null, ex: it.ex, item: it, st, last: i === last };
    checkLine(s, i, last, Q, it); say(cap, Q, c); if (viz) { need(V[viz.t], "no reader for picture " + viz.t); need(V[viz.t](viz, Q, c), "false picture " + JSON.stringify(viz)); }
    if (Q.pct !== undefined) for (const m of (s + " " + cap).matchAll(/([\d.]+)%/g)) need(near(+m[1], Q.pct), "stray percent in: " + s);
  });
  say(it.why, Q, { ex: it.ex, item: it }); return loose;
}
function runSkill(key) {
  let h = SEED ^ [...key].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7);
  Math.random = () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  globalThis.window = {}; const req = createRequire(import.meta.url), fails = {}, counts = {}, out = { key, counts, lt: 0, les: 0, loose: {}, fails }, seen = {}, kinds = TYPES[key];
  const add = (k, m) => { const f = fails[k] ||= { n: 0, ex: [] }; f.n++; if (f.ex.length < 3 && !f.ex.includes(m)) f.ex.push(m); };
  const sk = ["a.js", "b.js"].flatMap(f => req(path.join(DIR, f)).skills).find(s => s.key === key); if (!sk) { add(key, "skill missing"); return out; }
  kinds.forEach(n => { counts[n] = 0; seen[n] = 0; });
  for (let i = 0; i < PER_TYPE * kinds.length * 12 && kinds.some(n => seen[n] < PER_TYPE); i++) {
    const it = sk.gen(); if (!(it._n in seen)) { add(it._n, "unknown question type"); continue; } if (++seen[it._n] > PER_TYPE) continue;
    try { if (question(it)) out.loose[it._n] = (out.loose[it._n] || 0) + 1; counts[it._n]++; } catch (e) { add(it._n, `${e.message}   [${it.q} | ${it.ex}]`); }
  }
  kinds.forEach(n => { if (seen[n] < PER_TYPE) add(n, `only ${seen[n]} questions came up`); });
  if (sk.lt.length < 6) add(key + " lightning", "fewer than 6 makers"); if (!sk.lessons.length) add(key + " lesson", "no lessons");
  sk.lt.forEach((mk, i) => { for (let k = 0; k < LT_DRAWS; k++) { const r = mk(); try { need(lightTruth(r.s) === r.t, `marked ${r.t} but is not`); lightWhy(r.s, r.why); out.lt++; } catch (e) { add(`${key} lightning ${i}`, `${e.message}   [${r.s} | ${r.why}]`); } } });
  sk.lessons.forEach((L, i) => { lesson(key, i, L, m => add(`${key} lesson`, m)); out.les++; });
  return out;
}
if (process.send) process.on("message", k => { let r; try { r = runSkill(k); } catch (e) { r = { key: k, counts: {}, lt: 0, les: 0, loose: {}, fails: { [k]: { n: 1, ex: ["crashed: " + e.stack] } } }; } process.send(r, () => process.exit(0)); });
else {
  const t0 = Date.now(), queue = Object.keys(TYPES), res = {}, jobs = Math.max(2, Math.min(queue.length, os.cpus().length - 2));
  const next = () => new Promise(done => {
    const k = queue.shift(); if (!k) return done(); const p = fork(fileURLToPath(import.meta.url), [PER_TYPE, DIR, SEED].map(String));
    p.on("message", r => { res[k] = r; }); p.on("exit", () => { res[k] ||= { counts: {}, lt: 0, les: 0, loose: {}, fails: { [k]: { n: 1, ex: ["process died"] } } }; next().then(done); }); p.send(k);
  });
  await Promise.all(Array.from({ length: jobs }, next)); let bad = 0, total = 0, light = 0;
  for (const k of Object.keys(TYPES)) {
    const r = res[k]; total += Object.values(r.counts).reduce((a, b) => a + b, 0); light += r.lt;
    console.log(k.padEnd(8), Object.entries(r.counts).map(([n, c]) => `${n}:${c}`).join("  "), ` lightning:${r.lt}  lessons:${r.les}`, Object.keys(r.loose).length ? ` note, a wrong option fits if moves are done in another order: ${JSON.stringify(r.loose)}` : "");
    for (const [n, f] of Object.entries(r.fails)) { bad += f.n; console.log(`  FAIL ${n} x${f.n}`); f.ex.forEach(e => console.log("     " + e)); }
  }
  console.log(`${total} questions and ${light} lightning items solved from their text in ${((Date.now() - t0) / 1000).toFixed(1)}s (seed ${SEED})`); console.log(bad ? `${bad} FAILURES` : "all ok"); process.exitCode = bad ? 1 : 0;
}
