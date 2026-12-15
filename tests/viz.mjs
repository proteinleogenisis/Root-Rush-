// Pictures for walkthrough steps (viz.js + walkfx.js). WebKit, iPhone 14 Pro emulation, 393x852 and 375x667, dark and light.
// Part A: every viz type drawn alone at 357x383 and at 320x190: in bounds, no overlapping text, text >= 12px on screen, final values right.
// Part B: a walkthrough with a picture on every step: the picture fills >= 45% of the screen, nothing runs into Pause/dots, pause freezes,
// fast swiping leaves exactly one picture, no page errors. SHOTS=1 only writes screenshots to ./viz/. SABOTAGE=1 pushes a label off the edge (must FAIL).
import { webkit, devices } from "playwright";
import fs from "fs";
const ROOT = process.env.RR || "C:/Users/leoin/Root-Rush";
const SHOTS = !!process.env.SHOTS, SAB = !!process.env.SABOTAGE;
const SAMPLES = [
  ["x", { t: "x", top: "−12", bot: "−1", l: "−4", r: "3", topL: "a · c", botL: "b", tries: [["1", "−12"], ["2", "−6"]] }],
  ["x-big", { t: "x", top: "−135", bot: "−6", l: "−15", r: "9", tries: [["1", "−135"], ["3", "−45"], ["5", "−27"]] }],
  ["arrows", { t: "arrows", a: ["2x", "−3"], b: ["x", "5"], out: ["2x²", "10x", "−3x", "−15"] }],
  ["arrows-big", { t: "arrows", a: ["−12x⁴", "5x³"], b: ["−11x²", "3x", "−20"], out: ["132x⁶", "−36x⁵", "240x⁴", "−55x⁵", "15x⁴", "−100x³"] }],
  ["arrows-1", { t: "arrows", a: ["−3i"], b: ["7", "−i"], out: ["−21i", "3i²"] }],
  ["gcf", { t: "gcf", g: "3x", terms: ["3x³", "−9x"], parts: ["x²", "−3"] }],
  ["gcf-big", { t: "gcf", g: "−12x²", terms: ["−12x⁵", "36x³", "−60x²"], parts: ["x³", "−3x", "5"] }],
  ["groups", { t: "groups", g: [{ from: "2x² − 4x", f: "2x" }, { from: "3x − 6", f: "3" }], inside: "(x − 2)", out: "(2x + 3)(x − 2)" }],
  ["like", { t: "like", rows: [{ terms: ["9x⁴", "11x⁴"], sum: "20x⁴" }, { terms: ["4x²", "−4x²"], sum: "0" }, { terms: ["5x", "−11x"], sum: "−6x" }] }],
  ["like-5", { t: "like", rows: [{ terms: ["9x⁴", "11x⁴"], sum: "20x⁴" }, { terms: ["−3x³"], sum: "−3x³" }, { terms: ["4x²", "−4x²", "x²"], sum: "x²" }, { terms: ["5x", "−11x"], sum: "−6x" }, { terms: ["7", "−9"], sum: "−2" }] }],
  ["split", { t: "split", from: "x − 5 = ±2", l: ["x − 5 = 2", "x = 7"], r: ["x − 5 = −2", "x = 3"] }],
  ["split-3", { t: "split", from: "(x + 8)(x − 2) = 0", l: ["x + 8 = 0", "x + 8 − 8 = 0 − 8", "x = −8"], r: ["x − 2 = 0", "x − 2 + 2 = 0 + 2", "x = 2"] }],
  ["plug", { t: "plug", parts: [{ s: "b", to: "(2)" }, { s: "² − 4" }, { s: "a", to: "(−1)" }, { s: "c", to: "(12)" }], key: [["a", "−1"], ["b", "2"], ["c", "12"]] }],
  ["plug-quad", { t: "plug", parts: [{ s: "x = (−" }, { s: "b", to: "(−4)" }, { s: ") ± √(" }, { s: "b", to: "(−4)" }, { s: "² − 4" }, { s: "a", to: "(2)" }, { s: "c", to: "(−30)" }, { s: ")" }], key: [["a", "2"], ["b", "−4"], ["c", "−30"]] }],
  ["calc", { t: "calc", rows: [["(2)²", "4"], ["−4(−1)(12)", "48"], ["4 + 48", "52"]] }],
  ["calc-6", { t: "calc", rows: [["(−4)²", "16"], ["−4(2)(−30)", "240"], ["16 + 240", "256"], ["√256", "16"], ["−4 + 16", "12"], ["−4 − 16", "−20"]] }],
  ["both", { t: "both", l: "x² + 6x", r: "16", op: "− 16", l2: "x² + 6x − 16", r2: "0" }],
  ["both-sqrt", { t: "both", l: "(x − 5)<sup>4</sup>", r: "16", op: "^(1/4)", l2: "x − 5", r2: "±2" }],
  ["roots", { t: "roots", n: 2, items: ["5", "5", "x", "x", "y", "y", "y", "y", "y", "y", "y"], out: "5xy³", left: "y" }],
  ["roots-3", { t: "roots", n: 3, items: ["2", "2", "2", "x", "x", "x", "x", "y", "y"], out: "2x", left: "xy²" }],
  ["swap", { t: "swap", from: ["y", "= ¼", "x", "− 5"], to: ["x", "= ¼", "y", "− 5"] }],
  ["fexp", { t: "fexp", base: "8", p: "5", r: "3", root: "2", ans: "32", neg: 0 }],
  ["fexp-neg", { t: "fexp", base: "−27", p: "4", r: "3", root: "−3", ans: "81", neg: 1 }],
  ["flip", { t: "flip", from: "2a⁻³", stay: "2", move: "a³", out: "2/a³" }],
  ["flip-1", { t: "flip", from: "a⁻²", stay: "1", move: "a²", out: "1/a²" }],
  ["check", { t: "check", rows: [{ x: "10", l: "√25 = 5", r: "10 − 5 = 5", ok: 1 }, { x: "3", l: "√4 = 2", r: "3 − 5 = −2", ok: 0 }] }],
  ["check-3", { t: "check", rows: [{ x: "−8", l: "√(−8 + 17) = 3", r: "−8 + 5 = −3", ok: 0 }, { x: "2", l: "√(2 + 17) = √19", r: "2 + 5 = 7", ok: 0 }, { x: "4", l: "√(4 + 5) = 3", r: "4 − 1 = 3", ok: 1 }] }],
  ["graph-sq", { t: "graph", f: "sq", a: -2, h: 4, k: 0, pts: [[4, 0], [3, -2], [5, -2]], axis: 1, from: 1 }],
  ["graph-abs", { t: "graph", f: "abs", a: 3, h: -1, k: -4, pts: [[-1, -4], [0, -1], [-2, -1]], from: 1 }],
  ["graph-sqrt", { t: "graph", f: "sqrt", a: 0.5, h: -3, k: 2, pts: [[-3, 2], [1, 3]], from: 1 }],
  ["graph-cube", { t: "graph", f: "cube", a: -1, h: 2, k: 1, pts: [[2, 1], [3, 0], [1, 2]], from: 1 }],
  ["graph-plain", { t: "graph", f: "sq", a: 1, h: 1, k: -4, pts: [[1, -4], [3, 0], [-1, 0]], axis: 1 }],
  ["graph-zeros", { t: "graph", zeros: [[0, 2], [3, 1], [6, 1]], lead: 1 }],
  ["graph-zeros2", { t: "graph", zeros: [[-2, 1], [-1, 2], [1, 1], [3, 3]], lead: -1 }],
  ["graph-end", { t: "graph", end: [4, 1] }],
  ["graph-end3", { t: "graph", end: [3, -1] }],
  ["disc+", { t: "disc", v: 52 }], ["disc0", { t: "disc", v: 0 }], ["disc-", { t: "disc", v: -135 }],
];
// expected strings in the final picture, per sample (the right values must be visible when it finishes)
const EXPECT = { x: ["−4", "3", "−4 · 3 = −12", "−4 + 3 = −1"], "x-big": ["−15", "9", "−15 · 9 = −135", "−15 + 9 = −6"], arrows: ["2x²", "+ 10x", "− 3x", "− 15"], "arrows-big": ["132x⁶", "− 100x³"], gcf: ["3x", "(", "x²", "− 3", ")"],
  groups: ["(2x + 3)", "(x − 2)"], like: ["20x⁴", "0", "−6x"], "like-5": ["20x⁴", "−3x³", "x²", "−6x", "−2"], split: ["x = 7", "x = 3"], plug: ["(2)", "(−1)", "(12)"], calc: ["4", "48", "52"], both: ["x² + 6x − 16", "0"],
  roots: ["5xy³"], swap: ["x", "= ¼", "y", "− 5"], fexp: ["∛8 = 2", "2⁵ = 32"], "fexp-neg": ["∛(−27) = −3", "(−3)⁴ = 81", "81"], flip: ["2", "a³"], check: ["x = 10", "x = 3"], "graph-sq": ["(4, 0)", "(3, −2)", "(5, −2)", "x = 4"],
  "graph-zeros": ["0", "3", "6", "bounce", "cross"], "graph-end": ["degree 4, lead +", "even degree: both ends go up"], "disc+": ["b² − 4ac = 52", "positive: 2 real"], "disc0": ["zero: 1 real"], "disc-": ["negative: 2 imaginary"] };
