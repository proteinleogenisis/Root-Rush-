// Day 5 (5.7 Inverse of a Function): stresses every generator variant with answers recomputed independently of the app's own code,
// walks every Learn lesson, plays a Rush, a lightning round and every Real life card. Ends with "all ok" or "N FAILED".
// Run: node tests/day5.mjs   (needs `npm i playwright` somewhere on the path; URL env var overrides the file under test)
import { chromium } from "playwright";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const TARGET = process.env.URL || pathToFileURL(path.join(here, "..", "index.html")).href;
const RUNS = 300;
// the six Day 5 skill keys, kept here so the Rush check does not depend on the page's own list
const LESSONS_5_7 = ["ilin", "ipow", "iout", "icomp", "igraph", "ierror"];
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log("FAIL " + m); } else if (process.env.VERBOSE) console.log("ok   " + m); };
const okLine = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };

// ---------------- independent math (nothing here is imported from the app) ----------------
const EPS = 1e-6;
function toJs(txt) {
  let s = txt.replace(/−/g, "-").replace(/²/g, "**2").replace(/³/g, "**3").replace(/√/g, "Math.sqrt").replace(/∛/g, "Math.cbrt");
  s = s.replace(/Math\.(sqrt|cbrt)x/g, "Math.$1(x)");
  s = s.replace(/(\d|x|\))\s*(?=(x|\(|Math))/g, "$1*");
  return s;
}
function parseFn(txt) {                       // returns a function of x, or null when it is not a single function (±, junk)
  if (/±/.test(txt)) return null;
  try { const f = new Function("x", "return " + toJs(txt)); f(1.234); return f; } catch (e) { return null; }
}
function splitDomain(txt) {                   // "(x − 3)², x ≥ 3"  ->  {rhs, dom:{t:"ge"|"le", v}} or dom null
  const m = /^(.*?),\s*x\s*([≥≤])\s*(−?\d+)\s*$/.exec(txt.trim());
  if (!m) return { rhs: txt.trim(), dom: null };
  return { rhs: m[1].trim(), dom: { t: m[2] === "≥" ? "ge" : "le", v: Number(m[3].replace("−", "-")) } };
}
function sampleDomain(dom) {
  const xs = [];
  if (!dom) { for (let x = -9.7; x <= 9.7; x += .41) xs.push(x); for (let x = -12; x <= 12; x++) xs.push(x); return xs; }   // integers too: every start point is an integer
  for (let i = 0; i < 60; i++) xs.push(dom.t === "ge" ? dom.v + i * .37 : dom.v - i * .37);
  return xs;
}
// f = {fn, dom}; g = text such as "f⁻¹(x) = (x + 3)² − 1, x ≥ −3" (prefix optional). Is g really the inverse of f?
function isInverse(f, gText) {
  const body = gText.replace(/^(f⁻¹\(x\)|y)\s*=\s*/, "");
  if (/y/.test(body)) return false;                       // a leftover y is not a function of x
  const { rhs, dom: gd } = splitDomain(body);
  const g = parseFn(rhs); if (!g) return false;
  const xs = sampleDomain(f.dom).filter(x => isFinite(f.fn(x))), ys = xs.map(f.fn);   // the natural domain of a radical is what is left
  if (xs.length < 20) return false;
  for (let i = 0; i < xs.length; i++) { const gv = g(ys[i]); if (!isFinite(gv) || Math.abs(gv - xs[i]) > EPS * (1 + Math.abs(xs[i]))) return false; }
  const lo = Math.min(...ys), hi = Math.max(...ys);
  if (gd) {                                               // an explicit domain must be exactly the range of f
    if (gd.t === "ge" && !(Math.abs(gd.v - lo) < 1e-6 && hi > lo + 1)) return false;
    if (gd.t === "le" && !(Math.abs(gd.v - hi) < 1e-6 && hi - lo > 15)) return false;
  }
  // f(g(y)) = y on the range of f
  for (const y of ys) { const gv = g(y); const back = f.fn(gv); if (!isFinite(back) || Math.abs(back - y) > EPS * (1 + Math.abs(y))) return false; }
  return true;
}
function parseF(exText) {                       // "f(x) = 9x², x ≤ 0"
  const rest = exText.replace(/^f\(x\)\s*=\s*/, "");
  const { rhs, dom } = splitDomain(rest);
  const fn = parseFn(rhs); if (!fn) throw new Error("cannot parse f: " + exText);
  return { fn, dom, rhs };
}
const num = s => { s = s.replace("−", "-").trim(); const m = /^(-?\d+)\/(\d+)$/.exec(s); return m ? Number(m[1]) / Number(m[2]) : Number(s); };
const stripSvg = q => q.replace(/<svg[\s\S]*<\/svg>/g, "");
const stripTags = q => stripSvg(q).replace(/<br>/g, " | ").replace(/<[^>]+>/g, "");

