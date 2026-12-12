// Independent math check for fin/d.js. Usage: node fin/check-d.mjs .   (arg is ignored; run from the repo root)
// Parses the generated question text itself, recomputes the right answer with its own polynomial arithmetic,
// and confirms every wrong answer is a different value. Also checks lessons and lightning statements.
import { createRequire } from "module";
import path from "path";
const require = createRequire(import.meta.url);
globalThis.window = globalThis.window || {};
const U = require(path.resolve("fin/d.js"));
const N = 2500;
let fails = 0; const bad = (m) => { fails++; if (fails <= 40) console.log("FAIL " + m); };

// ---------- own parser / arithmetic ----------
const FR = { "⅓": 1 / 3, "⅔": 2 / 3, "½": 1 / 2, "¼": 1 / 4, "¾": 3 / 4 };
const SUPD = { "²": 2, "³": 3, "⁴": 4, "⁵": 5 };
function parseTerms(s) {
  s = s.replace(/−/g, "-").replace(/\s+/g, "");
  if (s === "0") return [];
  const out = [];
  for (const part of s.split(/(?=[+-])/)) {
    const m = part.match(/^([+-]?)(⅓|⅔|½|¼|¾|√\d+|\d+)?(x[²³⁴⁵]?)?$/);
    if (!m || (m[2] === undefined && m[3] === undefined)) throw new Error("cannot parse term '" + part + "' in '" + s + "'");
    let v = m[2] === undefined ? 1 : FR[m[2]] !== undefined ? FR[m[2]] : m[2][0] === "√" ? Math.sqrt(+m[2].slice(1)) : +m[2];
    if (m[1] === "-") v = -v;
    const d = m[3] === undefined ? 0 : m[3].length === 1 ? 1 : SUPD[m[3][1]];
    out.push({ d, v });
  }
  return out;
}
function parsePoly(s) { const a = []; for (const t of parseTerms(s)) { while (a.length <= t.d) a.push(0); a[t.d] += t.v; } return a; }
const ev = (a, x) => a.reduce((s, c, d) => s + c * Math.pow(x, d), 0);
const mul = (A, B) => { const R = new Array(A.length + B.length - 1).fill(0); A.forEach((a, i) => B.forEach((b, j) => R[i + j] += a * b)); return R; };
const same = (A, B) => { const n = Math.max(A.length, B.length); for (let i = 0; i < n; i++) if (Math.abs((A[i] || 0) - (B[i] || 0)) > 1e-9) return false; return true; };
const SAMP = [-3, -2, -1, 1, 2, 3, 4, 5];
const near = (a, b) => Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
const iv = (s) => { if (!/^[−-]?\d+$/.test(s)) throw new Error("not an integer '" + s + "'"); return +s.replace("−", "-"); };
// synthetic division by x - k, own implementation
function synth(P, k) { const n = P.length - 1; const q = new Array(n); let carry = 0; for (let i = n; i >= 1; i--) { carry = P[i] + carry * k; q[i - 1] = carry; } const r = P[0] + (n >= 1 ? q[0] : 0) * k; return { q, r }; }

