// node ch6/check-b.mjs   -> last line "all ok" when every question of ch6/b.js is right.
// Truth comes from the printed text (ex, q, c, w, walk, viz), evaluated by the small parser below, not from the generator's variables.
import { createRequire } from "module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis.window || {};
const U = require("./b.js"), ST = require("../steptool.js");
const NQ = +(process.env.NQ || 2500);                      // questions per question type
const M = "−", SUBS = "₀₁₂₃₄₅₆₇₈₉", INF = Infinity;
const XS = [2.3, 5.1, 7.7, 11.9];                          // test points for "same function?"
const TYPES = { xgkey: [6401, 6402, 6403, 6404, 6405], xgmove: [6411, 6412, 6413, 6414], xsame: [6601, 6602, 6603, 6604], xuselog: [6611, 6612, 6613, 6614],
  xmtype: [6701, 6702, 6703, 6704, 6705], xmwrite: [6711, 6712, 6713, 6714, 6715], xlprop: [6501, 6502, 6503, 6504, 6505], xlsolve: [6621, 6622, 6623, 6624] };
const HW = { xgkey: ["H4", "6.4"], xgmove: ["H4", "6.4"], xsame: ["H5", "6.6"], xuselog: ["H5", "6.6"], xmtype: ["H6", "6.7"], xmwrite: ["H6", "6.7"], xlprop: ["H7", "6.5"], xlsolve: ["H7", "6.6"] };
const VIZ = ["graph", "loop", "pct", "grow", "table", "bases", "undo", "logs", "drop", "plug", "calc", "both", "split", "arrows", "flip", "check", "swap", "x"];

// ---------- parser ----------
function toks(src){
  const s = String(src).replace(/<sup>(.*?)<\/sup>/g, "^($1)").replace(/²/g, "^(2)").replace(/³/g, "^(3)"), t = [];
  for(let i = 0; i < s.length; ){
    const c = s[i];
    if(/\s/.test(c)){ i++; continue; }
    let m = /^\d+(\.\d+)?/.exec(s.slice(i)); if(m){ t.push({ t: "n", v: +m[0] }); i += m[0].length; continue; }
    m = /^log([₀-₉]*)/.exec(s.slice(i)); if(m){ t.push({ t: "log", b: m[1] ? +[...m[1]].map(d => SUBS.indexOf(d)).join("") : 10 }); i += m[0].length; continue; }
    if(s.startsWith("ln", i)){ t.push({ t: "log", b: Math.E }); i += 2; continue; }
    if(c === "e"){ t.push({ t: "n", v: Math.E }); i++; continue; }
    if(/[xyab]/.test(c)){ t.push({ t: "v", v: c }); i++; continue; }
    if("+−·×÷/^()√".includes(c)){ t.push({ t: c === "×" ? "·" : c === "/" ? "÷" : c }); i++; continue; }
    throw new Error("char '" + c + "' in " + src);
  }
  return t;
}
function ev(src, env){
  const T = toks(src); let i = 0; const p = () => T[i] && T[i].t; env = env || {};
  const expr = () => { let v = term(); while(p() === "+" || p() === M){ const o = T[i++].t, r = term(); v = o === "+" ? v + r : v - r; } return v; };
  const term = () => { let v = un(); while(p() === "·" || p() === "÷"){ const o = T[i++].t, r = un(); v = o === "·" ? v * r : v / r; } return v; };
  const un = () => { if(p() === M){ i++; return -un(); } return jux(); };
  const jux = () => { let v = pow(); while(["n", "v", "(", "log", "√"].includes(p())) v *= pow(); return v; };
  const pow = () => { let v = atom(); while(p() === "^"){ i++; v = Math.pow(v, atom()); } return v; };
  const atom = () => { const k = T[i++]; if(!k) throw new Error("end of " + src);
    if(k.t === "n") return k.v; if(k.t === "v"){ if(!(k.v in env)) throw new Error("letter " + k.v + " in " + src); return env[k.v]; }
    if(k.t === "(") { const v = expr(); if(!T[i] || T[i++].t !== ")") throw new Error("bracket in " + src); return v; }
    if(k.t === "log"){ const a = pow(); return a > 0 ? Math.log(a) / Math.log(k.b) : NaN; }
    if(k.t === "√") return Math.sqrt(atom()); throw new Error("odd " + k.t + " in " + src); };
  const v = expr(); if(i !== T.length) throw new Error("leftover in " + src); return v;
}
const near = (a, b, e) => Math.abs(a - b) <= (e || 1e-7) * (1 + Math.abs(a) + Math.abs(b));
const ok = (c, m) => { if(!c) throw new Error(m); };
const same = (f, g, xs) => (xs || XS).every(x => near(f(x), g(x)));
const fn = s => { const e = s.replace(/^y = /, ""); return x => ev(e, { x }); };
const sides = s => s.split(" = ");
const holds = (eq, x) => { const v = sides(eq).map(s => ev(s, { x })); return v.every(u => Number.isFinite(u) && near(u, v[0])); };
// for powers: compare by ratio, so two tiny numbers (125^-6 and 25^-12) do not count as equal
const solves = (eq, x) => { const v = sides(eq).map(s => ev(s, { x })); return v.every(u => Number.isFinite(u) && Math.abs(u - v[0]) <= 1e-9 * Math.max(Math.abs(u), Math.abs(v[0]))); };
const X0 = s => s.replace(/^x = /, "").split(" ≈")[0];
const vis = s => s.replace(/<[^>]*>/g, "");
const words = s => vis(s).trim().split(/\s+/).length;
const P = v => v < 0 ? M + -v : "" + v;
const nums = s => (s.match(/−?\d+/g) || []).map(z => +z.replace(M, "-"));

