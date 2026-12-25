// The casino on real screen sizes in WebKit. Needs Playwright on the path (copy into a folder that has it, RR=<repo path>).
//   node casino-ui.mjs            all parts side by side
//   node casino-ui.mjs 393x852    one screen size: every view, every game, 3 rounds each, layout + coins
//   node casino-ui.mjs money      double taps, leaving mid-hand, reloads, two tabs: a bet is charged once and paid once
// Coins are recomputed here from what the table shows (cards, reels, number, dice), not read from casino.js.
import { webkit } from "playwright"; import { spawn } from "child_process"; import { fileURLToPath } from "url";
const PARTS = ["393x852", "375x667", "820x1180", "1180x820", "money"], part = process.argv[2];
if (!part) {
  const r = await Promise.all(PARTS.map(p => new Promise(ok => { let o = ""; const c = spawn(process.execPath, [fileURLToPath(import.meta.url), p], { env: process.env }); c.stdout.on("data", d => o += d); c.stderr.on("data", d => o += d); c.on("close", code => { console.log(o.trim()); ok(code); }); })));
  const bad = r.filter(Boolean).length; console.log(bad ? bad + " PARTS FAILED" : "ALL PARTS PASS"); process.exit(bad ? 1 : 0);
}
const RR = (process.env.RR || "C:/Users/leoin/Root-Rush").replace(/\\/g, "/"), ROUNDS = 3, MIN_TAP = 44;
let checks = 0, fails = 0;
const ok = (c, m) => { checks++; if (!c) { fails++; if (fails < 25) console.log("  FAIL " + part + " " + m); } };
const [W, H] = part === "money" ? [393, 852] : part.split("x").map(Number);
const b = await webkit.launch(), ctx = await b.newContext({ viewport: { width: W, height: H }, colorScheme: "dark", hasTouch: true });
if (process.env.CASINO) await ctx.route(/\/casino\.js/, r => r.fulfill({ path: process.env.CASINO, contentType: "text/javascript" })); // for sabotage runs
await ctx.route(/netlify\.app/, r => r.abort());
await ctx.addInitScript(() => { if (localStorage.getItem("rootrush_econ")) return; const S = (k, v) => localStorage.setItem("rootrush_" + k, JSON.stringify(v)); S("econ", { coins: 50000, owned: [], equipped: {}, t: 1, migr: true }); S("reset52_v1", true); S("finSel", true); });
async function boot() {
  const p = await ctx.newPage(); p.on("pageerror", e => ok(false, "page error: " + e.message)); p.on("console", m => { if (m.type() === "error" && !/Failed to load resource|netlify|access.control/i.test(m.text())) ok(false, "console: " + m.text()); });
  await p.goto("file:///" + RR + "/index.html"); await p.waitForTimeout(900); await p.evaluate(() => openCasino()); await p.waitForTimeout(500); return p;
}
let p = await boot();
const sel = a => `#casino [data-a="${a.split("=")[0]}"]` + (a.includes("=") ? `[data-v="${a.split("=")[1]}"]` : "");
const tap = (a, n = 1, q = p) => q.evaluate(([s, n]) => { const e = document.querySelector(s); if (!e || e.disabled) return false; for (let i = 0; i < n; i++) { const now = document.querySelector(s); if (now && !now.disabled) now.dispatchEvent(new MouseEvent("click", { bubbles: true })); } return true; }, [sel(a), n]);
const coins = (q = p) => q.evaluate(() => econ.coins);
const shown = () => p.evaluate(() => +document.querySelector("#cz-coins").textContent.replace(/,/g, ""));
const res = () => p.evaluate(() => { const r = document.querySelector("#cz-res"), n = r.querySelector("b"); return { cls: r.className, text: r.textContent, n: n ? n.textContent : "" }; });
const until = (f, ms = 9000, a) => p.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
const done = () => until(() => /\b(win|lose|push)\b/.test(document.querySelector("#cz-res").className));
const can = a => p.evaluate(s => { const e = document.querySelector(s); return !!e && !e.disabled; }, sel(a));
async function finish() { if (Math.random() < 0.5) { await p.waitForTimeout(420); await tap("skip"); } return done(); }