// ---------- judges: text -> (answer => is it right?) ----------
function judgeEv(text) {
  const p = parsePoly(text.match(/f\(x\) = (.+?)(?= for x|\s*\||$)/)[1]); const x = iv(text.match(/for x = (−?\d+)/)[1]);
  const val = ev(p, x); return (a) => iv(a) === val;
}
function judgeEnd(text) {
  const P = parsePoly(text.match(/f\(x\) = ([^|?]+)/)[1]); const terms = parseTerms(text.match(/f\(x\) = ([^|?]+)/)[1]);
  const deg = P.length - 1; const lead = P[deg]; if (!lead) throw new Error("zero leading");
  const leadT = terms.filter(t => t.d === deg); if (leadT.length !== 1) throw new Error("repeated degree");
  if (/end behavior/.test(text)) {
    const R = lead > 0 ? "+∞" : "−∞"; const L = deg % 2 === 0 ? R : (lead > 0 ? "−∞" : "+∞");
    return (a) => { const m = a.match(/^As x → −∞, f\(x\) → (\S+); as x → \+∞, f\(x\) → (\S+)$/); return !!m && m[1] === L && m[2] === R; };
  }
  if (/first term/.test(text)) return (a) => { const t = parseTerms(a); return t.length === 1 && t[0].d === deg && Math.abs(t[0].v - lead) < 1e-9; };
  if (/type of/.test(text)) { const nm = ["constant", "linear", "quadratic", "cubic", "quartic", "quintic"][deg]; return (a) => a === nm; }
  if (/leading coefficient/.test(text)) return (a) => { const s = a.replace("−", "-"); let v; const f = s.match(/^(-?)(\d+)\/(\d+)$/); if (f) v = (f[1] ? -1 : 1) * f[2] / f[3]; else if (/^-?√\d+$/.test(s)) v = (s[0] === "-" ? -1 : 1) * Math.sqrt(+s.replace(/[-√]/g, "")); else v = +s; return Math.abs(v - lead) < 1e-9; };
  if (/degree/.test(text)) return (a) => +a === deg;
  throw new Error("unknown fend style: " + text);
}
function judgeOps(text) {
  let R;
  const mm = text.match(/\(([^()]*)\)\(([^()]*)\)/);
  if (mm) R = mul(parsePoly(mm[1]), parsePoly(mm[2]));
  else { const m = text.match(/\(([^()]*)\) ([+−]) \(([^()]*)\)/); if (!m) throw new Error("no expression in " + text); const A = parsePoly(m[1]), B = parsePoly(m[3]); const n = Math.max(A.length, B.length); R = []; for (let i = 0; i < n; i++) R.push((A[i] || 0) + (m[2] === "+" ? 1 : -1) * (B[i] || 0)); }
  return (a) => {
    const t = parseTerms(a); for (let i = 1; i < t.length; i++) if (t[i].d >= t[i - 1].d) return false; // must be standard form
    return same(parsePoly(a), R);
  };
}
function parseAns(a) {
  const m = a.match(/^(.*?)(?: ([+−]) (\d+)\/\((.+)\))?$/);
  const Q = parsePoly(m[1]); if (!m[2]) return (x) => ev(Q, x);
  const r = (m[2] === "−" ? -1 : 1) * +m[3]; const D = parsePoly(m[4]); return (x) => ev(Q, x) + r / ev(D, x);
}
function judgeDiv(text) {
  const m = text.match(/\(([^()]*)\) ÷ \(([^()]*)\)/); const P = parsePoly(m[1]), D = parsePoly(m[2]);
  return (a) => { const f = parseAns(a); return [2.5, 6.5, 9.25, -4.5].every(x => near(f(x), ev(P, x) / ev(D, x))); };
}
const JUDGE = { fpev: judgeEv, fend: judgeEnd, fpops: judgeOps, fdiv: judgeDiv };

// ---------- gens ----------
const fbTotals = {};
for (const S of U.skills) {
  for (const tier of [0, 1, 2]) {
    let fb = 0, kinds = {};
    for (let n = 0; n < N; n++) {
      const p = S.gen(tier); fb += p._fb || 0; kinds[p._st] = 1;
      try {
        const j = JUDGE[S.key](p.q + " | " + p.ex);
        if (!j(p.c)) { bad(`${S.key} t${tier}: right answer judged wrong: ${p.ex} -> ${p.c}`); break; }
        const hit = p.w.filter(w => { try { return j(w); } catch (e) { return false; } });
        if (hit.length) { bad(`${S.key} t${tier}: wrong answer equivalent/right: ${p.ex} -> ${hit}`); break; }
        p.w.forEach(w => { if (!/\S/.test(w)) bad(`${S.key} empty wrong`); });
      } catch (e) { bad(`${S.key} t${tier}: ${e.message} | ${p.q} | ${p.ex}`); break; }
      // extra: sample-point arithmetic check for ops and div
      if (S.key === "fpops") {
        const mm = p.ex.match(/\(([^()]*)\)\(([^()]*)\)/);
        const m = p.ex.match(/\(([^()]*)\) ([+−]) \(([^()]*)\)/); const A = parsePoly(mm ? mm[1] : m[1]), B = parsePoly(mm ? mm[2] : m[3]); const C = parsePoly(p.c);
        for (const x of SAMP) { const want = mm ? ev(A, x) * ev(B, x) : ev(A, x) + (m[2] === "+" ? 1 : -1) * ev(B, x); if (!near(ev(C, x), want)) { bad(`fpops sample point x=${x}: ${p.ex} = ${p.c}`); break; } }
      }
      if (S.key === "fdiv") {
        const m = p.ex.match(/\(([^()]*)\) ÷ \(([^()]*)\)/); const P = parsePoly(m[1]), D = parsePoly(m[2]);
        const mc = p.c.match(/^(.*?)(?: ([+−]) (\d+)\/\((.+)\))?$/); const Q = parsePoly(mc[1]); const r = mc[2] ? (mc[2] === "−" ? -1 : 1) * +mc[3] : 0;
        const QD = mul(Q, D); QD[0] = (QD[0] || 0) + r;
        if (!same(QD, P)) { bad(`fdiv quotient*divisor+remainder != dividend: ${p.ex} -> ${p.c}`); break; }
        if (D.length === 2 && D[1] === 1) { const s = synth(P, -D[0]); if (!same(s.q, Q) || s.r !== r) { bad(`fdiv synthetic mismatch: ${p.ex} -> ${p.c}`); break; } }
      }
    }
    fbTotals[`${S.key} t${tier}`] = (fb / N).toFixed(3) + " fallbacks/question, kinds " + Object.keys(kinds).join(",");
  }
}