// ---------- pictures ----------
const B = b => b === "e" ? Math.E : b;
const gfn = (v, a, h, k) => x => v.f === "exp" ? a * Math.pow(B(v.b), x - h) + k : a * Math.log(x - h) / Math.log(B(v.b)) + k;
// prev/cur: l op = l2 for any test value, r op = r2
function opApply(op, v){ let m;
  if(op === "√") return Math.sqrt(v);
  if((m = /^\+ (.+)$/.exec(op))) return x => v(x) + ev(m[1], { x });
  if((m = /^− (.+)$/.exec(op))) return x => v(x) - ev(m[1], { x });
  if((m = /^÷ (.+)$/.exec(op))) return x => v(x) / ev(m[1], { x });
  if((m = /^undo (log[₀-₉]*|ln)$/.exec(op))){ const base = toks(m[1] + " 2")[0].b; return x => Math.pow(base, v(x)); }
  throw new Error("both op " + op); }
function checkViz(v, C, line, prevGraph){
  ok(VIZ.includes(v.t), "viz type " + v.t);
  const env = { x: C.x, a: C.a, b: C.b, y: C.y }, E = s => ev(s, env);
  switch(v.t){
    case "graph": {
      ok(["exp", "log"].includes(v.f) && v.asym === 1 && v.a, "graph shape");
      v.pts.forEach(p => ok(near(gfn(v, v.a, v.h, v.k)(p[0]), p[1]), "graph point off the curve " + p)); ok(v.pts.length > 0, "no points");
      if(C.graph) C.graph(v, line, prevGraph); break; }
    case "both": {
      if(v.op === "√"){ for(const s of [["l", "l2"], ["r", "r2"]]) ok(near(Math.pow(E(v[s[1]]), 2), E(v[s[0]])), "both √"); break; }
      for(const s of [["l", "l2"], ["r", "r2"]]){ const f = x => ev(v[s[0]], { x, b: x }), g = x => ev(v[s[1]], { x, b: x }), h = opApply(v.op, f), xs = [30.3, 41.7, 55.5]; ok(same(h, g, xs), "both " + v[s[0]] + " " + v.op + " is not " + v[s[1]]); }
      ok(line.startsWith(v.l2 + " = ") || line === v.l2 + " = " + v.r2, "both result is not the line"); ok(line.includes(v.r2), "both right side is not in the line"); break; }
    case "calc": v.rows.forEach(r => { const m = /^(\d+\.\d{4})…$/.exec(r[1].replace(M, "-")); const l = ev(r[0], env);
      if(m) ok(l - +m[1] >= -1e-9 && l - +m[1] < 1e-4, "calc decimals " + r); else ok(near(l, E(r[1])), "calc " + r); }); break;
    case "loop": ok(near(Math.pow(ev(v.b), E(v.p)), E(v.v)), "loop " + JSON.stringify(v)); ok(v.to === "log" || v.to === "exp", "loop to"); break;
    case "bases": ok(v.out === v.l + " = " + v.r && line === v.out, "bases out"); ok(near(E(v.l), E(v.r)), "bases sides"); ok(C.prev === v.b + "<sup>" + v.l + "</sup> = " + v.b + (v.r === "2" ? "²" : v.r === "3" ? "³" : "<sup>" + v.r + "</sup>"), "bases do not match the line before: " + C.prev); break;
    case "flip": { const f = ev(v.from), q = ev(v.stay) / ev(v.move); ok(near(f, q) && near(ev(v.out), q) && v.from.includes("<sup>−"), "flip"); break; }
    case "arrows": v.a.forEach((a, i) => v.b.forEach((b, j) => ok(near(ev(a, { x: 3.3 }) * ev(b, { x: 3.3 }), ev(v.out[i * v.b.length + j], { x: 3.3 })), "arrow"))); ok(v.out.length === v.a.length * v.b.length, "arrows length"); break;
    case "plug": { ok(v.parts.map(p => p.to || p.s).join("") === line, "plug does not make the line"); const K = new Map(v.key); v.parts.forEach(p => { if(p.to) ok(K.has(p.s) && near(ev(vis(p.to)), ev(K.get(p.s))), "plug key " + p.s); }); break; }
    case "table": {
      const y = v.ys.map(s => ev(s)), x = v.xs.map(s => ev(s)); ok(C.pts, "table without data"); ok(x.length <= 5 && x.length === y.length, "table size");
      x.forEach((q, i) => ok(C.pts.some(p => p[0] === q && p[1] === y[i]), "table value not in the question"));
      const d = y.slice(1).map((q, i) => q - y[i]), mk = s => (s[0] === "×" ? ev(s.slice(2)) : s[0] === "+" ? ev(s.slice(2)) : -ev(s.slice(2)));
      ok(v.marks.length === d.length, "marks length");
      v.marks.forEach((s, i) => ok(v.kind === "ratio" ? s[0] === "×" && near(y[i] * mk(s), y[i + 1]) : "+−".includes(s[0]) && mk(s) === d[i], "mark " + s));
      const d2 = d.slice(1).map((q, i) => q - d[i]); if(v.kind === "diff2"){ ok(v.marks2.length === d2.length, "marks2 length"); v.marks2.forEach((s, i) => ok(mk(s) === d2[i], "mark2 " + s)); }
      const eq = a => a.every(q => near(q, a[0])), it = v.kind === "ratio" ? eq(v.marks.map(mk)) : v.kind === "diff" ? eq(d) : eq(d2);
      ok(typeof v.say === "string" && /^not/.test(v.say) !== it, "table says '" + v.say + "'"); const sd = /^second difference (.+)$/.exec(v.say); if(sd) ok(ev(sd[1]) === d2[0], "say " + v.say); break; }
    case "grow": { const y = v.vals.map(s => ev(s)), m = ev(v.m.slice(2)); ok(v.vals.length >= 3 && v.vals.length <= 5 && v.xs.length === y.length, "grow size"); y.slice(1).forEach((q, i) => ok(near(q, y[i] * m), "grow")); y.forEach((q, i) => ok(C.pts.some(p => p[0] === +v.xs[i] && p[1] === q), "grow value")); break; }
    case "logs": { const f = x => ev(v.one, { x }), g = x => ev(v.parts[0] + " " + v.op + " " + v.parts[1], { x }); ok(same(f, g, [30.3, 41.7, 55.5]), "logs"); ok((v.join ? C.prev : line).includes(v.parts[0] + " " + v.op + " " + v.parts[1]) || v.join && C.prev.includes(v.parts[0]) && C.prev.includes(v.parts[1]), "logs parts not in line"); ok((v.join ? line : C.prev).includes(v.one), "logs one not in line"); break; }
    case "drop": ok(same(x => ev(v.from, { x }), x => ev(v.out, { x })), "drop"); ok((v.up ? v.from : v.out).startsWith(v.p + " ") && line.includes(v.out) && C.prev.includes(v.from), "drop not in lines"); break;
    case "x": { const [t, b, l, r] = [v.top, v.bot, v.l, v.r].map(s => ev(s)); ok(l * r === t && l + r === b, "X"); break; }
    case "check": v.rows.forEach(r => { const vals = r.l.split(" = ").map(s => ev(s)); const xv = ev(r.x), subst = sides(C.ex)[0];
      if(r.ok){ const R = ev(r.r); ok(vals.every(q => near(q, R)), "check row " + r.l + " / " + r.r); ok(near(ev(subst, { x: xv }), R), "check row does not match the equation"); }
      else { ok(vals.every(q => Number.isNaN(q)) && r.r === "not real", "check bad row"); ok(!Number.isFinite(ev(subst, { x: xv })), "row marked bad but allowed"); } }); break;
    default: throw new Error("no checker for viz " + v.t);
  }
}

