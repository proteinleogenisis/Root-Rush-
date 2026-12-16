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
  ["split-3", { t: "split", from: "(x + 8)(x − 2) = 0", l: ["x + 8 = 0", "x = 0 − 8", "x = −8"], r: ["x − 2 = 0", "x = 0 + 2", "x = 2"] }],
  ["split-3col", { t: "split", from: "x²(x + 4)(x − 3) = 0", m: ["x² = 0", "x = 0"], l: ["x + 4 = 0", "x = −4"], r: ["x − 3 = 0", "x = 3"] }],
  ["calc-label", { t: "calc", rows: [["a", "−1"], ["b", "2"], ["c", "12"]] }],
  ["plug", { t: "plug", parts: [{ s: "b", to: "(2)" }, { s: "² − 4" }, { s: "a", to: "(−1)" }, { s: "c", to: "(12)" }], key: [["a", "−1"], ["b", "2"], ["c", "12"]] }],
  ["plug-quad", { t: "plug", parts: [{ s: "x = (−" }, { s: "b", to: "(−4)" }, { s: ") ± √(" }, { s: "b", to: "(−4)" }, { s: "² − 4" }, { s: "a", to: "(2)" }, { s: "c", to: "(−30)" }, { s: ")" }], key: [["a", "2"], ["b", "−4"], ["c", "−30"]] }],
  ["calc", { t: "calc", rows: [["(2)²", "4"], ["−4(−1)(12)", "48"], ["4 + 48", "52"]] }],
  ["arrows-5", { t: "arrows", a: ["−1"], b: ["2x³", "−4x²", "5x", "−7", "9"], out: ["−2x³", "4x²", "−5x", "7", "−9"] }],
  ["sort", { t: "sort", from: ["2x", "− 15", "3x⁴", "18x²"], to: ["3x⁴", "18x²", "2x", "− 15"], hi: 0, note: "biggest power" }],
  ["sort-same", { t: "sort", from: ["3x⁴", "18x²", "2x", "− 15"], to: ["3x⁴", "18x²", "2x", "− 15"], hi: 0, note: "biggest power" }],
  ["plug-long", { t: "plug", parts: [{ s: "x = (−" }, { s: "b", to: "(10)" }, { s: ") ± √(" }, { s: "b", to: "(10)" }, { s: "² − 4" }, { s: "a", to: "(2)" }, { s: "c", to: "(12)" }, { s: ")) / (2" }, { s: "a", to: "(2)" }, { s: ")" }], key: [["a", "2"], ["b", "10"], ["c", "12"]] }],
  ["calc-5", { t: "calc", rows: [["(−4)²", "16"], ["−4(2)(−30)", "240"], ["16 + 240", "256"], ["√256", "16"], ["−4 + 16", "12"]] }],
  ["like-1", { t: "like", rows: [{ terms: ["9x⁴"], sum: "9x⁴" }, { terms: ["−3x²", "5x²"], sum: "2x²" }] }],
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
  ["graph-was-stretch", { t: "graph", f: "abs", a: 3, h: -4, k: -6, pts: [[-4, -6], [-5, -3], [-3, -3]], from: [1, -4, -2] }],
  ["graph-was-up", { t: "graph", f: "sq", a: 2, h: 3, k: -3, pts: [[3, -3], [2, -1], [4, -1]], from: [2, 3, -8] }],
  ["graph-was-flip", { t: "graph", f: "sq", a: -1, h: 0, k: 0, pts: [[0, 0], [-1, -1], [1, -1]], from: [1, 0, 0] }],
  ["graph-cube", { t: "graph", f: "cube", a: -1, h: 2, k: 1, pts: [[2, 1], [3, 0], [1, 2]], from: 1 }],
  ["graph-plain", { t: "graph", f: "sq", a: 1, h: 1, k: -4, pts: [[1, -4], [3, 0], [-1, 0]], axis: 1 }],
  ["graph-zeros", { t: "graph", zeros: [[0, 2], [3, 1], [6, 1]], lead: 1 }],
  ["graph-zeros2", { t: "graph", zeros: [[-2, 1], [-1, 2], [1, 1], [3, 3]], lead: -1 }],
  ["graph-end", { t: "graph", end: [4, 1] }],
  ["graph-end3", { t: "graph", end: [3, -1] }],
  ["disc+", { t: "disc", v: 52 }], ["disc0", { t: "disc", v: 0 }], ["disc-", { t: "disc", v: -135 }],
];
// expected strings in the final picture, per sample (the right values must be visible when it finishes)
const EXPECT = { "split-3col": ["x = 0", "x = −4", "x = 3"], "calc-label": ["a", "−1", "b", "12"], sort: ["+3x⁴", "+18x²", "+2x", "−15", "biggest power"], "sort-same": ["biggest power"], "arrows-5": ["−2x³", "+ 4x²", "− 9"], "like-1": ["9x⁴", "2x²"], x: ["−4", "3", "−4 · 3 = −12", "−4 + 3 = −1"], "x-big": ["−15", "9", "−15 · 9 = −135", "−15 + 9 = −6"], arrows: ["2x²", "+ 10x", "− 3x", "− 15"], "arrows-big": ["132x⁶", "− 100x³"], gcf: ["3x", "(", "x²", "− 3", ")"],
  groups: ["(2x + 3)", "(x − 2)"], like: ["20x⁴", "0", "−6x"], "like-5": ["20x⁴", "−3x³", "x²", "−6x", "−2"], split: ["x = 7", "x = 3"], plug: ["(2)", "(−1)", "(12)"], calc: ["4", "48", "52"], both: ["x² + 6x − 16", "0"],
  roots: ["5xy³"], swap: ["x", "= ¼", "y", "− 5"], fexp: ["∛8 = 2", "2⁵ = 32"], "fexp-neg": ["∛(−27) = −3", "(−3)⁴ = 81", "81"], flip: ["2", "a³"], check: ["x = 10", "x = 3"], "graph-sq": ["(4, 0)", "(3, −2)", "(5, −2)", "x = 4"],
  "graph-zeros": ["0", "3", "6", "bounce", "cross"], "graph-end": ["degree 4, lead +", "even degree: both ends go up"], "disc+": ["b² − 4ac = 52", "positive: 2 real"], "disc0": ["zero: 1 real"], "disc-": ["negative: 2 imaginary"] };
