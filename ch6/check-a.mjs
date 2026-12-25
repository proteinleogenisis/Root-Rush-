// node ch6/check-a.mjs   -> "all ok" when every question in ch6/a.js is right.
// Answers are recomputed from the printed text (q, ex, options) with a small parser, then compared with _p.
// NQ = questions per question type (default 2000). FILE = another copy of a.js to check (used to prove the checker catches errors).
import { createRequire } from "module"; import path from "path";
const rq = createRequire(import.meta.url); globalThis.window = globalThis.window || {};
const U = rq(process.env.FILE ? path.resolve(process.env.FILE) : "./a.js"), NQ = +(process.env.NQ || 2000);
const SUBD = "₀₁₂₃₄₅₆₇₈₉", TYPES = { xgrow: [6101, 6102, 6103, 6104], xmodel: [6111, 6112, 6113, 6114], xesimp: [6201, 6202, 6203, 6204], xecont: [6211, 6212, 6213, 6214], xlform: [6301, 6302, 6303], xleval: [6311, 6312, 6313, 6314], xlinv: [6321, 6322, 6323, 6324, 6325] };
const need = (ok, m) => { if (!ok) throw new Error(m); };
const near = (a, b, e = 1e-8) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= e * (1 + Math.abs(b));
const plain = s => String(s).replace(/<[^>]*>/g, ""), sq = s => String(s).replace(/\s+/g, "");

// ---------- evaluator: + − · × ÷ / ( ) powers, ln, log, log₅, e, letters, %, ± not used ----------
function toks(src) {
  const s = String(src).replace(/<sup>/g, "^(").replace(/<\/sup>/g, ")").replace(/²/g, "^(2)").replace(/³/g, "^(3)").replace(/\$/g, "").replace(/(\d),(\d{3})(?!\d)/g, "$1$2"), T = [];
  for (let i = 0; i < s.length;) { const r = s.slice(i); let m;
    if ((m = /^\s+/.exec(r))) { i += m[0].length; continue; }
    if ((m = /^\d+(\.\d+)?/.exec(r))) T.push({ t: "n", v: +m[0] });
    else if ((m = /^ln/.exec(r))) T.push({ t: "log", b: Math.E });
    else if ((m = /^log([₀-₉]*)/.exec(r))) T.push({ t: "log", b: m[1] ? +[...m[1]].map(c => SUBD.indexOf(c)).join("") : 10 });
    else if ((m = /^e(?![a-z])/.exec(r))) T.push({ t: "n", v: Math.E });
    else if ((m = /^[xytPrAab?](?![a-qs-z])/.exec(r))) T.push({ t: "v", n: m[0] });
    else if ((m = /^[+−·×÷/()^%]/.exec(r))) T.push({ t: m[0] });
    else throw new Error("cannot read '" + r.slice(0, 12) + "' in " + src);
    i += m[0].length; }
  return T;
}
function ev(src, env = {}) {
  const T = toks(src); let i = 0; const is = c => T[i] && T[i].t === c;
  const sum = () => { let v = prod(); while (is("+") || is("−")) { const o = T[i++].t, r = prod(); v = o === "+" ? v + r : v - r; } return v; };
  const prod = () => { let v = un(); while (is("·") || is("×") || is("÷") || is("/")) { const o = T[i++].t, r = un(); v = o === "·" || o === "×" ? v * r : v / r; } return v; };
  const un = () => { if (is("−")) { i++; return -un(); } return jux(); };
  const jux = () => { let v = pow(); while (T[i] && ["n", "v", "(", "log"].includes(T[i].t)) v *= pow(); return v; };
  const pow = () => { if (is("log")) { const b = T[i++].b; return Math.log(jux()) / Math.log(b); } let v = atom(); while (is("^")) { i++; v = Math.pow(v, atom()); } if (is("%")) { i++; v /= 100; } return v; };
  const atom = () => { const k = T[i++]; need(k, "unfinished: " + src); if (k.t === "n") return k.v; if (k.t === "v") { need(env[k.n] !== undefined, "letter " + k.n + " in " + src); return env[k.n]; } need(k.t === "(", "unexpected " + k.t + " in " + src); const v = sum(); need(is(")"), "bracket in " + src); i++; return v; };
  const v = sum(); need(i === T.length, "left over in " + src); return v;
}
const eqTrue = (s, env) => { const v = s.split(" = ").map(t => ev(t, env)); return v.length > 1 && v.every(z => near(z, v[0])); };
const rhs = s => { const m = /^[yA] = (.+)$/.exec(s); need(m, "no y = in " + s); return m[1]; };
const F = s => z => ev(rhs(s), { x: z, t: z });
const powOf = s => { const m = /^(.+?)(?:<sup>(.+)<\/sup>|([²³])) = (.+)$/.exec(s); need(m, "not power form: " + s); return [m[1], m[2] || (m[3] === "²" ? "2" : "3"), m[4]]; };
const logOf = s => { const m = /^(ln|log)([₀-₉]*) (.+) = (.+)$/.exec(s); need(m, "not log form: " + s); return [m[1] === "ln" ? "e" : m[2] ? [...m[2]].map(c => SUBD.indexOf(c)).join("") : "10", m[4], m[3]]; };
const nums = a => a.map(v => ev(v));
const solve = eq => { const [l, r] = eq.split(" = "), f = x => ev(l, { x }) - ev(r, { x }); let lo = 1e-9, hi = 1e7; if (!Number.isFinite(f(hi))) hi = 300; need(f(lo) < 0 && f(hi) > 0, "no root: " + eq); for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; f(m) < 0 ? lo = m : hi = m; } return (lo + hi) / 2; };