// ---------- one question ----------
const INT = s => { const m = /^(\S+) (<|≤) ([xy]) (<|≤) (\S+)$/.exec(s); ok(m, "interval " + s); const q = z => z === "∞" ? INF : z === "−∞" ? -INF : ev(z); return { v: m[3], lo: q(m[1]), hi: q(m[5]), lc: m[2] === "≤", hc: m[4] === "≤" }; };
const DR = s => s.split(", ").map(INT);
const iv = (v, lo, hi) => ({ v, lo, hi, lc: false, hc: false });
const js = JSON.stringify, eqDR = (a, b) => a.length === b.length && a.every((q, i) => ["v", "lc", "hc"].every(k => q[k] === b[i][k]) && ["lo", "hi"].every(k => q[k] === b[i][k]));
function shape(f){ // asymptote value and side of an exponential, from its values only
  const l = f(-70), r = f(70), k = Math.round(Math.abs(l) < Math.abs(r) ? l : r); ok(near(Math.abs(l) < Math.abs(r) ? l : r, k), "asymptote is not a whole number"); return { k, up: f(0) > k }; }
function wall(f){ for(let h = -30; h <= 30; h++) if(!Number.isFinite(f(h)) && Number.isFinite(f(h + 1e-6))) return h; throw new Error("no wall"); }
function movesFn(desc, par){ // words -> function, front first
  let a = 1, h = 0, k = 0; desc.toLowerCase().split(", ").forEach(s => { let m;
    if(s === "flip over x-axis") a *= -1; else if((m = /^stretch × (\d)$/.exec(s))) a *= +m[1]; else if((m = /^(left|right|up|down) (\d+)$/.exec(s))){ const d = +m[2]; if(m[1] === "left") h -= d; if(m[1] === "right") h += d; if(m[1] === "up") k += d; if(m[1] === "down") k -= d; } else throw new Error("move " + s); });
  return x => a * par(x - h) + k; }