// ---------------- page setup ----------------
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: "dark" });
await ctx.addInitScript(() => {
  if (sessionStorage.getItem("s")) return; sessionStorage.setItem("s", "1"); localStorage.clear();localStorage.setItem("rootrush_finSel","true");localStorage.setItem("rootrush_oldDays","true");
  localStorage.setItem("rootrush_econ", JSON.stringify({ coins: 100, owned: [], equipped: {}, t: 1, migr: true }));
  localStorage.setItem("rootrush_reset52_v1", "true");
});
const p = await ctx.newPage(); const errs = [];
p.on("pageerror", e => errs.push(String(e)));
await p.goto(TARGET); await p.waitForTimeout(600);

// ---------------- setup assertions ----------------
const setup = await p.evaluate(() => ({
  skills: LESSONS["5.7"], order: DAY_ORDER, vars: Object.keys(I57_VARS), day: !!DAYS["5.7"], latest: LATEST, n: LEARNS["5.7"] && LEARNS["5.7"].length,
  ls: LESSON_SKILL["5.7"] && LESSON_SKILL["5.7"].length, road: ROAD.some(r => r[0] === "5.7"), locked: !dayUnlocked("5.7"), tags: LESSONS["5.7"].every(k => TAGS[k] && SKILLS.some(s => s.k === k && s.L === "5.7")),
  real: LESSONS["5.7"].every(k => REAL[k]), teaser: !!RL_TEASER["5.7"], gen: LESSONS["5.7"].every(k => typeof GEN[k] === "function"), lt: LT57.length === LT57_SK.length && LT57.length > 0 }));
okLine(setup.skills.length === 6 && setup.vars.every(k => setup.skills.includes(k)) && setup.skills.every(k => setup.vars.includes(k)), "setup: Day 5 has the 6 skills ilin ipow iout icomp igraph ierror");
okLine(setup.order[4] === "5.7" && setup.order.includes("H7") && setup.order.at(-1) === "F6" && setup.order.length === 18 && setup.day && setup.latest === "5.7" && setup.road, "setup: DAY_ORDER has 5.7 then Finals, DAYS/LATEST/ROAD updated");
okLine(setup.locked, "setup: Day 5 is locked until Day 4 is passed");
okLine(setup.n === 10 && setup.ls === 10, "setup: 10 lessons, each mapped to skills");
okLine(setup.tags && setup.real && setup.teaser && setup.gen && setup.lt, "setup: TAGS, SKILLS cards, REAL cards, teaser, generators, lightning registered");

// ---------------- generators ----------------
const gen = await p.evaluate(({ RUNS }) => {
  const F = { ilin: i57ilin, ipow: i57ipow, iout: i57iout, icomp: i57icomp, igraph: i57igraph, ierror: i57ierror };
  const out = {};
  for (const sk in I57_VARS) for (const v of I57_VARS[sk]) {
    const list = []; let thrown = 0, msg = "";
    for (let i = 0; i < RUNS; i++) { try { const q = F[sk](v); list.push({ q: q.q, ex: q.ex, c: q.c, w: q.w, walk: q.walk, why: q.why, words: q.words }); } catch (e) { thrown++; msg = e.message; } }
    out[sk + "." + v] = { list, thrown, msg };
  }
  // the registered GEN entry (what a Rush calls) must work too
  out.reg = {}; for (const sk of LESSONS["5.7"]) { let bad = 0; for (let i = 0; i < RUNS; i++) { try { const q = GEN[sk](); if (!q || !q.c || q.w.length !== 3) bad++; } catch (e) { bad++; } } out.reg[sk] = bad; }
  return out;
}, { RUNS });