// ---------- the facts of a question, read from its words ----------
function story(p) {
  const s = p.q + " | " + p.ex, dirs = t => [/\b(grows|goes up|up|doubles|triples|multiplied)\b/.test(t), /\b(drops|down|cut in half)\b/.test(t)];
  const d = dirs(p.q), a = /(?:has|for|costs|worth|take|lasts|holds|have|gets|Start) \$?([\d,]+)/.exec(p.q); need(a && d[0] !== d[1], "story unclear: " + p.q);
  const start = +a[1].replace(/,/g, ""), pc = /(\d+)%/.exec(p.q), b = pc ? 1 + (d[0] ? 1 : -1) * pc[1] / 100 : /doubles/.test(p.q) ? 2 : /triples/.test(p.q) ? 3 : /multiplied by 4/.test(p.q) ? 4 : /cut in half/.test(p.q) ? 0.5 : NaN;
  const e = dirs(p.ex), ea = /Start ([\d,]+)/.exec(p.ex), ep = /(\d+)%/.exec(p.ex); need(+ea[1].replace(/,/g, "") === start && e[0] === d[0] && e[1] === d[1] && (pc ? ep && ep[1] === pc[1] : !ep), "ex does not match the story");
  const t = /after (\d+) (\w+)s?\?/.exec(p.q), et = /, (\d+) \w+s$/.exec(p.ex); if (t) need(et && et[1] === t[1], "ex time"); return { a: start, b, t: t ? +t[1] : null, s };
}
const facts = p => { const n = p._n;
  if (n === 6111 || n === 6112 || n === 6114) return story(p);
  if (n === 6101 || n === 6102 || n === 6113) { const f = F(p.ex); return { a: f(0), b: f(1) / f(0) }; }
  if (n === 6103) { const m = /^(up|down) (\d+)% each \w+$/.exec(p.ex); need(m, "ex"); return { a: 100, b: 1 + (m[1] === "up" ? 1 : -1) * m[2] / 100 }; }
  if (n === 6104) { const f = F(p.c); return { a: f(0), b: f(1) / f(0) }; }
  if (n === 6211) { const f = F(p.ex); return { a: f(0), r: Math.log(f(1) / f(0)) }; }
  if (n === 6212 || n === 6213) { const m = /^P = (\d+), r = (\d+)%, t = (\d+)$/.exec(p.ex), q = p.q.replace(/,(\d{3})/g, "$1"); need(m && q.includes("$" + m[1]) && q.includes(m[2] + "%") && q.includes(m[3] + " years") && /continuously/.test(q), "ex does not match q"); return { a: +m[1], r: m[2] / 100, t: +m[3] }; }
  if (n === 6214) { const f = F(p.ex), t = +/after (\d+) \w+\.$/.exec(p.q)[1]; return { a: f(0), r: Math.log(f(1) / f(0)), t }; }
  if (n === 6324 || n === 6325) { const y = 7.3; return { y, x: F(p.ex)(y) }; }
  if (n === 6303) return { x: solve(p.ex) };
  if (n >= 6311 && n <= 6314) return { v: ev(p.ex) };
  return {}; };
// ---------- is this option right? ----------
const XS = [0.3, 0.8, 1.7], same = (f, g, P = XS) => P.every(z => near(f(z), g(z), 1e-9));
function right(p, o, f) { const n = p._n; let m;
  switch (n) {
    case 6101: m = /^(Growth|Decay), factor (.+)$/.exec(o); return (m[1] === "Growth") === f.b > 1 && near(ev(m[2]), f.b);
    case 6102: m = /^(.+)% (growth|decay)$/.exec(o); return (m[2] === "growth") === f.b > 1 && near(+m[1], Math.abs(f.b - 1) * 100);
    case 6103: return near(ev(o), f.b);
    case 6104: { const g = F(o), up = /growth|grows/.test(p.q); return up ? g(1) > g(0) : g(1) < g(0); }
    case 6111: case 6114: return same(F(o), t => f.a * Math.pow(f.b, t), [0, 1, 2, 3.5]);
    case 6112: m = /^\$?([\d,.]+)/.exec(o); return near(+m[1].replace(/,/g, ""), f.a * Math.pow(f.b, f.t));
    case 6113: m = /^Starts at (.+), (up|down) (.+)% each (\w+)$/.exec(o); need(p.q.includes(m[4] + "s"), "time unit"); return near(+m[1], f.a) && (m[2] === "up") === f.b > 1 && near(+m[3], Math.abs(f.b - 1) * 100);
    case 6201: case 6202: case 6203: case 6204: return same(x => ev(o, { x }), x => ev(p.ex, { x }));
    case 6211: m = /^(Growth|Decay), starts at (.+)$/.exec(o); return (m[1] === "Growth") === f.r > 0 && near(ev(m[2]), f.a);
    case 6212: return near(ev(rhs(o)), f.a * Math.exp(f.r * f.t));
    case 6213: return Math.abs(ev(o) - f.a * Math.exp(f.r * f.t)) < 0.00501;
    case 6214: return Math.abs(parseFloat(o) - f.a * Math.exp(f.r * f.t)) < 0.0501;
    case 6301: { const A = nums(powOf(o)), B = nums(logOf(p.ex)); return A.every((v, i) => near(v, B[i])); }
    case 6302: { const A = nums(logOf(o)), B = nums(powOf(p.ex)); return A.every((v, i) => near(v, B[i])); }
    case 6303: return eqTrue(o, { x: f.x });
    case 6311: case 6312: case 6313: case 6314: return near(ev(o), f.v);
    case 6321: case 6322: case 6323: return same(x => ev(o, { x }), x => ev(p.ex, { x }));
    case 6324: case 6325: { const g = F(o), h = F(p.ex); return (n === 6324 ? [0.4, 0.9, 1.6] : [7.3, 8.1, 9.6]).every(y => near(g(h(y)), y, 1e-7)); }
  } throw new Error("type " + n); }