// ---------- lessons ----------
for (const S of U.skills) S.lessons.forEach((L, i) => {
  try {
    const j = JUDGE[S.key](L.chk.q);
    L.chk.o.forEach((o, k) => { if (j(o) !== (k === L.chk.a)) bad(`${S.key} lesson ${i}: option ${k} '${o}' ${k === L.chk.a ? "should be right" : "is also right"}`); });
  } catch (e) { bad(`${S.key} lesson ${i} chk: ${e.message}`); }
});

// ---------- lightning (parse the statement, recompute the truth) ----------
function ltTruth(key, s) {
  let m;
  if (key === "fpev") {
    if ((m = s.match(/^\((−?\d+)\)([²³⁴⁵]) = (−?\d+)$/))) return Math.pow(iv(m[1]), SUPD[m[2]]) === iv(m[3]);
    if ((m = s.match(/^(−)(\d+)² = (\d+)$/))) return -Math.pow(+m[2], 2) === +m[3];
    if ((m = s.match(/^\((−)(\d+)\)² = (\d+)$/))) return Math.pow(-m[2], 2) === +m[3];
    if ((m = s.match(/^f\(x\) = (.+), so f\((−?\d+)\) = (−?\d+)$/))) return ev(parsePoly(m[1]), iv(m[2])) === iv(m[3]);
    if ((m = s.match(/^For f\(x\) = (.+), f\((\d)\) = (−?\d+)$/))) return ev(parsePoly(m[1]), +m[2]) === iv(m[3]);
  }
  if (key === "fpops") {
    if ((m = s.match(/^\(([^()]*)\) ([+−]) \(([^()]*)\) = (.+)$/))) return judgeOps("(" + m[1] + ") " + m[2] + " (" + m[3] + ")")(m[4]);
    if ((m = s.match(/^\(x \+ (\d+)\)\(x \+ (\d+)\) = x² \+ (\d+)x \+ (\d+)$/))) return mul([+m[1], 1], [+m[2], 1]).join() === [+m[4], +m[3], 1].join();
    if ((m = s.match(/^−\(([^()]*)\) = (.+)$/))) return same(parsePoly(m[2]), parsePoly(m[1]).map(v => -v));
    if ((m = s.match(/^(\d+)x² \+ (\d+)x² = (\d+)x([²⁴])$/))) return +m[1] + +m[2] === +m[3] && m[4] === "²";
    if ((m = s.match(/^A polynomial with (\d) terms times one with (\d) terms makes (\d+) products/))) return m[1] * m[2] === +m[3];
    if ((m = s.match(/^x([²³⁴⁵]?) · x([²³⁴⁵]?) = x([²³⁴⁵])$/))) { const e = (z) => z ? SUPD[z] : 1; return e(m[1]) + e(m[2]) === e(m[3]); }
    if ((m = s.match(/^(\d+)(x[²³⁴⁵]?) \+ (\d+)(x[²³⁴⁵]?) = (\d+)(x[²³⁴⁵]?)$/))) return m[2] === m[4] && +m[1] + +m[3] === +m[5] && m[6] === m[2];
  }
  if (key === "fdiv") {
    if ((m = s.match(/^To divide by (.+), use k = (−?\d+)$/))) { const D = parsePoly(m[1]); return -D[0] === iv(m[2]); }
    if ((m = s.match(/^\((.+)\) ÷ \((.+)\) has remainder (−?\d+)$/))) { const D = parsePoly(m[2]); return synth(parsePoly(m[1]), -D[0]).r === iv(m[3]); }
    if ((m = s.match(/^\((.+)\) ÷ \((.+)\) has quotient (.+)$/))) { const D = parsePoly(m[2]); return same(synth(parsePoly(m[1]), -D[0]).q, parsePoly(m[3])); }
    if ((m = s.match(/^\((.+)\) ÷ \((.+)\) leaves remainder (−?\d+), so .+ (is not|is) a factor$/))) { const D = parsePoly(m[2]); const r = synth(parsePoly(m[1]), -D[0]).r; return (r === iv(m[3])) && ((r === 0) === (m[4] === "is")); }
    if ((m = s.match(/^Dividing a degree (\d) polynomial by x − 2 gives a quotient of degree (\d)$/))) return +m[2] === +m[1] - 1;
    if ((m = s.match(/^Dividing by (.+), the remainder of (.+) is (−?\d+)$/))) { const D = parsePoly(m[1]); return synth(parsePoly(m[2]), -D[0]).r === iv(m[3]); }
    if ((m = s.match(/^(.+) ÷ (\d)x = (.+)$/))) { const a = parseTerms(m[1])[0], b = parseTerms(m[3]); return b.length === 1 && b[0].d === a.d - 1 && Math.abs(b[0].v - a.v / +m[2]) < 1e-9; }
    if ((m = s.match(/^(.+): synthetic row (.+)$/))) { const P = parsePoly(m[1]); const want = P.slice().reverse().map(v => (v < 0 ? "−" : "") + Math.abs(v)).join(" "); return m[2] === want; }
  }
  if (key === "fend") {
    if ((m = s.match(/^f\(x\) = (.+) has degree (\d)$/))) return parsePoly(m[1]).length - 1 === +m[2];
    if ((m = s.match(/^f\(x\) = (.+) is a (\w+)$/))) return ["constant", "linear", "quadratic", "cubic", "quartic", "quintic"][parsePoly(m[1]).length - 1] === m[2];
    if ((m = s.match(/^The leading coefficient of (.+) is (−?\d+)$/))) { const P = parsePoly(m[1]); return P[P.length - 1] === iv(m[2]); }
    if ((m = s.match(/^Degree (\d), leading coefficient (−?\d+): as x → (−∞|\+∞), f\(x\) → (\+∞|−∞)$/))) { const d = +m[1], c = iv(m[2]); const R = c > 0 ? "+∞" : "−∞"; const L = d % 2 === 0 ? R : (c > 0 ? "−∞" : "+∞"); return (m[3] === "−∞" ? L : R) === m[4]; }
    if ((m = s.match(/^Degree (\d): both ends point (the same way|opposite ways)$/))) return (+m[1] % 2 === 0) === (m[2] === "the same way");
    if ((m = s.match(/^(.+)  →  standard form: (.+)$/))) { const t = parseTerms(m[2]); return same(parsePoly(m[1]), parsePoly(m[2])) && t.every((x, i) => i === 0 || t[i - 1].d > x.d); }
    if ((m = s.match(/^f\(x\) = (.+) has (\d) terms, so its degree is (\d)$/))) return parsePoly(m[1]).length - 1 === +m[3];
  }
  return undefined;
}
for (const S of U.skills) {
  let rec = 0, tot = 0; const unrec = new Set();
  S.lt.forEach((mk, j) => {
    let seen = 0, rj = 0;
    for (let n = 0; n < 400; n++) {
      const r = mk(); tot++; seen++;
      let t; try { t = ltTruth(S.key, r.s); } catch (e) { bad(`${S.key} lt ${j}: ${e.message} on '${r.s}'`); break; }
      if (t === undefined) { unrec.add(j); continue; }
      rec++; rj++;
      if (t !== r.t) { bad(`${S.key} lt ${j}: statement '${r.s}' labeled ${r.t}, recomputed ${t}`); break; }
    }
  });
  console.log(`lightning ${S.key}: ${rec}/${tot} statements independently recomputed; makers not fully parsed: ${[...unrec].join(",") || "none"}`);
}
for (const k of Object.keys(fbTotals)) console.log(k + ": " + fbTotals[k]);
console.log(fails ? fails + " FAILED" : "all ok");
process.exit(fails ? 1 : 0);