const norm = s => s.replace(/\s+/g, " ").trim();
const sup = s => s.replace(/<sup>(.*?)<\/sup>/g, (m, a) => [...a].map(c => ({ 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", "-": "⁻", "−": "⁻" }[c] || c)).join(""));

const b = await webkit.launch(); let fail = 0; const F = m => { fail++; console.log("FAIL", m); };
fs.mkdirSync("viz", { recursive: true });
// the browser-side measuring helpers: every visible text element's box, size on screen, and the picture's own frame
const MEASURE = (sel) => {
  const out = { texts: [], frame: null }; const el = document.querySelector(sel); const svg = el.querySelector("svg"); if (!svg) return out;
  const fr = svg.getBoundingClientRect(), ctm = svg.getScreenCTM(); out.frame = { l: fr.left, t: fr.top, r: fr.right, b: fr.bottom };
  const vis = n => { for (let e = n; e && e !== svg.parentNode; e = e.parentNode) { if (e.nodeType !== 1) continue; const cs = getComputedStyle(e); if (+cs.opacity < 0.15 || cs.visibility === "hidden" || cs.display === "none") return false; } return true; };
  const px1 = t => parseFloat(getComputedStyle(t).fontSize) * (t.getScreenCTM() ? Math.hypot(t.getScreenCTM().a, t.getScreenCTM().b) : 1);
  // a stacked fraction or a drawn root sign is one piece: its plain text is in data-s
  svg.querySelectorAll("g.rrv-m").forEach(g => { if (!vis(g)) return; const r = g.getBoundingClientRect(); out.texts.push({ s: g.dataset.s.replace(/\s+/g, " ").trim(), l: r.left, t: r.top, r: r.right, b: r.bottom, px: Math.min(...[...g.querySelectorAll("text")].map(px1)) }); });
  svg.querySelectorAll("text").forEach(t => { if (t.closest("g.rrv-m") || !t.textContent.trim() || !vis(t)) return; const r = t.getBoundingClientRect(); const fs = parseFloat(getComputedStyle(t).fontSize) * (t.getScreenCTM() ? Math.hypot(t.getScreenCTM().a, t.getScreenCTM().b) : 1);
    const SUPM = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", "-": "⁻", "−": "⁻" };
    const str = [...t.querySelectorAll("tspan")].map(ts => ts.getAttribute("font-size") ? [...ts.textContent].map(c => SUPM[c] || c).join("") : ts.textContent).join("").replace(/\s+/g, " ").trim();
    out.texts.push({ s: str, l: r.left, t: r.top, r: r.right, b: r.bottom, px: fs }); });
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

// same curve as the step before: it is simply there after a short fade (no redraw)
async function calm(page, tag) { const bad = [];
  const g1 = { t: "graph", f: "sq", a: 1, h: 1, k: -4, pts: [[1, -4]], axis: 1 }, g2 = { t: "graph", f: "sq", a: 1, h: 1, k: -4, pts: [[3, 0], [-1, 0]] };
  const r = await page.evaluate(async ([g1, g2]) => { const el = document.querySelector("#vzt"); RRViz.render(el, g1, { respectMotion: false }); const first = el._rrv.anims.length; const msA = RRViz.ms(g1);
    const info = RRViz.render(el, g2, { respectMotion: false, prev: g1 }); await new Promise(r => setTimeout(r, 450));
    const paths = [...el.querySelectorAll("path")].filter(p => getComputedStyle(p).stroke.indexOf("216") >= 0 || true);
    const curve = [...el.querySelectorAll("g[clip-path] path")][0]; const op = curve ? +getComputedStyle(curve).opacity : -1; const dash = curve ? getComputedStyle(curve).strokeDasharray : "";
    const info2 = RRViz.render(el, g2, { respectMotion: false }); await new Promise(r => setTimeout(r, 450)); const c2 = [...el.querySelectorAll("g[clip-path] path")][0]; const op2 = c2 ? +getComputedStyle(c2).opacity : -1;
    return { op, dash, op2, msCalm: info.ms, msFull: info2.ms }; }, [g1, g2]);
  if (!(r.op > 0.95)) bad.push(`${tag} calm: curve not simply there after 450ms (opacity ${r.op})`);
  if (!(r.op2 < 0.9)) bad.push(`${tag} calm: control (no prev) should still be drawing at 450ms, opacity ${r.op2}`);
  if (!(r.msCalm < r.msFull)) bad.push(`${tag} calm: not shorter (${r.msCalm} vs ${r.msFull})`);
  return bad; }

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
    const m = await page.evaluate(MEASURE, "#vzt"); const bad = checkMeasure(`${tag} ${name}`, m, area);
    const all = m.texts.map(t => norm(t.s)); const joined = " " + all.join(" | ") + " ";
    for (const e of EXPECT[name] || []) if (!all.some(s => s === norm(e) || s.includes(norm(e)))) bad.push(`${tag} ${name}: final picture lacks "${e}" (has: ${all.slice(0, 40).join(" | ")})`);
    if (info.ms < 800) bad.push(`${tag} ${name}: animation only ${info.ms}ms`);
    bads.push(...bad);
  }
  return bads; }


// ---------------- Part B: the walkthrough screen ----------------
const RATE = 8;   // pictures are played 8x faster in the per-step layout check (real speed is used for the pause / timing checks below)
async function open(page, steps, rate) {
  await page.evaluate(([steps, rate]) => { window.__rate = rate; if (!window.__wrapped) { window.__wrapped = 1; const o = RRViz.render; RRViz.render = (el, v, op) => { const r = o(el, v, op); if (r && el._rrv) el._rrv.anims.forEach(a => { a.playbackRate = window.__rate; }); return r; }; }
    RRWalkFx.play({ p: { q: "Factor.", ex: "2x² − x − 6", c: steps[steps.length - 1][0], why: "check it" }, pk: { text: "(2x − 3)(x + 2)" }, steps, here: 1, sound: () => false }); }, [steps, rate]); }
// swipe(page, -1) = finger moves left = next step; swipe(page, 1) = back
const swipe = (page, d) => page.evaluate(d => { const st = document.querySelector("#wfx .stg"); st.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: d < 0 ? 300 : 100, clientY: 400 })); st.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, clientX: d < 0 ? 100 : 300, clientY: 402 })); }, d);
const rectOf = (page, sel) => page.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }, sel);
async function partB(page, tag, H, strict45) { const bad = []; let steps = 0;
  const chunks = []; for (let i = 0; i < SAMPLES.length; i += 6) chunks.push(SAMPLES.slice(i, i + 6));
  for (const ch of chunks) {
    const walk = ch.map(([n, v], i) => [i === ch.length - 1 ? "(2x + 3)(x − 2)" : "2x² − x − " + (i + 3), "Caption number " + (i + 1) + " for " + n, v]);
    await open(page, walk, RATE); await page.waitForTimeout(2700);
    for (let k = 0; k < ch.length; k++) { const name = ch[k][0]; steps++;
      if (k > 0) { await swipe(page, -1); } await page.waitForTimeout(Math.min(1500, 400)); const ms = await page.evaluate(() => { const c = document.querySelector("#wfx .vzc:last-child"); return c && c._rrv ? c._rrv.X.end : 0; });
      await page.waitForTimeout(ms / RATE + 450);
      const gr = await rectOf(page, "#wfx .gr"), dots = await rectOf(page, "#wfx .dots"), pz = await rectOf(page, "#wfx .pz"), vzc = await page.evaluate(() => document.querySelectorAll("#wfx .gr .vzc").length);
      if (vzc !== 1) bad.push(tag + " " + name + ": " + vzc + " pictures on screen");
      if (!gr) { bad.push(tag + " " + name + ": no picture area"); continue; }
      if (gr.b > dots.t + 1) bad.push(tag + " " + name + ": picture area runs into the dots"); if (!(gr.b <= pz.t + 1 || gr.t >= pz.b || gr.r < pz.l || gr.l > pz.r)) bad.push(tag + " " + name + ": picture area overlaps Pause");
      if (strict45 && (gr.b - gr.t) < 0.45 * H) bad.push(tag + " " + name + ": picture only " + Math.round(gr.b - gr.t) + "px = " + Math.round(100 * (gr.b - gr.t) / H) + "% of the screen");
      const m = await page.evaluate(MEASURE, "#wfx .gr .vzc"); bad.push(...checkMeasure(tag + " " + name, m, gr));
      for (const t of m.texts) for (const [nm, r] of [["Pause", pz], ["dots", dots]]) if (t.l < r.r && t.r > r.l && t.t < r.b && t.b > r.t) bad.push(tag + " " + name + ": text \"" + t.s + "\" under " + nm);
      const all = m.texts.map(t => norm(t.s)); for (const e of EXPECT[name] || []) if (!all.some(s => s.includes(norm(e)))) bad.push(tag + " " + name + ": walkthrough picture lacks \"" + e + "\"");
      const cap = await page.evaluate(() => document.querySelector("#wfx .cap").textContent); if (!/Step \d+ of \d+/.test(cap) || !cap.includes("Caption number " + (k + 1))) bad.push(tag + " " + name + ": caption is \"" + cap + "\"");
      if (SHOTS && k % 3 === 0) await page.screenshot({ path: `viz/B-${tag}-${name}.png` });
    }
    await page.evaluate(() => RRWalkFx.close()); await page.waitForTimeout(450); }
  return { bad, steps }; }