async function layout(where) {
  const r = await p.evaluate(MIN => {
    const bad = [], vw = innerWidth, vh = innerHeight, d = document.documentElement;
    if (d.scrollWidth > vw + 1) bad.push("page is " + d.scrollWidth + " wide");
    const bar = document.querySelector("#casino .cz-bar");
    document.querySelectorAll("#casino button, #casino .cz-lv, #cHome").forEach(e => {
      const q = e.getBoundingClientRect(), n = e.getAttribute("data-a") + "=" + e.getAttribute("data-v");
      if (!q.width || getComputedStyle(e).visibility === "hidden" || e.closest("[inert]") || (document.querySelector(".cz-sheet") && !e.closest(".cz-sheet")) || (bar && bar.contains(e) && (q.bottom > vh - 8 || q.top < 60))) return;
      if (q.left < -0.5 || q.right > vw + 0.5 || q.top < -0.5 || q.bottom > vh + 0.5) bad.push(n + " runs off the screen");
      if (Math.min(q.width, q.height) < MIN - 0.6) bad.push(n + " is " + q.width.toFixed(0) + "x" + q.height.toFixed(0));
      const t = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
      if (!t || !(e.contains(t) || t.contains(e))) bad.push(n + " is covered by " + (t && (t.id || t.className.baseVal || t.className)));
    });
    document.querySelectorAll("#casino .cz-box .cz-c, #casino .cz-badge, #casino .cz-wnd, #casino .cz-pr, #casino .cz-res, #casino .cz-spot, #casino .cz-run").forEach(e => {
      const q = e.getBoundingClientRect(), f = document.querySelector("#casino .cz-felt").getBoundingClientRect(); if (e.closest("[inert]")) return;
      if (e.classList.contains("cz-res") ? (q.left < 0 || q.right > vw) : (q.left < f.left + 3 || q.right > f.right - 3 || q.top < f.top || q.bottom > f.bottom + 1)) bad.push(e.className + " sticks out of the table");
    });
    document.querySelectorAll("#casino .cz-dock button, #casino .cz-res > *, #casino .cz-hb").forEach(e => { if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2) bad.push("text too big in " + (e.getAttribute("data-a") || e.className) + ": " + e.textContent); });
    return [...new Set(bad)];
  }, MIN_TAP);
  ok(!r.length, where + ": " + r.slice(0, 6).join(" | "));
}
// ---- what the table shows, scored by hand here ----
const cards = q => p.evaluate(q => [...document.querySelectorAll(q + " .cz-c")].map(n => n.getAttribute("aria-label") || ""), q);
const rank = s => { const w = s.split(" ")[0].toLowerCase(); return { ace: 1, jack: 11, queen: 12, king: 13, a: 1, j: 11, q: 12, k: 13 }[w] || +w; };
const total = c => { let t = 0, a = 0; c.map(rank).forEach(r => { t += Math.min(10, r); a |= r === 1; }); return a && t + 10 <= 21 ? t + 10 : t; };
const dockTop = () => p.evaluate(() => document.querySelector("#cz-dock").getBoundingClientRect().top);
const BET = 110;
const G = {
  async bj() { await tap("bj-deal"); await until(() => document.querySelector('[data-a=bj-stand]') || /win|lose|push/.test(document.querySelector("#cz-res").className)); await layout("bj playing"); let bet = BET;
    if (await can("bj-dbl") && Math.random() < 0.4) { bet *= 2; await tap("bj-dbl"); } else { if (await can("bj-hit") && Math.random() < 0.5) { await tap("bj-hit"); await until(() => document.querySelector('[data-a=bj-stand]') || /win|lose|push/.test(document.querySelector("#cz-res").className)); } await tap("bj-stand"); }
    await finish(); const P = await cards("#bj-p"), D = await cards("#bj-d"), a = total(P), d = total(D), n = c => c.length === 2 && total(c) === 21;
    return [bet, a > 21 ? 0 : n(P) && !n(D) ? Math.floor(bet * 2.5) : n(D) && !n(P) ? 0 : d > 21 || a > d ? 2 * bet : a === d ? bet : 0]; },
  async hl() { await tap("hl-start"); await until(() => document.querySelector("[data-a=hl-higher]")); await layout("hl playing"); const c = rank((await cards("#hl-cur"))[0]), up = c <= 7; await tap(up ? "hl-higher" : "hl-lower");
    await until(() => /win|lose/.test(document.querySelector("#cz-res").className) || document.querySelector("[data-a=hl-cash]:not([disabled])")); if (await can("hl-cash")) { await tap("hl-cash"); await done(); return [BET, Math.floor(BET * 0.92 * 13 / (up ? 13 - c : c - 1) + 1e-9)]; } return [BET, 0]; },
  async sl() { await tap("sl-spin"); await finish(); const r = await p.evaluate(() => [0, 1, 2].map(i => document.querySelector("#sl-rl" + i).getAttribute("aria-label").split(": ")[1])); return [BET, r[0] === r[1] && r[1] === r[2] ? BET * { cherries: 5, lemon: 10, bell: 25, stone: 100 }[r[0]] : 0]; },
  async vp() { await tap("vp-deal"); await until(() => document.querySelector("[data-a=vp-draw]")); await layout("vp hold"); await tap("vp-hold=0"); await tap("vp-hold=1"); await tap("vp-draw"); await finish();
    const h = (await cards("#vp-c0")).concat(await cards("#vp-c1"), await cards("#vp-c2"), await cards("#vp-c3"), await cards("#vp-c4")), r = h.map(rank).sort((a, b) => a - b), cnt = {}; r.forEach(x => cnt[x] = (cnt[x] || 0) + 1);
    const v = Object.values(cnt).sort((a, b) => b - a).join(""), fl = new Set(h.map(x => x.split(" ").pop())).size === 1, hi = r.join() === "1,10,11,12,13", st = v === "11111" && (r[4] - r[0] === 4 || hi);
    const m = fl && hi ? 250 : fl && st ? 50 : v === "41" ? 25 : v === "32" ? 9 : fl ? 6 : st ? 4 : v === "311" ? 3 : v === "221" ? 2 : v === "2111" && [1, 11, 12, 13].some(k => cnt[k] === 2) ? 1 : 0; return [BET, BET * m]; },
  async ro(i) { const pick = ["red", "even", "17"][i % 3]; if (pick === "17") await tap("ro-num=17"); else await tap("ro-pick=" + pick); await tap("ro-spin"); await finish(); const h = await p.evaluate(() => { const n = document.querySelector("#ro-hub b"); return { n: +n.textContent, c: n.className }; });
    const land = await p.evaluate(() => { const a = document.querySelector("#ro-ball").getBoundingClientRect(), x = a.left + a.width / 2, y = a.top + a.height / 2; let best = null, bd = 1e9; document.querySelectorAll("#ro-wheel text").forEach(t => { const q = t.getBoundingClientRect(), d = Math.hypot(q.left + q.width / 2 - x, q.top + q.height / 2 - y); if (d < bd) { bd = d; best = t.textContent; } }); return best; });
    ok(+land === h.n, "the ball lies at " + land + " but the result is " + h.n); const w = pick === "red" ? h.c === "red" : pick === "even" ? h.n > 0 && h.n % 2 === 0 : h.n === 17; await until(() => !document.querySelector(".cz-box.spin"), 4000); await p.waitForTimeout(500); return [BET, w ? BET * (pick === "17" ? 36 : 2) : 0]; },
  async ba(i) { const on = ["player", "banker", "tie"][i % 3]; await tap("ba-on=" + on); await tap("ba-deal"); await finish(); const v = async q => (await cards(q)).map(rank).reduce((t, r) => t + (r > 9 ? 0 : r), 0) % 10, a = await v("#ba-p"), d = await v("#ba-b"), w = a > d ? "player" : d > a ? "banker" : "tie";
    return [BET, w === on ? Math.floor(BET * { player: 2, banker: 1.95, tie: 9 }[on] + 1e-9) : w === "tie" ? BET : 0]; },
  async cr() { let point = 0; await tap("cr-roll"); for (let k = 0; k < 60; k++) { await p.waitForTimeout(400); await tap("skip"); await until(() => !document.querySelector('.cz-dock [data-a=skip]')); if (k === 0) await layout("cr"); const t = await p.evaluate(() => [0, 1].reduce((s, i) => s + +document.querySelector("#cr-f" + i).getAttribute("aria-label").split(" ").pop(), 0));
      if (!point) { if (t === 7 || t === 11) return [BET, 2 * BET]; if ([2, 3, 12].includes(t)) return [BET, 0]; point = t; } else if (t === point) return [BET, 2 * BET]; else if (t === 7) return [BET, 0]; await tap("cr-roll"); } }
};
async function view(v) { for (let k = 0; k < 4; k++) await tap("turn=-1"); for (let k = 0; k < v; k++) await tap("turn=1"); await p.waitForTimeout(520); }
const WHERE = { sl: 0, vp: 0, bj: 1, hl: 1, ro: 2, ba: 2, cr: 2, bar: 3 };
const enter = async g => { await p.waitForTimeout(100); await tap("open=" + g); ok(await until(() => document.querySelector("#casino .cz-tb")), g + " opens"); await p.waitForTimeout(550); };
const leave = async () => { await tap("back"); ok(await until(() => document.querySelector("#casino .cz-room")), "back to the floor"); await p.waitForTimeout(500); };