// a wrong option must not be a true statement either
const alsoTrue = (n, o) => (n === 6301 || n === 6302) && eqTrue(o);
const FORM = { 6201: /^\d*e(<sup>|[²³])/, 6202: /^\d*e(<sup>|[²³])/, 6203: /^\d*e(<sup>|[²³])/, 6301: /^[^l]+$/, 6302: /^log/ };

// ---------- walk lines ----------
function lineTrue(p, f, i) { const L = p.walk[i][0], n = p._n, last = i === p.walk.length - 1; let m;
  if (i === 0) { need(L === p.ex, "first line is not the problem"); return; }
  if (last) { need(L === p.c, "last line is not the answer"); need(right(p, L, f), "last line wrong"); return; }
  if ((m = /^base = (.+)$/.exec(L))) { need(near(ev(m[1]), n === 6101 ? f.b : n === 6303 ? (/x = |ln x|log x/.test(p.ex) && /^l/.test(p.ex) ? ev(logOf(p.ex)[0]) : ev(powOf(p.ex)[0])) : ev((n === 6301 ? logOf : powOf)(p.ex)[0])), "base line"); return; }
  if ((m = /^exponent = (.+)$/.exec(L))) { need(n === 6211 ? near(ev(m[1], { x: 1 }), f.r) : m[1] === (/^l/.test(p.ex) ? logOf : powOf)(p.ex)[1], "exponent line"); return; }
  if ((m = /^(.+) is (above 1|between 0 and 1)$/.exec(L))) { const v = ev(m[1]); need(near(v, f.b) && (m[2] === "above 1" ? v > 1 : v > 0 && v < 1), "above/between line"); return; }
  if ((m = /^Bases: (.+)$/.exec(L))) { const g = m[1].split(", ").map(s => ev(s)), h = [p.c, ...p.w].map(o => F(o)(1) / F(o)(0)).sort((a, b) => a - b); need(g.length === 4 && g.every((v, k) => near(v, h[k])), "bases line"); return; }
  if ((m = /^factor = (.+)$/.exec(L))) { need(near(ev(m[1]), f.b), "factor line"); return; }
  if ((m = /^Starts at (.+)$/.exec(L))) { need(near(ev(m[1]), f.a), "start line"); return; }
  if ((m = /^(.+) to what power is (.+)\?$/.exec(L))) { const l = logOf(p.ex + " = 1"); need(near(ev(m[1]), ev(l[0])) && near(ev(m[2]), ev(l[2])), "question line"); return; }
  if ((m = /^log base = (.+), power base = (.+)$/.exec(L))) { const l = /(ln|log[₀-₉]*)/.exec(p.ex)[1], b = ev(logOf(l + " 1 = 0")[0]); need(near(ev(m[1]), b) && near(ev(m[2]), b), "bases differ"); need(p.ex.startsWith(l + " " + m[2] + "<sup>") || p.ex.startsWith(m[2] + "<sup>" + l + " "), "power base"); return; }
  if (L === "A = Pe<sup>rt</sup>") return;
  if (/^\d+(, \d+)+$/.test(L)) { L.split(", ").forEach((v, k) => need(near(+v, f.a * Math.pow(f.b, k)), "list line")); return; }
  if (/^[yA] = /.test(L) && n < 6300) { need(n === 6112 ? near(ev(rhs(L)), f.a * Math.pow(f.b, f.t)) : near(ev(rhs(L)), f.a * Math.exp(f.r * f.t)), "worked line"); return; }
  if (n === 6323 && !L.includes(" = ")) { need(same(x => ev(L, { x }), x => ev(p.ex, { x })), "line changed the value"); return; }
  if (n >= 6324) { need(eqTrue(L, f), "line not true: " + L); return; }
  need(XS.every(x => eqTrue(L, { x })), "line not true: " + L);
  if (n === 6112) need(near(ev(L.split(" = ")[1]), /·/.test(L) ? f.a * Math.pow(f.b, f.t) : f.b), "line not about this problem");
}
// every caption must be known, and true for its line
const CAPS = [
  [/^Look at the base only$|^Skip the \d+\. Look at the base only$|^The factor is 1, plus or minus|^Skip a\. |^Find the (start|base)|^Two looks: |^Treat e like|^The outside power hits|^Look for the minus|^Read the start, the rate|^Continuously means A|^Find t in|^A log asks|^Look at the two bases$|^Make the bases match first|^The inverse of a (power is a log|log is a power)$/, (p, f, L, i) => i === 0 && (!/inverse of a power/.test(p.walk[0][1]) || p._n === 6324) && (!/inverse of a log/.test(p.walk[0][1]) || p._n === 6325)],
  [/^The base has the exponent on it$|^The base is the factor$|^List the four bases$|^This function has that base$/, (p, f, L) => /base|Bases|factor|y = /.test(L)],
  [/^(Above 1: it grows|Above 1, so growth)$/, (p, f) => f.b > 1], [/^(Between 0 and 1: it decays|Below 1, so decay)$/, (p, f) => f.b < 1 && f.b > 0],
  [/^Check: each number is (.+) times the last$/, (p, f, L, i, m) => near(+m[1], f.b)],
  [/^The percent is the distance from 1$/, (p, f, L) => near(ev(L.split(" = ")[1]), Math.abs(f.b - 1))], [/^Move the dot two places right$|^Write the percent as a decimal$/, (p, f, L) => /%/.test(L)],
  [/^Up: add (it|(\d+)%) to 1$/, (p, f, L, i, m) => f.b > 1 && /^1 \+ /.test(L) && (!m[2] || near(m[2] / 100, f.b - 1))], [/^Down: take (it|(\d+)%) away from 1$/, (p, f, L, i, m) => f.b < 1 && /^1 − /.test(L) && (!m[2] || near(m[2] / 100, 1 - f.b))],
  [/^Each time, multiply by this factor$/, (p, f, L) => near(ev(L), f.b)], [/^Start in front, (factor gets|time is) the exponent$/, (p, f, L) => L.startsWith("y = " + f.a + "(")],
  [/^Multiply by the factor (\d) times$/, (p, f, L, i, m) => +m[1] === f.t && L.split(" · ").length === f.t + 1], [/^Write the answer with its unit$|^Put the (start and the percent|two looks) together$/, () => 1],
  [/^The number in front is the start$/, (p, f, L) => /^Starts at/.test(L)], [/^The word tells you what to multiply by$/, (p, f) => f.b > 1], [/^Cut in half means multiply by 0\.5$/, (p, f) => f.b === 0.5],
  [/^Multiply the plain numbers$/, (p, f, L) => p._n === 6201 && / · /.test(L)], [/^Multiplying: add the exponents$/, (p, f, L) => p._n === 6201 && / \+ /.test(L)], [/^Divide the plain numbers$/, (p, f, L) => p._n === 6202 && /÷/.test(L)], [/^Dividing: subtract the exponents$/, (p, f, L) => p._n === 6202 && / − /.test(L)],
  [/^The plain number gets the power$/, (p, f, L) => p._n === 6203], [/^Power on a power: multiply the exponents$/, (p, f, L) => p._n === 6203 ? / · /.test(L) : p._n === 6323], [/^Put it back on e$/, (p, f, L) => /e/.test(L)],
  [/^Minus exponent: e moves to the bottom$/, (p, f, L) => /^e<sup>−.* = 1\/e/.test(L)], [/^The (\d) has no minus, so it stays$/, (p, f, L, i, m) => L.startsWith(m[1] + "/")],
  [/^No minus in the exponent: it grows$/, (p, f, L) => f.r > 0 && !/−/.test(L)], [/^Minus in the exponent: it decays$/, (p, f, L) => f.r < 0 && /−/.test(L)], [/^Continuously means use base e$|^Put in P, r and t$/, (p, f, L) => /e<sup>/.test(L)], [/^Put the time in for t$/, (p, f, L) => L.includes(" · " + f.t)],
  [/^Multiply the exponent first$/, (p, f, L) => L.includes("e<sup>" + String(+(f.r * f.t).toFixed(6)).replace("-", "−") + "</sup>")], [/^Type it in the calculator, round to (cents|tenths)$/, (p, f, L, i, m) => (m[1] === "cents" ? /^\$[\d,]+\.\d\d$/ : /^\d+\.\d /).test(L)],
  [/^The small number is the base\. It stays$/, (p, f, L) => /^log[₀-₉]/.test(p.ex)], [/^(ln is just log with base e)$/, (p, f, L, i) => /ln/.test(p.ex) && (i === 0 || L === "base = e")], [/^No small number means base 10$/, (p, f, L, i) => /log /.test(p.ex) && (i === 0 || L === "base = 10")],
  [/^Base e means write ln$/, (p, f, L) => L === "base = e"], [/^Base 10 means write plain log$/, (p, f, L) => L === "base = 10"], [/^The base stays the base$/, (p, f, L) => /^base = /.test(L)], [/^The log IS the exponent$/, (p, f, L, i) => p._n < 6310 ? /^l/.test(p.ex) && /^exponent/.test(L) : i === p.walk.length - 1], [/^The exponent IS the log$/, (p, f, L) => !/^l/.test(p.ex)],
  [/^Base to the exponent makes the inside$/, (p, f, L) => !/l/.test(L)], [/^Log of the result equals the exponent$/, (p, f, L) => /^l/.test(L)], [/^Read the log as a question$/, (p, f, L) => /\?$/.test(L)],
  [/^Count the (\d+)s you multiply$/, (p, f, L, i, m) => { const a = L.split(" = ")[0].split(" · "); return a.every(z => z === m[1]) && near(a.length, f.v); }], [/^Skip the 1 over: what power makes (\d+)\?$/, (p, f, L, i, m) => L.endsWith(" = " + m[1])], [/^1 over means a minus exponent$/, (p, f, L) => /−.* = 1\//.test(L)],
  [/^Any base to the 0 is 1$/, (p, f, L) => /<sup>0<\/sup> = 1$/.test(L)], [/^Any base to the 1 is itself$/, (p, f, L) => { const a = powOf(L); return a[1] === "1" && a[0] === a[2]; }], [/^The (square|cube) root of (\d) is (\d)$/, (p, f, L, i, m) => Math.pow(+m[3], m[1] === "cube" ? 3 : 2) === +m[2] && L === m[2] + "<sup>1/" + (m[1] === "cube" ? 3 : 2) + "</sup> = " + m[3]], [/^Power on top, root on the bottom$/, (p, f, L) => /\/[23]<\/sup>/.test(L)],
  [/^Same base: they undo each other$|^They cancel\. Keep what is left$/, p => p._n <= 6323], [/^Write (\d+) with base (\d+)$/, (p, f, L, i, m) => L.startsWith(m[1] + " = " + m[2])],
  [/^Swap x and y$/, (p, f, L) => sq(L.replace(/<\/?sup>/g, "")) === sq(p.ex.replace(/<\/?sup>/g, "")).replace(/[xy]/g, c => c === "x" ? "y" : "x")], [/^(Add|Subtract) (\d) (to|from) both sides$/, (p, f, L, i, m) => { const a = p.walk[i - 1][0].split(" = "), b = L.split(" = "), d = m[1] === "Add" ? +m[2] : -m[2]; return near(ev(b[0], f) - ev(a[0], f), d) && near(ev(b[1], f) - ev(a[1], f), d); }],
  [/^Log form: the base stays the base$/, (p, f, L) => /^l/.test(L)], [/^Power form: the base stays the base$/, (p, f, L) => /^\w+<sup>x/.test(L)], [/^Write y first$/, (p, f, L) => /^y = /.test(L)]];
function capTrue(p, f, i) { const [L, c] = p.walk[i]; need(plain(c).split(/\s+/).length <= 10, "caption over 10 words: " + c); const hit = CAPS.filter(r => r[0].test(c)); need(hit.length, "unknown caption: " + c); need(hit.some(r => r[1](p, f, L, i, r[0].exec(c))), "caption not true here: " + c + " / " + L); }

// ---------- pictures ----------
const seenV = {};
function vizTrue(p, f, i) { const [L, , v] = p.walk[i], n = p._n; if (!v) return; seenV[v.t] = (seenV[v.t] || 0) + 1;
  const env = n >= 6324 ? f : n === 6303 ? f : { x: 0.7 };
  switch (v.t) {
    case "calc": need(v.rows.length, "calc empty"); v.rows.forEach(([a, b]) => { let m;
      if (a === "base") return need(n === 6104 ? L.replace("Bases: ", "").split(", ").includes(b) : L === "base = " + b, "calc base"); if (a === "exponent") return need(L === "exponent = " + b, "calc exponent");
      if (a === "log base" || a === "power base") return need(L.includes(a + " = " + b), "calc " + a);
      if ((m = /^about (.+)$/.exec(b))) { const d = (m[1].split(".")[1] || "").length; need(Math.abs(ev(a) - ev(m[1])) <= 0.5 * Math.pow(10, -d) + 1e-9, "calc rounding: " + a + " vs " + b); return; }
      need(near(ev(a, { ...env, "?": f.v }), ev(b, env)), "calc row false: " + a + " = " + b); }); break;
    case "grow": { const x = v.vals.map(Number), m = ev(v.m.replace("× ", "")); need(near(m, f.b), "grow multiplier"); need(x.length >= 3 && x.length <= 5 && v.xs.every((s, k) => s === "" + k) && v.xs.length === x.length, "grow shape"); need(near(x[0], f.a), "grow start"); x.forEach((z, k) => k && need(near(z, x[k - 1] * m), "grow bar " + v.vals[k])); if (n === 6112) need(near(x[f.t], ev(L.split(" = ")[1])), "grow end"); break; }
    case "pct": need(near(1 + (v.up ? 1 : -1) * v.r / 100, ev(v.out)) && near(ev(v.out), f.b) && (v.up === 1 || v.up === 0), "pct"); break;
    case "loop": { need(near(Math.pow(ev(v.b), ev(v.p, env)), ev(v.v, env)), "loop false"); need(v.to === (n < 6310 ? (/^l/.test(p.c) ? "log" : "exp") : n === 6325 ? "exp" : "log"), "loop way"); break; }
    case "plug": { const s = v.parts.map(q => q.to || q.s).join(""), k = Object.fromEntries(v.key); v.parts.forEach(q => q.to && need(k[q.s] === q.to, "plug key " + q.s)); need(near(ev(rhs(s)), ev(rhs(L))), "plug value"); const want = { a: f.a, b: f.b, P: f.a, r: f.r, t: f.t }; v.key.forEach(q => need(near(+q[1], want[q[0]]), "plug number " + q)); break; }
    case "flip": need(same(x => ev(v.from, { x }), x => ev(v.out, { x })) && same(x => ev(v.stay) / ev(v.move, { x }), x => ev(v.out, { x })), "flip"); need(L.includes(v.from) || L === v.out, "flip not this line"); break;
    case "fexp": need(near(Math.pow(+v.root, +v.r), +v.base) && near(Math.pow(+v.root, +v.p), +v.ans) && !v.neg && near(ev(L.split(" = ")[0]), +v.ans), "fexp"); break;
    case "undo": { const lg = /^l/.test(v.f) ? v.f : v.g, b = lg === v.f ? v.g : v.f; need(near(ev(logOf(lg + " 1 = 0")[0]), ev(b)), "undo base"); need(v.x === v.out && v.out === p.c, "undo out"); const s = n === 6323 ? p.walk[i - 1][0] : p.ex; need(s.startsWith(v.f) && s.includes(v.g), "undo order"); need(sq(s) === sq(lg === v.f ? v.f + " " + v.g + "<sup>" + v.x + "</sup>" : v.f + "<sup>" + v.g + " " + (/ /.test(v.x) ? "(" + v.x + ")" : v.x) + "</sup>"), "undo picture is not the line"); break; }
    case "swap": need(v.from.length === v.to.length && sq(v.from.join("")) === sq(p.ex) && sq(v.to.join("")) === sq(L), "swap"); break;
    case "both": { const a = p.walk[i - 1][0]; need(v.l + " = " + v.r === a && v.l2 + " = " + v.r2 === L, "both text"); need(near(ev(v.l + " " + v.op, f), ev(v.l2, f)) && near(ev("(" + v.r + ") " + v.op, f), ev(v.r2, f)), "both value"); break; }
    default: throw new Error("viz type " + v.t); } }

// ---------- step buttons, same reading as plan() in steptool.js ----------
function stepsOk(S, p) { const out = [];
  p.walk.slice(1).forEach(s => { const r = S.steps.find(r => r[0].test(s[1]) && (!r[2] || r[2].includes(p._n))); need(r, "no step rule: " + s[1]); if (typeof r[1] === "number") { need(out.length, "first step is glued"); } else { need(r[1].length <= 26, "label too long: " + r[1]); out.push(r[1]); need(s[2], "step has no picture: " + s[1]); } });
  need(out.length >= 2 && out.length <= 4, out.length + " taps"); const w = S.wrong[p._n]; need(w && w.length === 2 && w[0] !== w[1] && w.every(l => l.length <= 26 && !out.includes(l)), "wrong steps"); return out; }

function paramsAgree(p, f) { const q = p._p; need(q && Object.values(q).every(v => v !== undefined && v === v), "_p");
  if (p._n < 6200) { if (q.a) need(near(q.a, f.a), "_p a"); need(near(q.b || 1 + (q.up ? 1 : -1) * q.r / 100, f.b), "_p b"); if (q.t) need(q.t === f.t, "_p t"); return; }
  const k = z => z.x, x = q.x ? 0.7 : 1; let v;
  if (p._n === 6201) v = q.A * q.B * Math.exp((q.m + q.k) * x); if (p._n === 6202) v = q.A / q.B * Math.exp((q.m - q.k) * x); if (p._n === 6203) v = Math.pow(q.A * Math.exp(q.m * x), q.p); if (p._n === 6204) v = q.A * Math.exp(-q.m * x);
  if (v !== undefined) return need(near(ev(p.c, { x: 0.7 }), v), "_p e");
  if (p._n < 6300) return need(near(q.a || q.P, f.a) && near(p._n < 6212 || p._n === 6214 ? q.r : q.r / 100, f.r) && (!q.t || q.t === f.t), "_p cont");
  const b = q.b === "e" ? Math.E : q.b;
  if (p._n < 6303) return need(near(Math.pow(b, q.p), ev((p._n === 6301 ? logOf : powOf)(p.ex)[2])), "_p log"); if (p._n === 6303) return need(near(q.dir === "exp" ? Math.pow(b, q.p) : Math.log(q.v) / Math.log(b), f.x, 1e-6), "_p x");
  if (p._n < 6320) return need(near(Math.log(q.v) / Math.log(b), f.v), "_p v"); if (p._n < 6323) return need(near(ev(p.c, { x: 2 }), q.kind === "k" ? q.k : q.kind === "kx" ? 2 * q.k : 2 + q.k), "_p undo"); if (p._n === 6323) return need(near(ev(p.c, { x: 1 }), Math.log(q.v) / Math.log(b)), "_p match");
  need(near(p._n === 6324 ? Math.pow(b, f.y) + q.h : Math.log(f.y + q.h) / Math.log(b), f.x), "_p inverse"); }

// ---------- lightning statements: truth from the words ----------
function ltTruth(s) { let m; const fb = t => { const f = F(t); return [f(0), f(1) / f(0)]; };
  if ((m = /^(y = .+) (grows|decays|shows growth|shows decay)$/.exec(s))) return /grow/.test(m[2]) === fb(m[1])[1] > 1;
  if ((m = /^(y = .+) starts at (.+)$/.exec(s))) return near(fb(m[1])[0], ev(m[2]));
  if ((m = /^Factor (.+) means (.+)% (growth|decay)$/.exec(s))) return near(+m[1], 1 + (m[3] === "growth" ? 1 : -1) * m[2] / 100);
  if ((m = /^(Up|Down) (.+)% means multiply by (.+)$/.exec(s))) return near(+m[3], 1 + (m[1] === "Up" ? 1 : -1) * m[2] / 100);
  if ((m = /^Start (\d+), (up|down) (\d+)%: (y = .+)$/.exec(s))) return near(fb(m[4])[0], +m[1]) && near(fb(m[4])[1], 1 + (m[2] === "up" ? 1 : -1) * m[3] / 100);
  if ((m = /^Start (\d+), (doubles|triples): (y = .+)$/.exec(s))) return near(fb(m[3])[0], +m[1]) && near(fb(m[3])[1], m[2] === "doubles" ? 2 : 3);
  if ((m = /^Start (\d+), (up|down) 50% twice gives (.+)$/.exec(s))) return near(+m[3], m[1] * Math.pow(m[2] === "up" ? 1.5 : 0.5, 2));
  if ((m = /^e is about (.+)$/.exec(s))) return Math.abs(+m[1] - Math.E) < 0.001;
  if ((m = /^In A = Pe<sup>rt<\/sup>, (\d+)% goes in as (.+)$/.exec(s))) return near(+m[2], m[1] / 100);
  if ((m = /^\$(\d+) at (\d+)% continuously, (\d+) years: (.+)$/.exec(s))) return near(ev(m[4]), m[1] * Math.exp(m[2] / 100 * m[3]));
  if ((m = /^Compounded continuously means use base (.+)$/.exec(s)) || (m = /^ln means log with base (.+)$/.exec(s))) return m[1] === "e";
  if ((m = /^In (log[₀-₉]*) \d+, the base is (.+)$/.exec(s))) return near(ev(logOf(m[1] + " 1 = 0")[0]), ev(m[2]));
  if ((m = /^The inverse of (y = .+) is (y = .+)$/.exec(s))) return [2.3, 3.1, 4.7].every(x => near(F(m[2])(F(m[1])(x)), x, 1e-7));
  if ((m = /^(ln x = .+) means (.+)$/.exec(s))) return eqTrue(m[2], { x: solve(m[1]) });
  if ((m = /^(.+) means (.+)$/.exec(s))) { const A = /^l/.test(m[1]) ? [logOf(m[1]), powOf(m[2])] : [powOf(m[1]), logOf(m[2])]; return nums(A[0]).every((v, i) => near(v, ev(A[1][i]))) || (/^l/.test(m[1]) && eqTrue(m[2])); }
  return XS.every(x => eqTrue(s, { x })); }

// ---------- lessons: read as questions of a known type ----------
const LES = { xgrow: [[6101, ""], [6102, ""]], xmodel: [[6111, "p"], [6112, "p"]], xesimp: [[6201, ""], [6203, ""]], xecont: [[6211, ""], [6213, "p"]], xlform: [[6301, ""], [6303, ""]], xleval: [[6311, ""], [6312, ""]], xlinv: [[6321, ""], [6325, ""]] };
const CHK = { xgrow: [q => [6104, q, ""], q => [6102, q, "y = 1(1.05)<sup>t</sup>"]], xmodel: [q => [6111, q, q], q => [6112, q, "Start 100, down 50% each hour, 2 hours"]], xesimp: [q => [6202, q, q.replace("Simplify ", "")], q => [6204, q, /Write (.+) with/.exec(q)[1]]],
  xecont: [q => [6104, q, ""], q => [6212, q + " years", "P = 100, r = 6%, t = 2"]], xlform: [q => [6301, q, /Rewrite (.+) in/.exec(q)[1]], q => [6303, q, /Rewrite (.+) in/.exec(q)[1]]], xleval: [q => [6311, q, q.replace("Evaluate ", "")], q => [6314, q, q.replace("Evaluate ", "")]], xlinv: [q => [6321, q, q.replace("Simplify ", "")], q => [6324, q, q.replace("Inverse of ", "")]] };

// ---------- run ----------
let fails = 0; const seenMsg = new Map(), fail = (k, m, x) => { fails++; const key = k + ": " + m.replace(/[\d.]+/g, "#"); if (!seenMsg.has(key)) { seenMsg.set(key, 1); if (seenMsg.size <= 12) console.log("FAIL " + k + ": " + m + " | " + plain(x)); } };
const JUNK = /NaN|undefined|\[object|Infinity|null|\p{Extended_Pictographic}/u, strs = o => typeof o === "string" ? [o] : Array.isArray(o) ? o.flatMap(strs) : o && typeof o === "object" ? Object.values(o).flatMap(strs) : [];
if (U.skills.map(s => s.key).join() !== Object.keys(TYPES).join()) fail("file", "skills", "");
for (const S of U.skills) {
  const T = TYPES[S.key], cnt = {}, taps = {}; let tries = 0;
  if (S.tag.length > 24 || !/^H[123]$/.test(S.sec) || !S.rule || !S.ex) fail(S.key, "skill shape", S.tag);
  while (T.some(n => (cnt[n] || 0) < NQ) && tries++ < NQ * T.length * 3) { let p; try { p = S.gen(); } catch (e) { fail(S.key, "gen throws " + e.message, ""); break; }
    cnt[p._n] = (cnt[p._n] || 0) + 1; const k = S.key + " " + p._n, all = [p.c, ...p.w];
    const step = fn => { try { fn(); } catch (e) { fail(k, e.message, p.q + " " + p.ex + " -> " + p.c + " x " + p.w.join(" x ")); } };
    step(() => { need(T.includes(p._n), "unknown type"); need(p.w.length === 3 && new Set(all).size === 4, "options repeat"); need(all.every(o => typeof o === "string" && o && plain(o).length <= 38), "option too long"); });
    step(() => { const t = strs(p); need(!t.some(s => JUNK.test(s)), "junk text"); need(!t.some(s => /(^|[\s(>\d])-[\d(a-z]/.test(s)), "plain hyphen as minus"); need(!/^66/.test(p._n) && plain(p.q).length <= 160, "question over 160 characters"); need(p.why && plain(p.why).length <= 140, "why"); });
    let f; step(() => { f = facts(p); }); if (!f) continue;
    step(() => { need(right(p, p.c, f), "answer wrong"); if (FORM[p._n]) need(FORM[p._n].test(p.c), "answer form"); if (p._n === 6204) need(!/<sup>−/.test(p.c), "still a minus exponent"); if (p._n === 6303) need(/power/.test(p.q) !== /l/.test(p.c), "answer form"); });
    p.w.forEach(o => step(() => { need(!right(p, o, f) && !alsoTrue(p._n, o), "wrong option is right: " + o); }));
    step(() => paramsAgree(p, f)); step(() => need(p.walk.length >= 3 && p.walk.length <= 6, "walk length"));
    p.walk.forEach((_, i) => { step(() => lineTrue(p, f, i)); step(() => capTrue(p, f, i)); step(() => vizTrue(p, f, i)); });
    step(() => { const m = stepsOk(S, p).length; const t = taps[p._n] = taps[p._n] || [9, 0]; t[0] = Math.min(t[0], m); t[1] = Math.max(t[1], m); });
  }
  const sum = Object.values(cnt).reduce((a, b) => a + b, 0); T.forEach(n => { const c = cnt[n] || 0; if (c < NQ) fail(S.key, n + " only " + c, ""); if (c / sum < 0.6 / T.length) fail(S.key, n + " is rare", ""); });
  let yes = 0, tot = 0; if (S.lt.length < 6) fail(S.key, "lightning count", "");
  S.lt.forEach((g, j) => { const saw = new Set(); for (let i = 0; i < 1000; i++) { const r = g(); tot++; yes += r.t; saw.add(r.t); try { need(!JUNK.test(r.s + r.why) && r.why, "lightning text"); need(ltTruth(r.s) === r.t, "lightning truth " + r.t); } catch (e) { fail(S.key + " lt" + j, e.message, r.s); } } if (saw.size < 2) fail(S.key + " lt" + j, "always the same", ""); });
  if (yes / tot < 0.35 || yes / tot > 0.65) fail(S.key, "lightning share " + yes / tot, "");
  S.lessons.forEach((L, i) => { const k = S.key + " lesson " + i; try { const [n, how] = LES[S.key][i], ex = L.steps[0][0], c = L.steps.at(-1)[0]; need(how || L.prob === ex, "prob"); need(L.steps.length >= 3 && L.steps.length <= 6 && L.steps.every(s => s.length === 2), "steps");
      // the first xgrow lesson ends on a list of values, so it gets its answer added for the check
      const st = n === 6101 ? L.steps.concat([["Decay, factor 0.5", "The base is the factor"]]) : L.steps, p = { _n: n, q: how ? L.prob.replace("years?", "years?") : "", ex, c: st.at(-1)[0], w: [], walk: st }; if (n === 6112) p.q = L.prob.replace(/^\$200 grows/, "It has $200. It grows"); const f = facts(p);
      need(right(p, p.c, f), "lesson answer"); st.forEach((_, j) => { lineTrue(p, f, j); capTrue(p, f, j); });
      const q = L.chk, [cn, cq, cx] = CHK[S.key][i](q.q), o = q.o[q.a], cp = { _n: cn, q: cq, ex: cx, c: o }, cf = facts(cp); need(q.o.length === 4 && new Set(q.o).size === 4 && q.why, "chk shape"); need(right(cp, o, cf), "chk answer wrong"); q.o.forEach(z => z === o || need(!right(cp, z, cf), "chk wrong option is right: " + z));
    } catch (e) { fail(k, e.message, L.t); } });
  console.log(S.key + ": " + T.map(n => n + " ×" + cnt[n] + " (" + (taps[n] || []).join("-") + " taps)").join(", ") + "; lightning " + tot + ", " + Math.round(100 * yes / tot) + "% true; lessons " + S.lessons.length);
}
console.log("pictures checked: " + Object.entries(seenV).map(a => a.join(" ")).join(", "));
console.log(fails ? fails + " FAILED" : "all ok"); process.exit(fails ? 1 : 0);