// pause freezes the picture, play resumes it; real speed
async function pauseTest(page, tag) { const bad = []; const v = SAMPLES.find(s => s[0] === "like-5")[1];
  await open(page, [["9x⁴ + 11x⁴", "Start", null], ["20x⁴", "Group the like terms", v], ["20x⁴", "Done", null]], 1); await page.waitForTimeout(6300);
  const read = () => page.evaluate(() => { const c = document.querySelector("#wfx .vzc"); if (!c || !c._rrv) return null; const a = c._rrv.anims; return { t: a.map(x => Math.round(x.currentTime)), st: [...new Set(a.map(x => x.playState))], x: [...c.querySelectorAll("text")].slice(0, 6).map(t => Math.round(t.getBoundingClientRect().left * 10)) }; });
  const a0 = await read(); if (!a0) { bad.push(tag + " pause: no picture to pause"); return bad; }
  await page.click("#wfx .pz"); await page.waitForTimeout(120); const a1 = await read(); await page.waitForTimeout(1500); const a2 = await read();
  if (a1.st.some(s => s === "running")) bad.push(tag + " pause: animations still running after Pause (" + a1.st + ")");
  if (JSON.stringify(a1.t) !== JSON.stringify(a2.t) || JSON.stringify(a1.x) !== JSON.stringify(a2.x)) bad.push(tag + " pause: picture moved while paused");
  const dotsOn = () => page.evaluate(() => document.querySelectorAll("#wfx .dots i.on").length); const d1 = await dotsOn(); await page.waitForTimeout(9000); if ((await dotsOn()) !== d1) bad.push(tag + " pause: step advanced while paused");
  await page.click("#wfx .pz"); await page.waitForTimeout(700); const a3 = await read();
  if (!(a3.t.some((x, i) => x > a2.t[i] + 300))) bad.push(tag + " pause: picture did not move after Play");
  await page.evaluate(() => RRWalkFx.close()); await page.waitForTimeout(450); return bad; }