if (part !== "money") {
  for (let v = 0; v < 4; v++) { await view(v); await layout("floor view " + v); }
  for (const g in G) {
    await view(WHERE[g]);
    // a real tap on the game's sign area, the way a finger does it
    const z = await p.evaluate(g => { const q = document.querySelector('.cz-pv.on [data-a="open"][data-v="' + g + '"]').getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, g);
    await p.mouse.click(Math.max(70, Math.min(W - 70, z[0])), Math.min(H - 110, z[1])); ok(await until(() => document.querySelector("#casino .cz-tb")), g + " opens with a tap"); await p.waitForTimeout(550);
    ok(await p.evaluate(g => document.querySelector("#casino .cz-tb").dataset.g === g, g), "the tap opened " + g);
    if (g === "sl") { await tap("clear"); await tap("chip=100"); await tap("chip=10"); } else { await tap("clear"); await tap("chip=100"); await tap("chip=10"); }
    await layout(g + " betting"); const top = await dockTop();
    await tap("rules"); await p.waitForTimeout(250); ok(await p.evaluate(() => /\d%/.test(document.querySelector(".cz-rtp").textContent)), g + " rules show the return"); await layout(g + " rules"); await p.keyboard.press("Escape"); ok(await p.evaluate(() => !document.querySelector(".cz-sheet")), g + " Escape closes the rules");
    for (let i = 0; i < ROUNDS; i++) {
      const before = await coins(), [bet, back] = await G[g](i); await done(); const after = await coins(), r = await res(), net = back - bet;
      ok(after === before - bet + back, `${g} round ${i + 1}: coins ${before} -> ${after}, the table says ${-bet} +${back}`);
      ok(await shown() === after, g + " shows " + await shown() + " coins, econ has " + after);
      ok(r.cls.includes(net > 0 ? "win" : net < 0 ? "lose" : "push"), `${g}: net ${net} is drawn as "${r.cls}"`);
      if (net) ok(+r.n.replace(/[^\d−-]/g, "").replace("−", "-") === net, `${g}: net ${net} is written as "${r.n}"`);
      await layout(g + " result"); ok(Math.abs(await dockTop() - top) < 1, g + " betting bar moved"); await p.waitForTimeout(380);
    }
    await leave();
  }
  await view(3); await enter("bar"); await layout("bar"); const c0 = await coins(); await tap("drink=lager"); ok(await coins() === c0 - 1000, "a lager costs 1,000"); ok(await shown() === c0 - 1000, "the bar shows the new total"); await leave();
  await p.evaluate(() => show("home")); await p.waitForTimeout(700);
  const run = await p.evaluate(() => (document.getAnimations ? document.getAnimations() : []).filter(a => a.effect && a.effect.target && a.effect.target.closest("#casino")).length); ok(run === 0, run + " casino animations still run on Home");
  ok(await p.evaluate(() => !document.body.classList.contains("cz-fs")), "cz-fs left on");
} else {
  // every spend and earn the casino makes, in order
  const log = q => q.evaluate(() => { if (window.__log) return; window.__log = []; let last = econ.coins; Object.defineProperty(econ, "coins", { get: () => last, set: v => { if (v !== last) __log.push(v - last); last = v; }, configurable: true, enumerable: true }); });
  const moves = q => (q || p).evaluate(() => __log.splice(0));
  await log(p);
  const start = { bj: "bj-deal", hl: "hl-start", sl: "sl-spin", vp: "vp-deal", ro: "ro-spin", ba: "ba-deal", cr: "cr-roll" }, settle = { bj: "bj-stand", vp: "vp-draw" };
  const pre = async g => { if (g === "ro") await tap("ro-pick=red"); await tap("clear"); await tap("chip=100"); };
  for (const g in start) {
    await view(WHERE[g]); await enter(g); await pre(g); await moves();
    for (let i = 0; i < 4; i++) { // hammer the button: 5 taps in one instant, then 5 more a moment later
      await tap(start[g], 5); await p.waitForTimeout(60); await tap(start[g], 5); const m = await moves(); ok(m.filter(x => x < 0).length === 1 && m[0] === -100, g + " 10 fast taps moved " + JSON.stringify(m)); ok(m.filter(x => x > 0).length <= 1, g + " paid more than once " + JSON.stringify(m));
      await p.waitForTimeout(400); await tap("skip"); let extra = [];
      for (let k = 0; k < 60 && !/win|lose|push/.test((await res()).cls); k++) { if (g === "cr") { await tap("cr-roll", 5); await p.waitForTimeout(400); await tap("skip"); } else if (g === "hl") { await tap("hl-cash", 5) || await tap("hl-higher", 5) || await tap("hl-lower", 5); await p.waitForTimeout(400); await tap("skip"); } else if (settle[g]) { await tap(settle[g], 5); await p.waitForTimeout(400); await tap("skip"); } else await p.waitForTimeout(100); }
      extra = await moves(); ok(extra.every(x => x > 0) && extra.length <= 1, g + " settled as " + JSON.stringify(extra)); const s = await shown(), c = await coins(); ok(s === c, g + " shows " + s + ", has " + c); await p.waitForTimeout(380);
    }
    // leave in the middle of the animation: already paid, never paid again
    await tap(start[g]); await p.evaluate(() => show("home")); await p.waitForTimeout(500); const m1 = await moves(); ok(m1.filter(x => x < 0).length === 1, g + " leave: " + JSON.stringify(m1)); const c1 = await coins(); await p.waitForTimeout(1500); await p.evaluate(() => openCasino()); await p.waitForTimeout(700); ok(await coins() === c1, g + ": coins changed while away");
    const open = await p.evaluate(g => { const h = JSON.parse(localStorage.getItem("rootrush_czhand") || "{}"); return !!h[g]; }, g);
    if (open) { ok(await can("open=" + g), g + ": the open hand waits on the floor"); }
    await p.evaluate(() => localStorage.removeItem("rootrush_czhand")); await p.evaluate(() => openCasino()); await p.waitForTimeout(400); await moves();
  }
  // reload in the middle of a hand: same cards, no new charge, paid once. Then the same open hand in two tabs: only one may pay.
  let reloads = 0, tabs = 0;
  for (let i = 0; i < 40 && (reloads < 4 || tabs < 3); i++) {
    await view(1); await enter("bj"); await tap("clear"); await tap("chip=100"); await tap("bj-deal"); await p.waitForTimeout(420); await tap("skip"); await p.waitForTimeout(80);
    if (!await can("bj-stand")) { await done(); await leave(); continue; }
    const c = await coins(), P = await cards("#bj-p"); await p.waitForTimeout(80); await p.reload(); await p.waitForTimeout(900); await p.evaluate(() => openCasino()); await p.waitForTimeout(500); await log(p);
    ok(await coins() === c, "reload changed coins " + c + " -> " + await coins()); await enter("bj"); ok((await cards("#bj-p")).join() === P.join(), "other cards after a reload"); ok(await can("bj-stand"), "hand can go on after a reload");
    if (reloads < 4) { await tap("bj-stand", 3); await p.waitForTimeout(420); await tap("skip"); await done(); const D = total(await cards("#bj-d")), a = total(P), back = D > 21 || a > D ? 200 : a === D ? 100 : 0, m = await moves(); ok(m.reduce((s, x) => s + x, 0) === back, `reloaded hand ${a} vs ${D} paid ${JSON.stringify(m)}`); reloads++; }
    else { const q = await boot(); await log(q); await q.evaluate(() => { document.querySelector('#casino [data-a="open"][data-v="bj"]').dispatchEvent(new MouseEvent("click", { bubbles: true })); }); await q.waitForTimeout(1000); await tap("bj-stand"); await tap("bj-stand", 1, q); await p.waitForTimeout(500); const a = await moves(p), d = await moves(q); ok(d.length === 0, "second tab also moved coins " + JSON.stringify(d) + " after " + JSON.stringify(a)); await q.close(); tabs++; }
    await p.waitForTimeout(420); await tap("skip"); await done(); await leave();
  }
  ok(reloads === 4 && tabs === 3, "reload and two-tab hands played: " + reloads + ", " + tabs);
}
await b.close();
console.log(`${fails ? "FAILED" : "PASS"} casino-ui ${part}: ${checks} checks, ${fails} failed`); process.exit(fails ? 1 : 0);