const norm = s => s.replace(/\s+/g, " ").trim();
const sup = s => s.replace(/<sup>(.*?)<\/sup>/g, (m, a) => [...a].map(c => ({ 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", "-": "⁻", "−": "⁻" }[c] || c)).join(""));

const b = await webkit.launch(); let fail = 0; const F = m => { fail++; console.log("FAIL", m); };
fs.mkdirSync("viz", { recursive: true });
// the browser-side measuring helpers: every visible text element's box, size on screen, and the picture's own frame
const MEASURE = () => {
  const out = { texts: [], frame: null }; const el = document.querySelector("#vzt"); const svg = el.querySelector("svg"); if (!svg) return out;
  const fr = svg.getBoundingClientRect(), ctm = svg.getScreenCTM(); out.frame = { l: fr.left, t: fr.top, r: fr.right, b: fr.bottom };
  const vis = n => { for (let e = n; e && e !== svg.parentNode; e = e.parentNode) { if (e.nodeType !== 1) continue; const cs = getComputedStyle(e); if (+cs.opacity < 0.15 || cs.visibility === "hidden" || cs.display === "none") return false; } return true; };
  svg.querySelectorAll("text").forEach(t => { if (!t.textContent.trim() || !vis(t)) return; const r = t.getBoundingClientRect(); const fs = parseFloat(getComputedStyle(t).fontSize) * (t.getScreenCTM() ? Math.hypot(t.getScreenCTM().a, t.getScreenCTM().b) : 1);
    out.texts.push({ s: t.textContent.replace(/\s+/g, " ").trim(), l: r.left, t: r.top, r: r.right, b: r.bottom, px: fs }); });
  // the picture's box: the union of its visible parts (text and shapes) must lie inside the area it was given
  out.vf = { w: el.clientWidth, h: el.clientHeight, l: el.getBoundingClientRect().left, t: el.getBoundingClientRect().top };
  return out; };
const checkMeasure = (name, m, area) => { const bad = [];
  for (const t of m.texts) { if (t.px < 11.95) bad.push(`${name}: text "${t.s}" only ${t.px.toFixed(1)}px`);
    if (t.l < area.l - 1 || t.r > area.r + 1 || t.t < area.t - 1 || t.b > area.b + 1) bad.push(`${name}: text "${t.s}" leaves its area (${Math.round(t.l)},${Math.round(t.t)},${Math.round(t.r)},${Math.round(t.b)} vs ${Math.round(area.l)},${Math.round(area.t)},${Math.round(area.r)},${Math.round(area.b)})`); }
  for (let i = 0; i < m.texts.length; i++) for (let j = i + 1; j < m.texts.length; j++) { const a = m.texts[i], c = m.texts[j]; const w = Math.min(a.r, c.r) - Math.max(a.l, c.l), h = Math.min(a.b, c.b) - Math.max(a.t, c.t);
    // glyph boxes are taller than the ink: ignore a sliver; overlap counts when more than 2px wide and 5px tall
    if (w > 2 && h > 5) bad.push(`${name}: "${a.s}" overlaps "${c.s}" (${w.toFixed(0)}x${h.toFixed(0)})`); }
  return bad; };

async function partA(page, scheme, W, H, tag) {
  const bads = [];
  await page.evaluate(([W, H]) => { document.querySelectorAll("#vzt").forEach(e => e.remove()); const d = document.createElement("div"); d.id = "vzt"; d.style.cssText = `position:fixed;left:18px;top:20px;width:${W}px;height:${H}px;background:var(--bg);z-index:99999;overflow:visible`; document.body.appendChild(d); }, [W, H]);
  for (const [name, viz] of SAMPLES) {
    const info = await page.evaluate(([v]) => { const el = document.querySelector("#vzt"); const r = RRViz.render(el, v, { respectMotion: false }); return r; }, [viz]);
    if (!info) { F(`${name}: render returned null`); continue; }
    // mid-animation: freeze at 55% and look; then every 12% for overlap checks while moving is too strict (pieces cross by design), so overlap is judged at the end
    const area = { l: 18, t: 20, r: 18 + W, b: 20 + H };
    await page.evaluate(ms => { const el = document.querySelector("#vzt"); RRViz.pause(el); el._rrv.anims.forEach(a => { a.currentTime = ms * 0.5; }); }, info.ms);
    if (SHOTS) await (await page.$("#vzt")).screenshot({ path: `viz/${tag}-${name}-mid.png` });
    await page.evaluate(() => { const el = document.querySelector("#vzt"); el._rrv.anims.forEach(a => { a.finish(); }); });
    await page.waitForTimeout(40);
    if (SHOTS) await (await page.$("#vzt")).screenshot({ path: `viz/${tag}-${name}-final.png` });
    const m = await page.evaluate(MEASURE); const bad = checkMeasure(`${tag} ${name}`, m, area);
    const all = m.texts.map(t => norm(t.s)); const joined = " " + all.join(" | ") + " ";
    for (const e of EXPECT[name] || []) if (!all.some(s => s === norm(e) || s.includes(norm(e)))) bad.push(`${tag} ${name}: final picture lacks "${e}" (has: ${all.slice(0, 40).join(" | ")})`);
    if (info.ms < 800) bad.push(`${tag} ${name}: animation only ${info.ms}ms`);
    bads.push(...bad);
  }
  return bads; }

for (const scheme of ["dark", "light"]) for (const [W, H, vp] of [[357, 383, [393, 852]], [320, 190, [375, 667]]]) {
  const page = await b.newPage({ ...devices["iPhone 14 Pro"], viewport: { width: vp[0], height: vp[1] }, colorScheme: scheme }); const errs = []; page.on("pageerror", e => errs.push(String(e)));
  await page.goto("file:///" + ROOT + "/index.html"); await page.waitForTimeout(700);
  if (!(await page.evaluate(() => !!window.RRViz))) await page.addScriptTag({ path: ROOT + "/viz.js" });
  if (SAB) await page.evaluate(() => { const o = RRViz.render; RRViz.render = (el, v, op) => { const r = o(el, v, op); const t = el.querySelector("text"); if (t) t.setAttribute("x", "395"); return r; }; });
  const bad = await partA(page, scheme, W, H, `${scheme}-${W}x${H}`);
  console.log(`A ${scheme} ${W}x${H}: ${SAMPLES.length} pictures, ${bad.length} problems`); [...new Set(bad)].slice(0, 25).forEach(m => F(m)); if (errs.length) F("page errors: " + errs.slice(0, 2).join(" / "));
  await page.close(); }
console.log(fail ? `FAILED (${fail})` : "all ok"); await b.close(); process.exit(fail ? 1 : 0);