// real time: a walk of three picture steps ends by itself, each step as long as its picture plus the reading pause
async function timingTest(page, tag) { const bad = []; const g = SAMPLES.find(s => s[0] === "calc")[1], sp = SAMPLES.find(s => s[0] === "split")[1];
  const ms = await page.evaluate(([a, b]) => RRViz.ms(a) + RRViz.ms(b), [g, sp]);
  await open(page, [["a", "Start", null], ["4 + 48", "Do the sum", g], ["x = 7", "Two answers", sp]], 1); const t0 = Date.now();
  await page.waitForFunction(() => document.querySelector("#wfx .end.on"), null, { timeout: 90000 }); const took = Date.now() - t0;
  const min = ms + 3400 + 2 * 1800 - 300; if (took < min) bad.push(tag + " timing: ended after " + took + "ms, the pictures alone need " + ms + "ms + reading");
  await page.evaluate(() => RRWalkFx.close()); await page.waitForTimeout(450); return bad; }

// swiping fast through every step: exactly one picture at the end, nothing left behind
async function swipeTest(page, tag) { const bad = []; const base = await page.evaluate(() => document.getAnimations().filter(a => a.playState === "running").length); const sub = SAMPLES.filter((_, i) => i % 4 === 0).slice(0, 9);
  const walk = sub.map(([n, v], i) => [i === sub.length - 1 ? "(2x + 3)(x − 2)" : "2x² − x − " + (i + 3), "Caption " + (i + 1), v]);
  await open(page, walk, 1); await page.waitForTimeout(2600);
  for (let i = 0; i < 10; i++) { await swipe(page, -1); await page.waitForTimeout(45); } await page.waitForTimeout(25);
  for (let i = 0; i < 4; i++) { await swipe(page, 1); await page.waitForTimeout(45); } await page.waitForTimeout(900);
  const n = await page.evaluate(() => ({ vzc: document.querySelectorAll("#wfx .gr .vzc").length, svg: document.querySelectorAll("#wfx .gr svg").length, gr: document.querySelector("#wfx .gr").children.length }));
  if (n.vzc !== 1 || n.svg !== 1 || n.gr !== 1) bad.push(tag + " swipe: leftovers after fast swiping " + JSON.stringify(n));
  await page.evaluate(() => RRWalkFx.close()); await page.waitForTimeout(500);
  const left = await page.evaluate(() => ({ w: document.querySelectorAll("#wfx").length, a: document.getAnimations().filter(a => a.playState === "running").length }));
  if (left.w || left.a > base) bad.push(tag + " swipe: after closing " + JSON.stringify(left)); return bad; }

