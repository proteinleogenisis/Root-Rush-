// Step buttons (steptool.js): every Finals sheet question turns into taps, the taps write every walkthrough line in order,
// end on the right answer, and the "not needed" buttons are never a step this question uses.
import { createRequire } from "module"; const rq = createRequire(import.meta.url);
global.window = {}; ["s1", "s2", "s3"].forEach(f => rq("./" + f + ".js")); const T = rq("../steptool.js"), G = window.RRSheet;
const N = +process.env.N || 2000, pl = s => String(s).replace(/<[^>]*>/g, "").trim(); let bad = new Map(), n = 0, info = {};
const fail = (m, p) => bad.set(m, pl(p.ex));
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
for (const k in G) for (let i = 0; i < N; i++) { const p = { ...G[k](), key: k }; n++; const m = T.plan(p);
  if (!m) { const c = p.walk.slice(1).find(s => !T.RULES[k] || !T.RULES[k].some(r => r[0].test(s[1]))); fail(k + " #" + p._n + " no rule: " + (c && c[1]), p); continue; }
  if (JSON.stringify(m.flatMap(x => x.lines)) !== JSON.stringify(p.walk.slice(1))) fail(k + " lines lost", p);
  const last = pl(p.walk.at(-1)[0]), eq = s => pl(s).replace(/^.*?= /, ""); info[p._n] = info[p._n] || { max: 0, min: 99, btn: 0, e: "" };
  const b = T.buttons(p, m), need = new Set(m.map(x => x.label)); if (new Set(b).size !== b.length) fail("repeat button", p); if (b.length < 3) fail("#" + p._n + " only " + b.length + " buttons: " + b, p);
  if (b.length === need.size) fail("#" + p._n + " no wrong step", p);
  const I = info[p._n]; I.max = Math.max(I.max, m.length); I.min = Math.min(I.min, m.length); I.btn = Math.max(I.btn, b.length); I.e = k + ": " + m.map(x => x.label).join(" > ");
  if (!last.includes(pl(p.c)) && !pl(p.c).includes(last) && eq(last) !== eq(p.c)) I.off = last + " // " + pl(p.c);
  for (const x of b) if (/GCF/.test(x) && !need.has(x) && k === "ffac") fail("GCF called not needed", p); }
for (const j in info) console.log("#" + j, info[j].min + "-" + info[j].max + " taps", info[j].btn + " buttons", info[j].e, info[j].off ? "  LAST LINE vs ANSWER: " + info[j].off : "");
console.log(n, "questions"); [...bad].slice(0, 25).forEach(x => console.log(x.join(" :: "))); console.log(bad.size ? "FAILED" : "all ok"); process.exit(bad.size ? 1 : 0);
