// Dec 13 (student: "less calculating, but still get the idea how to solve it for the test").
// Arithmetic-load check: for every skill and tier, the biggest whole number that appears in the question or the
// answer, at the 90th percentile of 600 samples, must be at most the skill's bar. Usage: node fin/size.mjs [a|b|c|d]
import { createRequire } from "module"; const require = createRequire(import.meta.url); globalThis.window = {};
const BAR = { DEFAULT: 30, fcpx: 100, ffac: 100, fqsol: 100, fcube: 125, fpar: 100 };
const files = process.argv[2] ? [process.argv[2]] : ["a", "b", "c", "d"]; let fails = 0;
for (const f of files) for (const s of require("./" + f + ".js").skills) for (const t of [0, 1, 2]) {
  const m = []; for (let i = 0; i < 600; i++) { const q = s.gen(t); const txt = (q.ex + " " + q.c).replace(/<[^>]+>/g, "").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, ""); m.push(Math.max(0, ...(txt.match(/\d+/g) || []).map(Number))); }
  m.sort((a, b) => a - b); const p90 = m[540], bar = BAR[s.key] ?? BAR.DEFAULT, ok = p90 <= bar; if (!ok) fails++;
  console.log((ok ? "ok   " : "FAIL ") + s.key + " tier " + t + ": p90 biggest number " + p90 + " (bar " + bar + ")"); }
console.log(fails ? fails + " FAILED" : "all ok");