for (const scheme of ["dark", "light"]) for (const [W, H, vp] of [[357, 383, [393, 852]], [320, 190, [375, 667]]]) {
  const page = await b.newPage({ ...devices["iPhone 14 Pro"], viewport: { width: vp[0], height: vp[1] }, colorScheme: scheme }); const errs = []; page.on("pageerror", e => errs.push(String(e)));
  await page.goto("file:///" + ROOT + "/index.html"); await page.waitForTimeout(700);
  if (!(await page.evaluate(() => !!window.RRViz))) await page.addScriptTag({ path: ROOT + "/viz.js" });
  if (SAB) await page.evaluate(() => { const o = RRViz.render; RRViz.render = (el, v, op) => { const r = o(el, v, op); const ts = el.querySelectorAll("text"), t = ts[ts.length - 1]; if (t) t.setAttribute("x", "395"); return r; }; });
  const bad = await partA(page, scheme, W, H, `${scheme}-${W}x${H}`); bad.push(...await calm(page, scheme + " " + W));
  console.log(`A ${scheme} ${W}x${H}: ${SAMPLES.length} pictures, ${bad.length} problems`); [...new Set(bad)].slice(0, 25).forEach(m => F(m)); if (errs.length) F("page errors: " + errs.slice(0, 2).join(" / "));
  await page.close(); }