const table = ex => { const r = [...ex.matchAll(/<tr><th>[xy]<\/th>(.*?)<\/tr>/g)].map(m => [...m[1].matchAll(/<td>(.*?)<\/td>/g)].map(c => c[1])); ok(r.length === 2 && r[0].length === r[1].length && r[0].length <= 5 && ex.startsWith("<table class=\"ch6t\">"), "table html"); return r; };
const pairs = s => [...s.matchAll(/\((−?\d+), (−?\d+)\)/g)].map(m => [ev(m[1]), ev(m[2])]);
function claim(s, y){ // is this "kind of pattern" statement true for these y's?
  const d = y.slice(1).map((v, i) => v - y[i]); let m;
  if((m = /^Linear: ([+−]) (\d+) each time$/.exec(s))) return d.every(v => v === (m[1] === "+" ? 1 : -1) * +m[2]);
  if((m = /^Exponential: × (\S+) each time$/.exec(s))) return y.slice(1).every((v, i) => near(v, y[i] * ev(m[1])));
  if((m = /^Quadratic: second difference (\S+)$/.exec(s))) return d.slice(1).every((v, i) => v - d[i] === ev(m[1])) && ev(m[1]) !== 0;
  throw new Error("option " + s); }
const SAMEBOTH = /^(Add|Subtract|Divide) .*both sides/;