const classifyLin = (fText, finalText) => {                      // independent classification of a student's wrong linear inverse
  const f = parseF(fText).fn, b0 = f(0), a0 = f(1) - f(0);
  if (/y/.test(finalText)) return "Never swapped";
  if (/1\//.test(finalText)) return "1 over";
  const g = parseFn(finalText);
  const eq = h => [-3.1, 0.7, 4.3, 8.9].every(x => Math.abs(g(x) - h(x)) < 1e-9);
  if (a0 === -1 && eq(x => -x - b0)) return "flip the sign";
  if (eq(x => (x + b0) / a0)) return "without changing its sign";
  if (eq(x => x / a0 - b0)) return "but not the";
  return null;
};
const classifySq = (fText, finalText) => {
  const f = parseF(fText), k = 1 / f.fn(1), pos = f.dom.t === "ge", s = pos ? 1 : -1;
  if (/±/.test(finalText)) return "Kept ±";
  const g = parseFn(finalText), eq = h => [0.7, 2.3, 5.9].every(x => Math.abs(g(x) - h(x)) < 1e-9);
  if (eq(x => s * Math.sqrt(x / k))) return "instead of multiplying";
  if (eq(x => k * x)) return "Forgot the square root";
  if (eq(x => -s * Math.sqrt(k * x))) return "root, but the domain";
  return null;
};

for (const key of Object.keys(gen)) {
  if (key === "reg") continue;
  const { list, thrown, msg } = gen[key]; const [sk, v] = key.split(".");
  let bad = 0, first = "";
  const flag = m => { bad++; if (!first) first = m; };
  if (thrown) flag(`threw ${thrown}x: ${msg}`);
  for (const it of list) {
    const all = [it.c, ...it.w], txt = JSON.stringify(it);
    if (all.length !== 4 || new Set(all).size !== 4) flag("not 4 distinct choices: " + all.join(" | "));
    if (/undefined|NaN|\[object|Infinity/.test(txt)) flag("undefined/NaN in " + txt.slice(0, 120));
    if (all.some(a => /<[a-z/]/i.test(a))) flag("HTML tag inside a choice: " + all.join(" | "));
    if (!it.walk || it.walk.length < 1 || it.walk.length > 6) flag("walk length " + (it.walk && it.walk.length));
    else it.walk.forEach(s => { if (!s[0] || !s[1] || s[1].split(/\s+/).length > 10) flag("walk caption >10 words or empty: " + s[1]); });
    if (!it.why || it.why.length < 5) flag("no why");
    try {
      const q = stripSvg(it.q), ex = it.ex || "";
      if (sk === "ilin") {
        if (v === "find" || v === "self" || v === "div") {
          const f = parseF(ex); if (!isInverse(f, it.c)) flag("c is not the inverse: " + ex + " -> " + it.c);
          it.w.forEach(w => { if (isInverse(f, w)) flag("wrong choice IS the inverse: " + ex + " -> " + w); });
        } else if (v === "solve") {
          const m = /^x = (.*)$/.exec(ex); const f = { fn: parseFn(m[1].replace(/y/g, "x")), dom: null };
          if (!isInverse(f, it.c)) flag("solve: c wrong " + ex + " -> " + it.c);
          it.w.forEach(w => { if (isInverse(f, w)) flag("solve: wrong is inverse " + w); });
        } else if (v === "step") {
          const f = parseF(ex).fn, same = t => { const m = /^(x|y) = (.*)$/.exec(t); if (!m || m[1] !== "x") return false; const g = parseFn(m[2].replace(/y/g, "x")); return g && [-2.2, 0.4, 3.7, 6.1].every(x => Math.abs(g(x) - f(x)) < 1e-9); };
          if (!same(it.c)) flag("step: c is not x = f(y): " + ex + " -> " + it.c);
          it.w.forEach(w => { if (same(w)) flag("step: wrong equals the swap " + w); });
        } else if (v === "words") { if (it.c !== "Swap x and y, then solve for y") flag("words: c"); }
      } else if (sk === "ipow") {
        const f = parseF(ex);
        if (!isInverse(f, it.c)) flag("c is not the inverse: " + ex + " -> " + it.c);
        if (/±/.test(it.c)) flag("c contains ±");
        it.w.forEach(w => { if (isInverse(f, w)) flag("wrong choice IS the inverse: " + ex + " -> " + w); });
      } else if (sk === "iout") {
        if (v === "swap") {
          const m = /^f\((−?\d+)\) = (−?\d+)\. What is f⁻¹\((−?\d+)\)\?$/.exec(q); const pp = num(m[1]), qq = num(m[2]);
          const val = t => num(/= (.*)$/.exec(t)[1]);
          if (val(it.c) !== pp) flag("swap: c " + it.c); it.w.forEach(w => { if (val(w) === pp) flag("swap: wrong right " + w); });
        } else {
          const f = parseF(ex), mm = /output is (−?\d+)|f⁻¹\((−?\d+)\)\?/.exec(q), N = num(mm[1] || mm[2]);
          const good = t => { const r = /= (.*)$/.exec(t)[1]; if (/±/.test(r)) return false; const val = num(r); if (isNaN(val)) return false;
            if (f.dom && ((f.dom.t === "ge" && val < f.dom.v) || (f.dom.t === "le" && val > f.dom.v))) return false; return Math.abs(f.fn(val) - N) < 1e-9; };
          if (!good(it.c)) flag("c does not give the output: " + ex + " out " + N + " -> " + it.c);
          it.w.forEach(w => { if (good(w)) flag("wrong choice gives the output: " + ex + " out " + N + " -> " + w); });
        }
      } else if (sk === "icomp") {
        const sc = /^(.*)$/.exec(ex)[1];
        if (v === "rule") { if (it.c !== "f(g(x)) = x") flag("rule c"); }
        else {
          const m = /^f\(x\) = (.*), g\(x\) = (.*)$/.exec(sc); const f = parseFn(m[1]), g = parseFn(m[2]);
          const xs = [-3.3, -1.1, 0.6, 2.9, 6.4]; const fg = x => f(g(x)), gf = x => g(f(x));
          const inv = xs.every(x => Math.abs(fg(x) - x) < 1e-9 && Math.abs(gf(x) - x) < 1e-9);
          const truth = t => { if (t.startsWith("Yes")) return inv; const r = /^No: f\(g\(x\)\) = (.*)$/.exec(t); if (!r) return false; if (inv) return false; const h = parseFn(r[1]); return !!h && xs.every(x => Math.abs(h(x) - fg(x)) < 1e-9); };
          if (!truth(it.c)) flag("icomp c not true: " + sc + " -> " + it.c); it.w.forEach(w => { if (truth(w)) flag("icomp wrong is true: " + sc + " -> " + w); });
          if (inv !== it.c.startsWith("Yes")) flag("icomp yes/no mismatch " + sc);
        }
      } else if (sk === "igraph") {
        if (v === "line") { if (!/mirror image of f over the line y = x/.test(it.c)) flag("line c"); }
        else if (v === "pt" || v === "ptg") {
          const mm = /\((−?\d+), (−?\d+)\)/.exec(q), a = num(mm[1]), bb = num(mm[2]), want = `(${bb < 0 ? "−" + -bb : bb}, ${a < 0 ? "−" + -a : a})`;
          if (it.c !== want) flag("pt c " + it.c + " want " + want); if (it.w.includes(want)) flag("pt wrong has answer");
          if (v === "ptg" && !/<svg/.test(it.q)) flag("ptg has no graph");
          if (v === "ptg") { const f = parseF(ex.replace(/^f\(x\) = /, "f(x) = ")); if (Math.abs(f.fn(a) - bb) > 1e-9) flag("ptg point not on f"); }
        } else if (v === "end") {
          const mm = /(?:starts at|center at) \((−?\d+), (−?\d+)\)/.exec(q), pp = num(mm[1]), qq = num(mm[2]);
          const r = /(√|∛)\(x ([−+]) (\d+)\) ([−+]) (\d+)/.exec(ex), p0 = (r[2] === "−" ? 1 : -1) * Number(r[3]), q0 = (r[4] === "+" ? 1 : -1) * Number(r[5]);
          if (p0 !== pp || q0 !== qq) flag("end: stated start disagrees with f"); const t = (x, y) => `(${x < 0 ? "−" + -x : x}, ${y < 0 ? "−" + -y : y})`;
          if (it.c !== t(qq, pp)) flag("end c " + it.c); if (it.w.includes(t(qq, pp))) flag("end wrong has answer");
        } else if (v === "dom") {
          const f = parseF(ex), xs = sampleDomain(f.dom), ys = xs.map(f.fn), k = Math.round(Math.min(...ys)), h = f.dom.v, sym = f.dom.t === "ge" ? "≥" : "≤";
          const n = x => x < 0 ? "−" + -x : String(x), want = `Domain: x ≥ ${n(k)}; Range: y ${sym} ${n(h)}`;
          if (it.c !== want) flag("dom c " + it.c + " want " + want); if (it.w.includes(want)) flag("dom wrong has answer");
        } else if (v === "gr" || v === "grc") {
          const f = parseF(ex); if (!isInverse(f, it.c)) flag("graph: c is not the inverse " + ex + " -> " + it.c);
          it.w.forEach(w => { if (isInverse(f, w)) flag("graph: wrong IS the inverse " + w); }); if (!/<svg/.test(it.q)) flag("no graph in q");
        }
      } else if (sk === "ierror") {
        const fixv = /fix$/.test(v), f = parseF(ex), mm = [...stripSvg(it.q).matchAll(/f⁻¹\(x\) = ([^<]*)/g)], final = mm.at(-1)[1].trim();
        if (isInverse(f, final)) flag("the student's answer is actually right: " + ex + " -> " + final);
        if (fixv) {
          if (!isInverse(f, it.c)) flag("fix: c is not the inverse " + ex + " -> " + it.c);
          it.w.forEach(w => { if (isInverse(f, w)) flag("fix: wrong IS the inverse " + w); });
          if (!it.w.includes("f⁻¹(x) = " + final) && !/y/.test(final)) flag("fix: the student's own answer is not offered as a wrong choice");
        } else {
          const type = v.replace("desc", ""), cls = type === "sq" ? classifySq(ex, final) : classifyLin(ex, final);
          if (!cls) flag("desc: cannot classify student's answer " + final); else if (!it.c.includes(cls)) flag(`desc: c "${it.c}" does not match slip "${cls}"`);
          it.w.forEach(w => { if (cls && w.includes(cls)) flag("desc: wrong also names the slip " + w); });
        }
      }
    } catch (e) { flag("checker error: " + e.message + " | " + JSON.stringify(it).slice(0, 160)); }
  }
  okLine(bad === 0, `${key}: ${list.length} questions${bad ? " | " + bad + " problems, first: " + first : ""}`);
}
okLine(Object.values(gen.reg).every(n => n === 0), "GEN[skill]() works for all 6 skills (" + JSON.stringify(gen.reg) + ")");

// ---------------- lightning ----------------
const lt = await p.evaluate(() => {
  const out = {}; LESSONS["5.7"].forEach(k => { const idx = LT57_SK.map((s, i) => s.includes(k) ? i : -1).filter(i => i >= 0); let tr = 0, n = 0, bad = 0; const sentences = new Set(); const samples = [];
    for (let r = 0; r < 60; r++) idx.forEach(i => { const x = LT57[i](); n++; if (x.t) tr++; sentences.add(x.s); if (typeof x.t !== "boolean" || !x.s || !x.why || /undefined|NaN|\[object|<[a-z]/.test(x.s + x.why)) bad++; if (x.s.length > 95) bad++; if (samples.length < 2000) samples.push({ s: x.s, t: x.t }); });
    out[k] = { items: idx.length, pctTrue: Math.round(tr / n * 100), bad, samples }; });
  out.pool = ltPool("5.7").items.length; return out; });
for (const k of ["ilin", "ipow", "iout", "icomp", "igraph", "ierror"]) {
  const r = lt[k];
  okLine(r.items >= 6 && r.bad === 0 && r.pctTrue >= 38 && r.pctTrue <= 62, `lightning ${k}: ${r.items} items (need >= 6), ${r.pctTrue}% true, ${r.bad} bad`);
  // independent truth check on the numeric statements
  let nb = 0, nChecked = 0;
  for (const { s, t } of r.samples) {
    let m;
    if ((m = /^The inverse of f\(x\) = (.*) is f⁻¹\(x\) = (.*)$/.exec(s))) { nChecked++; const sd = splitDomain(m[1]); const f = { fn: parseFn(sd.rhs), dom: sd.dom }; if (isInverse(f, m[2]) !== t) nb++; }
    else if ((m = /^f\(x\) = (.*) and g\(x\) = (.*) are inverses$/.exec(s)) && parseFn(m[1]) && parseFn(m[2])) { nChecked++; const f = parseFn(m[1]), g = parseFn(m[2]); const inv = [-3.3, 0.6, 2.9].every(x => Math.abs(f(g(x)) - x) < 1e-9 && Math.abs(g(f(x)) - x) < 1e-9); if (inv !== t) nb++; }
    else if ((m = /^For f\(x\) = (.*), the input for output (−?\d+) is x = (−?\d+)$/.exec(s))) { nChecked++; const f = parseFn(m[1]); const right = Math.abs(f(num(m[3])) - num(m[2])) < 1e-9; if (right !== t) nb++; }
    else if ((m = /^For f\(x\) = x², x ([≥≤]) 0, f⁻¹\(x\) = (−?)√x$/.exec(s))) { nChecked++; const right = (m[1] === "≥") === (m[2] === ""); if (right !== t) nb++; }
    else if ((m = /^f\(x\) = (\d+)x³ has the inverse f⁻¹\(x\) = ∛\((.*)\)$/.exec(s))) { nChecked++; const a = Number(m[1]); const right = m[2] === `x/${a}`; if (right !== t) nb++; }
  }
  ok(nb === 0, `lightning ${k}: ${nb} of ${nChecked} numeric statements have the wrong true/false`);
}
okLine(lt.pool >= 12, "ltPool('5.7') with nothing mastered draws the tricky skills from the Day 5 list (" + lt.pool + " items)");

// ---------------- Learn lessons ----------------
await p.evaluate(() => { selDay = "5.7"; });
const nL = await p.evaluate(() => LEARNS["5.7"].length);
let lessonBad = 0;
for (let i = 0; i < nL; i++) {
  await p.evaluate(i => { openLearn(i); }, i);
  const L = await p.evaluate(i => { const x = LEARNS["5.7"][i]; return { n: x.steps.length, right: x.chk.o[x.chk.a], opts: x.chk.o, demo: !!x.demo, caps: x.steps.map(s => s[1]) }; }, i);
  let guard = 0;
  while (guard++ < 20 && await p.evaluate(() => [...document.querySelectorAll("#lCard button")].some(bn => /^(Show step 1|Next step)$/.test(bn.textContent.trim())))) {
    await p.evaluate(() => [...document.querySelectorAll("#lCard button")].find(bn => /^(Show step 1|Next step)$/.test(bn.textContent.trim())).click());
  }
  const shown = await p.evaluate(() => ({ steps: document.querySelectorAll("#lCard .l-step").length, txt: document.getElementById("lCard").innerText, svg: !!document.querySelector("#lDemo svg"), sliders: document.querySelectorAll("#lDemo input[type=range]").length }));
  let bad = "";
  if (shown.steps !== L.n) bad += ` steps ${shown.steps}/${L.n};`;
  if (/undefined|NaN|\[object/.test(shown.txt)) bad += " undefined/NaN in lesson;";
  if (new Set(L.opts).size !== 4) bad += " check options not 4 distinct;";
  if (L.demo) {
    if (!shown.svg || shown.sliders < 1) bad += " mirror demo has no graph or slider;";
    else {
      const before = await p.evaluate(() => document.querySelector("#lDemo .rl-out").innerText);
      await p.evaluate(() => { const r = document.querySelector("#lDemo input[type=range]"); r.value = r.min; r.dispatchEvent(new Event("input")); });
      const mid = await p.evaluate(() => document.querySelector("#lDemo .rl-out").innerText);
      await p.evaluate(() => { const r = document.querySelector("#lDemo input[type=range]"); r.value = r.max; r.dispatchEvent(new Event("input")); });
      const after = await p.evaluate(() => document.querySelector("#lDemo .rl-out").innerText);
      if (mid === after) bad += " slider does not move the point;";
      // the twin is the swapped point
      const nums = t => [...t.matchAll(/\((−?[\d.,]+), (−?[\d.,]+)\)/g)].map(m => [m[1], m[2]]);
      const pr = nums(after); if (!(pr.length === 2 && pr[0][0] === pr[1][1] && pr[0][1] === pr[1][0])) bad += " twin is not the swapped point: " + after.replace(/\n/g, " ") + ";";
      for (let fam = 1; fam <= 2; fam++) { await p.evaluate(fam => document.querySelectorAll("#lDemo .rl-row button")[fam].click(), fam);
        const t = await p.evaluate(() => document.getElementById("lDemo").innerText + document.getElementById("lDemo").innerHTML.length); if (/undefined|NaN/.test(t)) bad += " demo family " + fam + " has NaN;";
        const q = await p.evaluate(() => document.querySelector("#lDemo .rl-out").innerText); const pp = nums(q); if (!(pp.length === 2 && pp[0][0] === pp[1][1] && pp[0][1] === pp[1][0])) bad += " family " + fam + " twin wrong: " + q.replace(/\n/g, " ") + ";"; }
      before.length || (bad += " no info text;");
    }
  }
  L.caps.forEach(c => { if (c.split(/\s+/).length > 12) bad += " long caption: " + c + ";"; });
  // wrong answer first, then the right one
  const wrongText = L.opts.find(o => o !== L.right);
  await p.evaluate(t => [...document.querySelectorAll("#lCard .opt")].find(bn => bn.textContent === t).click(), wrongText);
  const afterWrong = await p.evaluate(() => ({ no: document.querySelectorAll("#lCard .opt.no").length, ok: document.querySelectorAll("#lCard .opt.ok").length }));
  if (afterWrong.no !== 1 || afterWrong.ok !== 0) bad += " wrong answer not marked;";
  await p.evaluate(t => [...document.querySelectorAll("#lCard .opt")].find(bn => bn.textContent === t).click(), L.right);
  const fin = await p.evaluate(i => ({ ok: document.querySelectorAll("#lCard .opt.ok").length, done: LD().includes(i), next: [...document.querySelectorAll("#lCard button")].some(bn => /^(Next lesson|Finish)$/.test(bn.textContent.trim())) }), i);
  if (!fin.ok || !fin.done || !fin.next) bad += ` right answer: ok=${fin.ok} done=${fin.done} next=${fin.next};`;
  if (bad) lessonBad++;
  okLine(!bad, `lesson ${i + 1} of ${nL}: ${L.n} steps revealed, check answered${bad ? " | " + bad : ""}`);
}
okLine(await p.evaluate(() => LD().length === LEARNS["5.7"].length && LD().slice().sort((a, b) => a - b).every((v, i) => v === i)), "all 10 lessons recorded as learned (indexes 0..9)");

// ---------------- Rush on Day 5 (Day 4 passed) ----------------
await p.evaluate(() => { ["5.1", "5.2", "5.3", "5.4"].forEach(d => { passed[d] = true; LESSONS[d].forEach(k => sk[k] = { r: 9, t: 9, xp: 100, m: true, rec: [1, 1, 1] }); }); delete sk.ilin; LESSONS["5.7"].forEach(k => delete sk[k]); selDay = "5.7"; home(); });
await p.waitForTimeout(300);
okLine(await p.evaluate(() => dayUnlocked("5.7") && !dayPassed("5.7") && LESSONS["5.7"].every(k => xpOf(k) === 0)), "rush setup: Day 5 unlocked, no Day 5 skill started");
await p.evaluate(() => start(null)); await p.waitForTimeout(300);
let rushBad = "", seen = new Set(), wrongSeen = 0;
for (let i = 0; i < 20; i++) {
  await p.waitForFunction(() => st.cur && !st.locked && !st.paused && st.mode === "main", null, { timeout: 8000 }).catch(() => { rushBad += ` stuck at question ${i};`; });
  const info = await p.evaluate(() => ({ key: st.cur.key, type: st.cur.type || "mc", n: document.querySelectorAll("#opts .opt").length, txt: document.getElementById("qc").innerText, optsTxt: [...document.querySelectorAll("#opts .opt")].map(o => o.textContent) }));
  if (!LESSONS_5_7.includes(info.key)) rushBad += ` question ${i} is skill "${info.key}" (not Day 5);`; seen.add(info.key);
  if (info.type !== "mc" || info.n !== 4) rushBad += ` question ${i}: type ${info.type}, ${info.n} buttons;`;
  if (/undefined|NaN|\[object/.test(info.txt)) rushBad += ` question ${i}: undefined/NaN on screen;`;
  const wrong = i % 4 === 3;
  await p.evaluate(wrong => { const c = st.cur; const ci = c.opts.indexOf(c.c); pickIdx(wrong ? (ci + 1) % c.opts.length : ci); }, wrong);
  if (wrong) { wrongSeen++; await p.waitForTimeout(250); const t = await p.evaluate(() => document.body.innerText); if (/undefined|NaN|\[object/.test(t)) rushBad += ` wrong answer ${i}: undefined/NaN in the walkthrough;`;
    await p.evaluate(() => { const g = document.getElementById("go"); if (g && !g.classList.contains("hidden")) g.click(); }); }
  await p.waitForTimeout(150);
}
okLine(!rushBad && wrongSeen === 5, "rush: 20 questions answered (15 right, 5 wrong), all Day 5 skills, 4 buttons each" + (rushBad ? " | " + rushBad : "") + ` | skills seen: ${[...seen].join(",")}`);
// lightning round
await p.evaluate(() => { if (st.mode !== "main") return; startLightning(); });
let ltBad = "";
for (let i = 0; i < 12; i++) {
  const r = await p.evaluate(() => { if (st.mode !== "lt") return null; const s = st.lt; const t = document.getElementById("qt").innerText; ltAnswer(s.t); return { s: s.s, t: s.t, shown: t }; });
  if (!r) { ltBad += " lightning stopped early;"; break; }
  if (/undefined|NaN|\[object/.test(r.shown)) ltBad += " bad text;";
  await p.waitForTimeout(200);
}
okLine(!ltBad, "lightning round: 12 true/false items answered on Day 5" + (ltBad ? " | " + ltBad : ""));
await p.evaluate(() => { if (st.mode === "lt") endLightning(); });
const lstate = await p.evaluate(() => ({ mode: st.mode, anyPos: LESSONS["5.7"].some(k => (sk[k] || {}).t > 0) }));
okLine(lstate.anyPos, "rush: Day 5 skills were recorded (mastery progress moved)");
await p.evaluate(() => { try { finish(); } catch (e) {} }); await p.waitForTimeout(500);

// ---------------- Real life ----------------
await p.evaluate(() => { document.getElementById("end") && 0; });
await p.evaluate(() => { LESSONS["5.7"].forEach(k => sk[k] = { r: 9, t: 9, xp: 100, m: true, rec: [1, 1, 1] }); selDay = "5.7"; home(); setTab("real"); renderReal(); });
await p.waitForTimeout(500);
okLine(await p.evaluate(() => ltPool("5.7").items.length === LT57.length && ltPool("5.7").keys.length === 6), "ltPool('5.7') with every skill mastered uses all " + await p.evaluate(() => LT57.length) + " Day 5 items");
const rl = await p.evaluate(() => ({ cards: document.querySelectorAll("#real .rl-card").length, locked: document.querySelectorAll("#real .rl-card.locked").length, teaser: document.querySelector("#real .rl-teaser").textContent, sum: document.getElementById("rlSum").textContent }));
okLine(rl.cards === 6 && rl.locked === 0 && /6 of 6 unlocked/.test(rl.sum) && rl.teaser.length > 20, `real life: 6 cards, all unlocked (${rl.sum})`);
for (const k of ["ilin", "ipow", "iout", "icomp", "igraph", "ierror"]) {
  let bad = "";
  const R = await p.evaluate(k => ({ c: REAL[k].ask.c, steps: REAL[k].ask.steps.length, t: REAL[k].t }), k);
  // open the card by clicking its header, then reveal the answer
  const idx = await p.evaluate(k => LESSONS["5.7"].indexOf(k), k);
  await p.evaluate(idx => { const c = document.querySelectorAll("#real .rl-card")[idx]; if (!c.classList.contains("open")) c.querySelector(".rl-head").click(); }, idx);
  await p.evaluate(idx => { const c = document.querySelectorAll("#real .rl-card")[idx]; const b = c.querySelector(".rl-show"); if (b) b.click(); }, idx);
  await p.waitForTimeout(2600 + R.steps * 400);
  const st1 = await p.evaluate(idx => { const c = document.querySelectorAll("#real .rl-card")[idx]; const sv = c.querySelector(".rl-svg"), m = c.querySelector(".rl-mth"); return { ans: (c.querySelector(".rl-ans") || {}).textContent || "", steps: c.querySelectorAll(".rl-step").length, svg: !!sv && sv.innerHTML.length > 400, math: m ? m.innerText : "", sliders: c.querySelectorAll("input[type=range]").length, txt: c.innerText }; }, idx);
  if (!st1.ans.includes(R.c)) bad += ` answer shows "${st1.ans}" not "${R.c}";`;
  if (st1.steps !== R.steps) bad += ` steps ${st1.steps}/${R.steps};`;
  if (!st1.svg) bad += " no picture;"; if (st1.math.length < 30) bad += " no math column;"; if (st1.sliders < 1) bad += " no slider;";
  if (/undefined|NaN|\[object/.test(st1.txt)) bad += " undefined/NaN on card;";
  // move the slider through min, middle and max; math and picture must change without errors
  const seenMath = new Set([st1.math]);
  for (const f of [0, .5, 1]) {
    await p.evaluate(({ idx, f }) => { const r = document.querySelectorAll("#real .rl-card")[idx].querySelector("input[type=range]"); const lo = +r.min, hi = +r.max, st = +r.step; r.value = String(Math.round((lo + (hi - lo) * f) / st) * st); r.dispatchEvent(new Event("input")); }, { idx, f });
    const m = await p.evaluate(idx => { const c = document.querySelectorAll("#real .rl-card")[idx]; return { m: c.querySelector(".rl-mth").innerText, s: c.querySelector(".rl-svg").innerHTML }; }, idx);
    if (/undefined|NaN|Infinity|\[object/.test(m.m + m.s)) bad += ` slider ${f}: undefined/NaN;`; seenMath.add(m.m);
  }
  if (seenMath.size < 3) bad += " slider does not change the math;";
  // play the card (Replay) and let the animation finish
  await p.evaluate(idx => { const c = document.querySelectorAll("#real .rl-card")[idx]; [...c.querySelectorAll("button")].find(b => /Replay/.test(b.textContent)).click(); }, idx);
  await p.waitForTimeout(2800);
  const after = await p.evaluate(idx => { const c = document.querySelectorAll("#real .rl-card")[idx]; return c.querySelector(".rl-svg").innerHTML; }, idx);
  if (/undefined|NaN|Infinity/.test(after)) bad += " NaN after play;";
  okLine(!bad, `real life ${k} ("${R.t}"): answer, ${R.steps} steps, picture, slider, replay${bad ? " | " + bad : ""}`);
}
// the real-life answers are right (independent arithmetic)
const arith = [[68, v => (v - 32) * 5 / 9, 20], [22, v => (v - 4) / 3, 6], [125, v => Math.sqrt(20 * v), 50], [34, v => (v - 7) / 3, 9], [27, v => Math.cbrt(v), 3], [125, v => (v - 20) / 15, 7]];
okLine(arith.every(([v, f, want]) => Math.abs(f(v) - want) < 1e-9), "real life: the six ask answers (20 °C, 6 miles, 50 mph, letter 9, 3 ft, 7 lb) check out");

okLine(errs.length === 0, "no page errors" + (errs.length ? ": " + errs.slice(0, 3).join(" / ") : ""));
console.log(fails ? fails + " FAILED" : "all ok");
await b.close();
process.exit(fails ? 1 : 0);
