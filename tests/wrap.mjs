// Long walkthrough lines (Dec 15): when a line is too long for the phone it may only split at =, "and", "or" or a
// top-level + or −, between two brackets, or before ±. It must never cut inside a bracket or a term unless the piece alone is wider than the screen.
import { webkit } from "playwright"; const URL = process.env.URL || "file:///C:/Users/leoin/Root-Rush/index.html";
const b = await webkit.launch(); let fail = 0;
for (const w of (process.env.W ? [+process.env.W] : [393, 375, 320])) { const p = await b.newPage({ viewport: { width: w, height: 800 } }); await p.goto(URL); await p.waitForTimeout(800);await p.evaluate(([c,s])=>{if(c)window.__ids=CH6_IDS;if(s)window.__sh=s.split("/").map(Number)},[process.env.CH6,process.env.SH]);
  const r = await p.evaluate(async () => { const keys = (window.__ids||FIN_IDS).flatMap(d=>LESSONS[d]).filter((_,i)=>!window.__sh||i%window.__sh[1]===window.__sh[0]); let q = GEN.ffac(); RRWalkFx.play({ p: q, pk: { idk: true }, steps: q.walk, here: -1 }); await new Promise(r => setTimeout(r, 600));
    const seen = new Set(), bad = []; let split = 0; const W = document.querySelector("#wfx .stg").clientWidth;
    for (const k of keys) for (let n = 0; n < 25; n++) for (const st of GEN[k]().walk) { const d = document.createElement("div"); d.innerHTML = st[0]; if (d.querySelector("svg,table")) continue; const T = RRWalkFx._parse(st[0]).text; if (!T || seen.has(T)) continue; seen.add(T);
      RRWalkFx._setLine(T); const list = RRWalkFx._tokens(T), pos = RRWalkFx._pos(); let dep = 0, depAt = []; list.forEach((o, i) => { if (/[)\]]/.test(o.t)) dep--; depAt[i] = dep; if (/[(\[]/.test(o.t)) dep++; });
      for (let i = 1; i < pos.length; i++) if (pos[i].y > pos[i - 1].y + 1) { split++;
        const good = depAt[i] === 0 && (/^(=|≈|and|or)$/.test(list[i].t) || /^[+−·÷]$/.test(list[i].t) || list[i].sp || (list[i].t === "(" && list[i - 1].t === ")")) || list[i].t === "±"; if (good) continue;
        // inside a bracket: only when that bracket is too long for a line of its own, and then only before an operator
        let s = i, e = i; while (s > 0 && depAt[s] > 0) s--; while (e < list.length - 1 && depAt[e] > 0) e++; const wide = list.slice(s, e + 1).reduce((x, o) => x + o.t.length * 15 * 0.6 + (/^[+−·÷±=]$/.test(o.t) && o.sp ? 15 * 0.55 : 0), 0); // the app pads each operator by 0.55 of the letter size
        if (wide > W * 0.97 && (/^[+−·÷±]$/.test(list[i].t) || list[i].sp)) continue; bad.push(T + "   || split before: " + list.slice(i, i + 4).map(o => o.t).join("")); } }
    return { lines: seen.size, split, W, nbad: bad.length, bad: bad.slice(0, 8) }; });
  console.log(w, JSON.stringify(r, null, 1)); if (r.nbad || !r.split) fail++; await p.close(); }
console.log(fail ? "FAILED" : "all ok"); await b.close();