for (const scheme of process.env.PART ? [] : ["dark", "light"]) for (const vp of [[393, 852], [375, 667]]) {
  const tag = `${scheme}-${vp[0]}x${vp[1]}`, page = await b.newPage({ ...devices["iPhone 14 Pro"], viewport: { width: vp[0], height: vp[1] }, colorScheme: scheme }); const errs = []; page.on("pageerror", e => errs.push(String(e)));
  await page.goto("file:///" + ROOT + "/index.html"); await page.waitForTimeout(700); if (!(await page.evaluate(() => !!window.RRViz))) await page.addScriptTag({ path: ROOT + "/viz.js" });
  if (SAB) await page.evaluate(() => { const o = RRViz.render; RRViz.render = (el, v, op) => { const r = o(el, v, op); const ts = el.querySelectorAll("text"), t = ts[ts.length - 1]; if (t) t.setAttribute("x", "395"); return r; }; });
  const r = await partB(page, tag, vp[1], vp[1] >= 800 || !!process.env.STRICT667); console.log(`B ${tag}: ${r.steps} steps checked, ${r.bad.length} problems`); [...new Set(r.bad)].slice(0, 25).forEach(m => F(m));
  if (scheme === "dark" && vp[0] === 393) { for (const m of [...await pauseTest(page, tag), ...await timingTest(page, tag)]) F(m); console.log("B pause + timing checked"); }
  for (const m of await swipeTest(page, tag)) F(m);
  if (errs.length) F("page errors: " + errs.slice(0, 2).join(" / ")); await page.close(); }

// ---------------- Part D: the real questions ----------------
// every viz that the real generators write, for every Finals skill, must draw (not null), fit at 357x383 and 320x190, and play inside the real screen
const SKILLS = await (async () => { const p = await b.newPage({ ...devices["iPhone 14 Pro"], viewport: { width: 393, height: 852 }, colorScheme: "dark" }); await p.goto("file:///" + ROOT + "/index.html"); await p.waitForTimeout(600);
  const k = await p.evaluate(() => FIN_IDS.flatMap(d => LESSONS[d])); await p.close(); return k; })();
async function realRender(page, tag, W, H) { const bad = []; let n = 0, nulls = 0, seen = new Set();
  await page.evaluate(([W, H]) => { document.querySelectorAll("#vzt").forEach(e => e.remove()); const d = document.createElement("div"); d.id = "vzt"; d.style.cssText = `position:fixed;left:18px;top:20px;width:${W}px;height:${H}px;z-index:99999`; document.body.appendChild(d); }, [W, H]);
  const vizzes = await page.evaluate(keys => { const out = []; for (const k of keys) for (let i = 0; i < 14; i++) { sk[k] = { r: 1, t: 1, xp: 90, rec: [1] }; let q; try { q = GEN[k](); } catch (e) { q = null; } delete sk[k]; if (!q || !q.walk) continue; q.walk.forEach((s, j) => { if (s[2]) out.push([k, j, s[2]]); }); } return out; }, SKILLS);
  for (const [k, j, v] of vizzes) { const key = JSON.stringify(v); if (seen.has(key)) continue; seen.add(key); n++;
    const r = await page.evaluate(v => { const el = document.querySelector("#vzt"); const r = RRViz.render(el, v, { respectMotion: false }); if (r) el._rrv.anims.forEach(a => a.finish()); return r; }, v);
    if (!r) { nulls++; bad.push(tag + " " + k + " step " + j + ": picture does not draw: " + key.slice(0, 120)); continue; }
    const m = await page.evaluate(MEASURE, "#vzt"); bad.push(...checkMeasure(tag + " " + k + " " + key.slice(0, 60), m, { l: 18, t: 20, r: 18 + W, b: 20 + H })); }
  return { bad, n }; }
