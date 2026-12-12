// Shape test for a Finals unit: node fin/test.mjs fin/a.js
import { createRequire } from "module";
import path from "path";
const require = createRequire(import.meta.url);
const file = path.resolve(process.argv[2] || "");
globalThis.window = globalThis.window || {};
const U = require(file);
let fails = 0; const bad = (m) => { fails++; if (fails < 40) console.log("FAIL " + m); };
const junk = /NaN|undefined|\[object|Infinity|null/;
if (!U || !Array.isArray(U.skills) || !U.skills.length) { console.log("FAIL no skills"); process.exit(1); }
for (const S of U.skills) {
  for (const f of ["key", "tag", "hw", "rule", "ex"]) if (typeof S[f] !== "string" || !S[f]) bad(`${S.key}: missing ${f}`);
  if (S.tag && S.tag.length > 26) bad(`${S.key}: tag too long`);
  if (!Array.isArray(S.lessons) || !S.lessons.length) bad(`${S.key}: no lessons`);
  (S.lessons || []).forEach((L, i) => {
    if (!L.t || !L.rule || !L.prob || !Array.isArray(L.steps) || L.steps.length < 2) bad(`${S.key} lesson ${i}: shape`);
    (L.steps || []).forEach(s => { if (!Array.isArray(s) || s.length !== 2 || junk.test(s.join(" "))) bad(`${S.key} lesson ${i}: step ${s}`); if (s[1] && s[1].split(/\s+/).length > 10) bad(`${S.key} lesson ${i}: caption over 10 words: ${s[1]}`); });
    const c = L.chk; if (!c || !c.q || !Array.isArray(c.o) || c.o.length < 3 || new Set(c.o).size !== c.o.length || !(c.a >= 0 && c.a < c.o.length) || !c.why) bad(`${S.key} lesson ${i}: chk`);
  });
  if (!Array.isArray(S.lt) || S.lt.length < 6) bad(`${S.key}: fewer than 6 lightning makers`);
  let T = 0, F = 0;
  (S.lt || []).forEach((m, j) => { for (let n = 0; n < 200; n++) { let r; try { r = m(); } catch (e) { bad(`${S.key} lt ${j}: throws ${e.message}`); break; }
    if (!r || typeof r.s !== "string" || typeof r.t !== "boolean" || !r.why || junk.test(r.s + r.why)) { bad(`${S.key} lt ${j}: shape ${JSON.stringify(r)}`); break; } r.t ? T++ : F++; } });
  if (!T || !F || T / (T + F) < 0.25 || T / (T + F) > 0.75) bad(`${S.key}: lightning true share ${T}/${T + F}`);
  for (const tier of [0, 1, 2]) for (let n = 0; n < 1000; n++) {
    let p; try { p = S.gen(tier); } catch (e) { bad(`${S.key} t${tier}: throws ${e.message}`); break; }
    const all = [p.c, ...(p.w || [])];
    if (typeof p.q !== "string" || typeof p.ex !== "string" || typeof p.c !== "string" || !p.why) { bad(`${S.key} t${tier}: shape`); break; }
    if (!Array.isArray(p.w) || p.w.length !== 3 || new Set(all).size !== 4) { bad(`${S.key} t${tier}: choices ${JSON.stringify(all)}`); break; }
    if (all.some(x => typeof x !== "string" || !x.trim() || junk.test(x)) || junk.test(p.q + p.ex + p.why)) { bad(`${S.key} t${tier}: junk ${JSON.stringify(all)} ${p.q}`); break; }
    if (!Array.isArray(p.walk) || p.walk.length < 2 || p.walk.some(s => !Array.isArray(s) || s.length !== 2 || junk.test(s.join(" ")))) { bad(`${S.key} t${tier}: walk`); break; }
    if (p.walk.some(s => s[1].split(/\s+/).length > 10)) { bad(`${S.key} t${tier}: walk caption over 10 words: ${p.walk.map(s => s[1]).join(" | ")}`); break; }
  }
}
console.log(U.skills.map(s => s.key).join(" "));
console.log(fails ? fails + " FAILED" : "all ok");
process.exit(fails ? 1 : 0);