function checkQ(p){
  const n = p._n, W = p.walk, C = { ex: p.ex };
  // shape
  ok(p.w.length === 3 && new Set([p.c, ...p.w]).size === 4, "options"); [p.c, ...p.w].forEach(s => ok(typeof s === "string" && s && vis(s).length <= 38, "option too long: " + s));
  ok(!/NaN|undefined|null|Infinity|\[object|-\d/.test(vis([p.q, p.ex, p.c, ...p.w, p.why, ...W.flat().filter(s => typeof s === "string")].join(" "))), "junk text"); ok(vis(p.q).length <= 160 && p.why && p._p, "q / why / _p");
  ok(W.length >= 3 && W.length <= 6, "walk length " + W.length); ok(W[W.length - 1][0] === p.c, "last line is not the answer");
  W.forEach((s, i) => { ok(words(s[1]) <= 10, "caption too long: " + s[1]); if(i) ok(s[2], "no picture: " + s[1]); });
  // step buttons, through the real tool
  const pl = ST.plan(Object.assign({ key: C.key = p.key }, p)); ok(pl, "a caption has no step rule: " + W.slice(1).map(s => s[1]).join(" | ")); ok(pl.length >= 2 && pl.length <= 4, "taps " + pl.length);
  pl.forEach(t => { ok(t.label.length <= 26, "label too long " + t.label); ok(!ST.WRONG[n].includes(t.label), "a not-needed button is needed: " + t.label); });
  const lines = W.map(s => s[0]), caps = W.map(s => s[1]);
  let pg = null; const pics = () => W.forEach((s, i) => { if(!s[2]) return; C.prev = i ? lines[i - 1] : ""; checkViz(s[2], C, s[0], pg); if(s[2].t === "graph") pg = s[2]; });
  // "do it to both sides" captions: really apply it to the line before
  const bothCaps = () => W.forEach((s, i) => { const m = /(?:^|: |out, )([Aa]dd|[Ss]ubtract|[Dd]ivide) (?:(.+) (?:to|from) both sides|both sides by (.+))$/.exec(s[1]); if(!m || !i) return;
    const a = sides(lines[i - 1]).slice(0), b = sides(s[0].split(" ≈")[0]), t = m[2] || m[3], xs = [30.3, 41.7]; const L = a[0], R = a[a.length - 1], o = v => x => { const q = ev(t, { x }); const u = ev(v, { x, b: x }); return /add/i.test(m[1]) ? u + q : /sub/i.test(m[1]) ? u - q : u / q; };
    ok((same(o(L), x => ev(b[0], { x, b: x }), xs) && same(o(R), x => ev(b[1], { x, b: x }), xs)) || (n === 6714 && near(ev(L) / ev(t), ev(b[1])) && R.startsWith(t + " · b²") && b[0] === "b²"), "caption does not match the line: " + s[1]); });

  if(n >= 6401 && n <= 6405){
    ok(lines[0] === p.ex, "first line"); const f = fn(p.ex);
    C.graph = v => ok(same(gfn(v, v.a, v.h, v.k), f, n === 6403 || n === 6404 ? [8, 11, 20] : [0, 1, 2]), "graph is not the question's");
    if(n === 6401){ const s = shape(f); const t = "y = " + P(s.k); ok(p.c === t, "asymptote should be " + t); p.w.forEach(q => { const m = /^([xy]) = (\S+)$/.exec(q); ok(m && (m[1] === "x" || ev(m[2]) !== s.k), "wrong option is right: " + q); }); ok(lines[1] === "end: " + P(s.k) && caps[1].endsWith("is " + P(s.k)), "end line"); }
    if(n === 6402){ const s = shape(f), R = s.up ? iv("y", s.k, INF) : iv("y", -INF, s.k), D = iv("x", -INF, INF); ok(eqDR(DR(p.c), [D, R]), "domain/range"); p.w.forEach(q => ok(!eqDR(DR(q), [D, R]), "wrong option is right: " + q));
      ok(eqDR(DR(lines[1]), [D]) && lines[2] === "asymptote y = " + P(s.k) && eqDR(DR(lines[3]), [R]), "walk lines"); ok(s.k ? caps[2].endsWith("is " + P(s.k)) : /^No number/.test(caps[2]), "end caption"); ok(/^No minus/.test(caps[3]) === s.up && !p.ex.startsWith("y = −") === s.up && /above/.test(caps[3]) === s.up, "front caption"); }
    if(n === 6403 || n === 6404){ const h = wall(f), ins = /\((.+?)\)/.exec(p.ex)[1]; ok(ev(ins, { x: h }) === 0, "inside is not 0 at the wall"); ok(lines[1] === ins + (n === 6403 ? " = 0" : " > 0"), "inside line");
      if(n === 6403){ ok(p.c === "x = " + P(h), "asymptote should be x = " + h); p.w.forEach(q => { const m = /^([xy]) = (\S+)$/.exec(q); ok(m && (m[1] === "y" || ev(m[2]) !== h), "wrong option is right: " + q); }); }
      else { const T = [iv("x", h, INF), iv("y", -INF, INF)]; ok(eqDR(DR(p.c), T), "domain/range"); p.w.forEach(q => ok(!eqDR(DR(q), T), "wrong option is right: " + q)); ok(eqDR(DR(lines[2]), [T[0]]) && eqDR(DR(lines[3]), [T[1]]) && caps[2].endsWith("above " + P(h)), "walk lines"); } }
    if(n === 6405){ const y = f(0), pt = s => pairs(s)[0]; ok(pt(p.c)[0] === 0 && near(pt(p.c)[1], y), "intercept should be " + y); p.w.forEach(q => { const z = pt(q); ok(z && !(z[0] === 0 && near(z[1], y)), "wrong option is right: " + q); }); lines.slice(1, 4).forEach(l => ok(l.startsWith("y = ") && near(ev(l.slice(4)), y), "line " + l)); }
    pics(); bothCaps(); return;
  }
  if(n >= 6411 && n <= 6414){
    const lg = /log|ln/.test(p.ex), xs = lg ? [8, 11, 20] : [0, 1, 2], pre = n === 6414 ? p.ex : /parent (y = .+)\.$/.exec(p.q)[1], par = fn(pre);
    let F; if(n !== 6414) F = fn(p.ex); else { const q = p.q.replace(" Write the new equation.", "").toLowerCase(), d = []; if(/^flip this graph over the x-axis/.test(q)) d.push("flip over x-axis"); const s = /^stretch this graph vertically by (\d)/.exec(q); if(s) d.push("stretch × " + s[1]); const mv = q.match(/(left|right|up|down) \d+/g); ok(mv && mv.length + d.length === 2, "moves in q"); F = movesFn(d.concat(mv).join(", "), par); }
    const got = s => n === 6414 ? fn(s) : movesFn(s, par); ok(same(F, got(p.c), xs), "moves are wrong"); p.w.forEach(q => ok(!same(F, got(q), xs), "wrong option is right: " + q));
    let cur = par; W.slice(1).forEach((s, i) => { const l = s[0]; let m;
      if(n === 6414){ cur = fn(l); ok(same(gfn(s[2], s[2].a, s[2].h, s[2].k), cur, xs), "graph is not the line's"); if((m = /^(Left|Right|Up|Down) (\d+) goes (inside as the opposite: ([+−]) (\d+)|at the end as it looks)$/.exec(s[1]))){ const before = fn(lines[i]); ok(same(cur, movesFn(m[1] + " " + m[2], before), xs), "caption move"); if(m[4]) ok(m[2] === m[5] && (m[1] === "Left") === (m[4] === "+"), "opposite sign"); } else ok(/^(Flip: put a minus|Stretch: put \d) in front$/.test(s[1]) && same(cur, movesFn(s[1][0] === "F" ? "flip over x-axis" : "stretch × " + s[1].match(/\d/)[0], par), xs), "front caption"); return; }
      if(l === p.c){ cur = F; } else { const [what, mv] = l.split(": "); cur = movesFn(mv, cur); if((m = /^x ([+−]) (\d+)$/.exec(what))) ok(mv === (m[1] === "+" ? "left " : "right ") + m[2] && p.ex.includes(what) && s[1] === "Inside is opposite: " + m[1] + " " + m[2] + " goes " + mv.split(" ")[0], "inside line"); else if((m = /^([+−]) (\d+)$/.exec(what))) ok(mv === (m[1] === "+" ? "up " : "down ") + m[2] && p.ex.endsWith(what) && s[1] === "The end is as it looks: " + what + " goes " + mv.split(" ")[0], "end line"); else ok(what === "minus in front" ? mv === "flip over x-axis" && /^y = −/.test(p.ex) && s[1] === "A minus in front flips it" : p.ex.startsWith("y = " + what.split(" ")[0]) && (/flip/.test(mv) ? /^Minus/ : /^The number/).test(s[1]), "front line"); }
      ok(same(gfn(s[2], s[2].a, s[2].h, s[2].k), cur, xs), "graph is not this step's curve"); });
    C.graph = (v, l, pv) => { if(v.from){ const w = pv ? [pv.a, pv.h, pv.k] : [1, 0, 0]; ok(js(v.from) === js(w), "graph does not start at the step before"); ok([v.a, v.h, v.k].filter((q, i) => q !== v.from[i]).length === 1, "more than one move"); } };
    pics(); return;
  }
  if((n >= 6601 && n <= 6614)){
    ok(lines[0] === p.ex, "first line"); const X = s => ev(s.replace(/^x = /, "").split(" ≈ ")[0]); C.x = X(p.c); ok(solves(p.ex, C.x), "answer does not solve it");
    p.w.forEach(q => ok(!solves(p.ex, X(q)) && !near(X(q), C.x, 1e-4), "wrong option is right: " + q));
    lines.forEach(l => { const [e, d] = l.split(" ≈ "); ok(holds(e, C.x), "line is not true: " + l); if(d) ok(Math.abs(ev(d) - C.x) <= 0.00051, "decimal"); });
    if(n >= 6611) [p.c, ...p.w].forEach(q => { const [e, d] = q.split(" ≈ "); ok(d && near(+X(e).toFixed(3), ev(d)) && (q !== p.c || /log|ln/.test(e)), "decimal of " + q); });
    if(n >= 6611){ const f = new Set(toks(sides(p.ex)[0]).filter(t => t.t === "n").map(t => t.v)); ok([2, 10, Math.E].some(b => f.has(b)), "base"); ok(toks(X0(p.c)).filter(t => t.t === "log").every(t => t.b === ev(/(?:^|· )([\de]+)<sup>/.exec(p.ex)[1])), "log base"); }
    else { ok(!/log|ln/.test(js(p)), "xsame must not use logs"); W.forEach((s, i) => { let m = /^Look for one small base: (\d+)$/.exec(s[1]); if(m) C.sb = +m[1]; m = /^Write (\d+)(?: and (\d+))? with base (\d+)$/.exec(s[1]); if(m){ ok(+m[3] === C.sb, "base"); m.slice(1, 3).filter(Boolean).forEach(z => { const e = Math.log(+z) / Math.log(C.sb); ok(near(e, Math.round(e)) && p.ex.includes(z), "not a power of the base"); }); s[2].rows.forEach(r => ok(r[0].split(" · ").every(z => +z === C.sb), "factors")); } m = /^1\/(\d+) is (\d+) with/.exec(s[1]); if(m) ok(m[1] === m[2] && p.ex.includes("(1/" + m[1] + ")"), "flip caption"); }); }
    pics(); bothCaps(); return;
  }
  if(n >= 6701 && n <= 6705){
    const [xr, yr] = table(p.ex), xs = xr.map(s => ev(s)); xs.slice(1).forEach((x, i) => ok(x === xs[i] + 1, "x step")); ok(lines[0] === "y: " + yr.join(", "), "first line");
    const y = yr.filter(s => s !== "?").map(s => ev(s)), d = y.slice(1).map((v, i) => v - y[i]), sg = v => (v < 0 ? "− " : "+ ") + Math.abs(v); C.pts = y.map((v, i) => [xs[i], v]);
    const list = (l, a) => { const [q, t] = l.split(": "); const z = q.split(", ").map(s => s[0] === "×" ? ev(s.slice(2)) : ev(s.replace("+ ", "").replace("− ", "0 − "))); ok(z.length === a.length && z.every((v, i) => near(v, a[i])), "list " + l); if(t) ok((t === "the same") === a.every(v => near(v, a[0])), "same? " + l); };
    const rat = y.slice(1).map((v, i) => v / y[i]), d2 = d.slice(1).map((v, i) => v - d[i]);
    if(n < 6705){
      ok(y.length === 4 && claim(p.c, y), "kind is wrong"); p.w.forEach(q => ok(!claim(q, y), "wrong option is right: " + q)); ok(p.c.startsWith({ 6701: "Linear", 6702: "Exponential", 6703: "Quadratic", 6704: "Exponential" }[n]), "kind for type");
      W.slice(1, -1).forEach(s => list(s[0], /second difference/.test(s[1]) ? d2 : /×/.test(s[1]) ? rat : d)); ok(caps[caps.length - 1].endsWith("= " + p.c.split(":")[0].toLowerCase()), "last caption");
    } else {
      const kind = /table is (\w+)\./.exec(p.q)[1], next = kind === "linear" ? y[2] + d[1] : kind === "exponential" ? y[2] * rat[1] : y[2] + d[1] + d2[0]; ok(y.length === 3 && (kind === "linear" ? d[0] === d[1] : kind === "exponential" ? near(rat[0], rat[1]) : d2[0] !== 0), "pattern");
      ok(near(ev(p.c), next), "next should be " + next); p.w.forEach(q => ok(!near(ev(q), next), "wrong option is right: " + q)); list(lines[1], kind === "exponential" ? rat : d); if(kind === "quadratic"){ ok(lines[2] === "next jump: " + sg(d[1] + d2[0]) && nums(caps[2])[0] === d2[0], "next jump"); }
      const m = /^(Add|Subtract|Multiply the last y by) (\S+)/.exec(caps[caps.length - 1]), z = ev(m[2]); ok(near(m[1] === "Add" ? y[2] + z : m[1] === "Subtract" ? y[2] - z : y[2] * z, next), "last caption");
    }
    pics(); return;
  }
  if(n >= 6711 && n <= 6715){
    let pts; if(p.ex.startsWith("<table")){ const [a, b] = table(p.ex); pts = a.map((s, i) => [ev(s), ev(b[i])]); ok(lines[0] === "y: " + b.join(", "), "first line"); } else { pts = pairs(p.ex); ok(js(pairs(lines[0])) === js(pts), "first line"); }
    const m = /^y = (\d+) · (?:(\d+)|\((1\/\d)\))<sup>x<\/sup>$/.exec(p.c); ok(m, "form of c"); const f = fn(p.c), thru = g => pts.every(q => near(g(q[0]), q[1])); ok(thru(f), "function misses a point"); p.w.forEach(q => ok(!thru(fn(q)), "wrong option fits every point: " + q));
    C.pts = pts; C.a = f(0); C.b = f(1) / f(0); C.y = pts[1][1]; C.x = undefined; C.graph = v => { ok(same(gfn(v, v.a, v.h, v.k), f, [0, 1, 2]), "graph is not the function"); };
    lines.slice(1).forEach((l, i) => { if(/^[ab8-9\d]/.test(l) && !l.startsWith("y")) { const v = sides(l).map(s => ev(s, { a: C.a, b: C.b })); ok(v.every(q => near(q, v[0])), "line " + l); } else ok(l === p.c, "line " + l); });
    if(n === 6713) ok(pts[0][0] === 1 && /x = 1, not 0/.test(caps[0]), "start"); if(n === 6714 || n === 6715) ok(pts[1][0] - pts[0][0] === 2, "gap");
    pics(); bothCaps(); return;
  }
  if(n >= 6501 && n <= 6505){
    ok(lines[0] === p.ex, "first line"); const f = x => ev(p.ex, { x }); lines.forEach(l => ok(same(f, x => ev(l, { x })), "line is not equal: " + l)); p.w.forEach(q => ok(!same(f, x => ev(q, { x })), "wrong option is right: " + q));
    const lg = (vis(p.c).match(/log|ln/g) || []).length; if(n <= 6502) ok(lg === 1 && !/(log[₀-₉]*|ln) \d/.test(p.c), "number part not worked out"); if(n === 6503) ok(lg === 2 && !/[(²³]|<sup>/.test(p.c), "not fully expanded"); if(n === 6504) ok(lg === 1 && /^(log[₀-₉]*|ln) \(/.test(p.c), "not one log"); if(n === 6505) ok(/^\d+$/.test(p.c), "value");
    let m = /^Look inside: (.+) (times|divided by) (.+)$/.exec(caps[0]); if(m){ const s = /\((.+)\)$/.exec(p.ex)[1]; ok(same(x => ev(s, { x }), x => m[2] === "times" ? ev(m[1], { x }) * ev(m[3], { x }) : ev(m[1], { x }) / ev(m[3], { x })), "look inside"); }
    W.forEach((s, i) => { const a = i ? lines[i - 1] : ""; if(/^Times becomes plus|^Minus becomes divide/.test(s[1])) ok(s[1][0] === "T" ? s[0].includes(" + ") && !a.includes(" + ") : a.includes(" − ") && /[/÷]/.test(s[0]), "caption"); if(/^Divide becomes minus|^Plus becomes times/.test(s[1])) ok(s[1][0] === "D" ? s[0].includes(" − ") && /\//.test(a) : a.includes(" + ") && !s[0].includes(" + "), "caption"); const w = /^Work out (\S+ \d+): (\S+) to what power/.exec(s[1]); if(w){ const t = toks(w[1])[0]; ok(t.b === ev(w[2]) && s[2].t === "loop" && near(ev(w[1]), ev(s[2].p)) && a.includes(w[1]), "work out caption"); } });
    pics(); return;
  }
  // log equations: a candidate works only if both sides are real and equal
  ok(lines[0] === p.ex, "first line"); const no = p.c === "No solution", set = s => s === "No solution" ? [] : s.replace(/x = /g, "").split(" or ").map(z => ev(z)); const good = x => holds(p.ex, x);
  if(!no) ok(set(p.c).length === 1 && good(set(p.c)[0]), "answer does not solve it");
  let raw = no ? null : set(p.c)[0], other = null;
  if(n === 6623){ const [l, r] = [...p.ex.matchAll(/\((.+?)\)/g)].map(m => m[1]), g = x => ev(l, { x }) - ev(r, { x }); raw = -g(0) / (g(1) - g(0)); ok(near(g(raw), 0), "insides"); ok(no === !good(raw), "extraneous check"); if(!no) ok(near(raw, set(p.c)[0]), "root"); }
  if(n === 6624){ const m = /x = (\S+) or (\S+)$/.exec(lines[4]); other = ev(m[2]); ok(near(ev(m[1]), raw) && !good(other) && !Number.isFinite(ev(sides(p.ex)[0], { x: other })), "second root"); }
  p.w.forEach(q => { const s = set(q); ok(no ? s.length && s.every(x => !good(x)) : !s.length || s.some(x => !good(x)), "wrong option is right: " + q); });
  C.x = raw; W.slice(1).forEach((s, i) => { let l = s[0]; if(l === "No solution") return; l = l.split(": ")[0]; ok(holds(l, raw), "line is not true: " + l); if(other !== null && i >= 1 && i <= 3) ok(holds(l, other), "line fails for the other root: " + l); });
  W.forEach((s, i) => { let m = /^Multiply to (\S+), add to (\S+), flip/.exec(s[1]); if(m) ok(s[2].top === m[1] && s[2].bot === m[2] && near(ev(s[2].l) * ev(s[2].r), -raw * -other) && near(ev(s[2].l) + ev(s[2].r), -raw - other), "X caption"); m = /^Check: (\S+) makes (an|the) inside negative$/.exec(s[1]); if(m){ const x = ev(m[1]); ok(near(x, n === 6624 ? other : raw) && !good(x) && [...p.ex.matchAll(/\((.+?)\)/g)].some(z => ev(z[1], { x }) < 0), "check caption"); } if(/^Write it as a power/.test(s[1])) ok(near(ev(s[2].b), toks(sides(p.ex)[0]).find(t => t.t === "log").b), "base kept"); });
  if(n === 6624) ok(same(x => ev(sides(lines[3])[0], { x }), x => ev(lines[4].split(" = 0")[0], { x })), "factoring");
  pics(); bothCaps();
}

// ---------- run ----------
let fails = 0; const bad = m => { fails++; if(fails <= 15) console.log("FAIL " + m); };
ok(js(U.skills.map(s => s.key)) === js(Object.keys(TYPES)), "skills and order");
for(const S of U.skills){ ST.RULES[S.key] = S.steps; Object.assign(ST.WRONG, S.wrong); }
let total = 0;
for(const S of U.skills){
  const k = S.key, cnt = {}, uniq = {}; TYPES[k].forEach(n => { cnt[n] = 0; uniq[n] = new Set(); });
  if(S.sec !== HW[k][0] || S.hw !== HW[k][1] || S.tag.length > 24) bad(k + ": sec / hw / tag");
  if(!S.rule || !S.ex || S.lessons.length < 1 || S.lessons.length > 2) bad(k + ": rule / ex / lessons");
  S.lessons.forEach(L => { if(!L.hw.startsWith(S.hw + " · ") || (S.sec === "H7") !== /Honors/.test(L.hw)) bad(k + ": lesson hw " + L.hw); if(!L.t || !L.rule || !L.prob || L.steps.length < 3 || L.steps.length > 6 || L.steps.some(s => s.length !== 2 || words(s[1]) > 10)) bad(k + ": lesson steps " + L.t); const c = L.chk; if(new Set(c.o).size !== 4 || !(c.a in c.o) || !c.why || c.o.some(o => vis(o).length > 38)) bad(k + ": lesson chk"); });
  TYPES[k].forEach(n => { if(!S.wrong[n] || S.wrong[n].length !== 2 || S.wrong[n].some(l => l.length > 26)) bad(k + ": wrong buttons " + n); });
  if(Object.values(S.steps).some(r => typeof r[1] === "string" && r[1].length > 26)) bad(k + ": label too long");
  if(k === "xlprop" ? false : k === "xsame" || k === "xuselog") if(/becomes (plus|minus|times)|to the front/.test(js(S.lessons) + S.rule)) bad(k + ": uses log properties");
  if(/\p{Extended_Pictographic}/u.test(js(S))) bad(k + ": emoji");
  let T = 0, A = 0; if(S.lt.length < 6) bad(k + ": lightning count");
  S.lt.forEach((m, j) => { for(let i = 0; i < 300; i++){ const r = m(); if(typeof r.s !== "string" || typeof r.t !== "boolean" || !r.why || /NaN|undefined|Infinity|-\d/.test(vis(r.s + r.why))) { bad(k + " lt " + j + ": " + js(r)); break; } A++; if(r.t) T++; } });
  if(T / A < 0.3 || T / A > 0.7) bad(k + ": lightning true share " + T / A);
  const need = NQ, cap = NQ * TYPES[k].length * 4; let i = 0;
  while(i++ < cap && Object.values(cnt).some(c => c < need)){ const p = S.gen(); if(!(p._n in cnt)){ bad(k + ": unknown type " + p._n); break; } if(cnt[p._n] >= need) continue; cnt[p._n]++; total++; uniq[p._n].add(p.q + p.ex); p.key = k;
    try { checkQ(p); } catch(e){ bad(k + " " + p._n + ": " + e.message + " | " + p.q + " | " + p.ex + " | c=" + p.c + " | w=" + p.w.join(" ; ")); } }
  if(Object.values(cnt).some(c => c < need)) bad(k + ": a type is too rare " + js(cnt));
  console.log(k + ": " + TYPES[k].map(n => n + " ×" + cnt[n] + " (" + uniq[n].size + " different)").join(", "));
}
console.log(total + " questions checked");
console.log(fails ? fails + " FAILED" : "all ok");
process.exit(fails ? 1 : 0);