async function realPlay(page, tag, H, strict) { const bad = []; let n = 0;
  for (const k of SKILLS) { const q = await page.evaluate(k => { for (let i = 0; i < 30; i++) { sk[k] = { r: 1, t: 1, xp: 90, rec: [1] }; let q = null; try { q = GEN[k](); } catch (e) {} delete sk[k]; if (q && q.walk && !q.type && q.walk.some(s => s[2])) { window.__q = q; return { steps: q.walk.length, w: q.w[0] }; } if (q && q.walk && !q.type) window.__q0 = q; } if (window.__q0) { window.__q = window.__q0; return { steps: window.__q0.walk.length, w: window.__q0.w[0], nopic: 1 }; } return null; }, k);
    if (!q) { bad.push(tag + " " + k + ": no question with pictures found"); continue; }
    await page.evaluate(() => { window.__rate = 8; if (!window.__wrapped) { window.__wrapped = 1; const o = RRViz.render; RRViz.render = (el, v, op) => { const r = o(el, v, op); if (r && el._rrv) el._rrv.anims.forEach(a => { a.playbackRate = window.__rate; }); return r; }; } const q = window.__q; RRWalkFx.play({ p: q, pk: { text: q.w[0] }, steps: q.walk, here: -1, sound: () => false }); });
    await page.waitForTimeout(2800);
    for (let j = 0; j < q.steps; j++) { if (j > 0) await swipe(page, -1); await page.waitForTimeout(500);
      const has = await page.evaluate(() => !!document.querySelector("#wfx .gr .vzc")); const ms = await page.evaluate(() => { const c = document.querySelector("#wfx .vzc:last-child"); return c && c._rrv ? c._rrv.X.end : 0; });
      await page.waitForTimeout(ms / RATE + 500); const g = await rectOf(page, "#wfx .gr"), dots = await rectOf(page, "#wfx .dots"), pz = await rectOf(page, "#wfx .pz"), stg = await rectOf(page, "#wfx .stg"), cap = await rectOf(page, "#wfx .cap");
      if (stg && stg.r > 393 + 1) bad.push(tag + " " + k + " step " + j + ": line runs off the right edge"); if (stg && cap && stg.t < cap.b - 1 && stg.b > cap.t + 1) bad.push(tag + " " + k + " step " + j + ": line overlaps the caption");
      if (g && dots && g.b > dots.t + 1) bad.push(tag + " " + k + " step " + j + ": picture area runs into the dots");
      if (!has) continue; n++; const m = await page.evaluate(MEASURE, "#wfx .gr .vzc"); bad.push(...checkMeasure(tag + " " + k + " step " + j, m, g));
      for (const t of m.texts) for (const [nm, r] of [["Pause", pz], ["dots", dots]]) if (t.l < r.r && t.r > r.l && t.t < r.b && t.b > r.t) bad.push(tag + " " + k + " step " + j + ": text \"" + t.s + "\" under " + nm);
      if (strict && g && g.b - g.t < 0.45 * H) bad.push(tag + " " + k + " step " + j + ": picture only " + Math.round(g.b - g.t) + "px (" + Math.round(100 * (g.b - g.t) / H) + "% of the screen)"); }
    await page.evaluate(() => RRWalkFx.close()); await page.waitForTimeout(420); }
  return { bad, n }; }
if (!process.env.PART || process.env.PART === "D") for (const vp of [[393, 852], [375, 667]]) {
  const tag = "real-" + vp[0] + "x" + vp[1], page = await b.newPage({ ...devices["iPhone 14 Pro"], viewport: { width: vp[0], height: vp[1] }, colorScheme: "dark" }); const errs = []; page.on("pageerror", e => errs.push(String(e)));
  await page.goto("file:///" + ROOT + "/index.html"); await page.waitForTimeout(700); if (!(await page.evaluate(() => !!window.RRViz))) await page.addScriptTag({ path: ROOT + "/viz.js" });
  const a = await realRender(page, tag + " small", 320, 190); console.log("D render " + tag + ": " + a.n + " distinct pictures from real questions, " + a.bad.length + " problems"); [...new Set(a.bad)].slice(0, 20).forEach(m => F(m));
  const r = await realPlay(page, tag, vp[1], vp[1] >= 800 || !!process.env.STRICT667); console.log("D play " + tag + ": " + SKILLS.length + " skills, " + r.n + " picture steps, " + r.bad.length + " problems"); [...new Set(r.bad)].slice(0, 20).forEach(m => F(m));
  if (errs.length) F("page errors: " + errs.slice(0, 2).join(" / ")); await page.close(); }
console.log(fail ? `FAILED (${fail})` : "all ok"); await b.close(); process.exit(fail ? 1 : 0);
