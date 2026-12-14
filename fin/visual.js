// Dec 11 (student: "be more visual with the explanations, it's hard to understand").
// Adds pictures to the Finals walkthroughs (shown after a wrong answer or "I don't know"):
//   graphs  - vertex + axis, end behavior, discriminant (how many crossings), roots of quadratics, zeros
//   boxes   - area model for factoring and for multiplying polynomials / complex numbers, like terms share a color
//   tables  - synthetic division laid out as the 3-row table you write on paper
// Loaded after index.html's main script (uses GEN, gGraph, gpt). Every picture is optional: if a question's
// text can't be read, the walkthrough stays as it was.
(function(){
  if (typeof GEN === "undefined" || typeof gGraph !== "function") return;
  const SUP = { "⁰":0,"¹":1,"²":2,"³":3,"⁴":4,"⁵":5,"⁶":6,"⁷":7,"⁸":8,"⁹":9 }, SUPS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  const FR = { "½":0.5,"⅓":1/3,"⅔":2/3,"¼":0.25,"¾":0.75 };
  const sup = n => n <= 1 ? "" : String(n).split("").map(d => SUPS[+d]).join("");
  const mn = s => String(s).replace(/−/g, "-").replace(/<[^>]+>/g, "").trim();
  const nice = v => { const r = Math.round(v * 100) / 100; return (r < 0 ? "−" : "") + Math.abs(r); };
  // one term: coef, letter (x or i), power. "−4x²", "3", "x", "−i", "4i", "⅓x³", "√2" (coef only, approximate)
  function term(t){
    t = mn(t).replace(/\s+/g, ""); if (!t) return null;
    const m = t.match(/^([+-]?)(\d*\.?\d*(?:\/\d+)?|[½⅓⅔¼¾]|√\d+)([xi]?)([⁰¹²³⁴⁵⁶⁷⁸⁹]*)$/); if (!m) return null;
    let c = m[2]; if (c === "") c = m[3] ? 1 : NaN; else if (FR[c] != null) c = FR[c]; else if (c[0] === "√") c = Math.sqrt(+c.slice(1));
    else if (c.includes("/")) { const [a, b] = c.split("/"); c = a / b; } else c = +c;
    if (!isFinite(c)) return null;
    const p = m[3] ? (m[4] ? +m[4].split("").map(ch => SUP[ch]).join("") : 1) : 0;
    return { c: m[1] === "-" ? -c : c, v: m[3] || "", p };
  }
  function terms(s){ // "(8x − 2)" or "8x − 2" -> [{c,v,p}]
    s = mn(s).replace(/^\(|\)$/g, ""); const parts = s.split(/\s(?=[+-]\s)/).map(x => x.replace(/\s+/g, ""));
    const out = parts.map(term); return out.every(Boolean) ? out : null;
  }
  const show = T => { const a = Math.abs(T.c), c = (a === 1 && T.v) ? "" : nice(a).replace("−", "");
    return (T.c < 0 ? "−" : "") + c + T.v + sup(T.p); };
  // ---- area model box: rows x cols, like terms share a color ----
  const COL = ["#4E79A7", "#E15759", "#59A14F", "#B07AA1", "#F28E2B", "#76B7B2", "#9C755F", "#EDC948"];
  function box(A, B, isI){
    let h = `<table class="fbox"><tr><th></th>${B.map(t => `<th>${show(t)}</th>`).join("")}</tr>`;
    A.forEach(r => { h += `<tr><th>${show(r)}</th>` + B.map(c => { const p = { c: r.c * c.c, v: r.v || c.v, p: r.p + c.p };
      let txt = show(p), col = COL[p.p % COL.length];
      if (isI && p.p === 2) { txt += `<small>i² = −1 → ${nice(-p.c)}</small>`; col = COL[0]; }
      return `<td style="background:${col}">${txt}</td>`; }).join("") + "</tr>"; });
    return h + "</table>";
  }
  const addStep = (p, i, step) => { if (!p || !Array.isArray(p.walk)) return p; const w = p.walk.slice(); w.splice(i, 0, step); return { ...p, walk: w }; };
  const wrap = (k, f) => { const g = GEN[k]; if (!g) return; GEN[k] = () => { const p = g(); try { return f(p) || p; } catch (e) { return p; } }; };
  // ---- graphs ----
  function fit(f, xa, xb, ya, yb, extra){
    return gGraph(Object.assign({ x: [xa, xb], y: [ya, yb], curves: [{ f, d: [xa, xb] }] }, extra || {}));
  }
  function quadGraph(a, b, c, opts){ // y = ax² + bx + c, window around the vertex
    const h = -b / (2 * a), k = a * h * h + b * h + c, f = x => a * x * x + b * x + c;
    const xa = Math.floor(h) - 5, xb = Math.ceil(h) + 5; let ya, yb;
    if (a > 0) { ya = Math.min(Math.floor(k) - 1, -2); yb = ya + 11; } else { yb = Math.max(Math.ceil(k) + 1, 2); ya = yb - 11; }
    const curves = [{ f, d: [xa, xb] }], pts = (opts && opts.pts) || [];
    if (opts && opts.axis) curves.push({ f: () => NaN, d: [h, h] });
    const svg = gGraph({ x: [xa, xb], y: [ya, yb], curves, pts });
    if (!(opts && opts.axis)) return svg;
    // dashed axis of symmetry: a vertical line drawn as a steep curve
    return gGraph({ x: [xa, xb], y: [ya, yb], curves: [{ f, d: [xa, xb] }, { f: x => (x - h) * 4000, d: [h - 0.002, h + 0.002], col: "var(--mute)", w: 2, dash: 1 }], pts });
  }
  function rootsGraph(rs){ // parabola through real roots
    const a = Math.min(...rs) - 3, b = Math.max(...rs) + 3, f0 = x => (x - rs[0]) * (x - rs[rs.length - 1]);
    let mn0 = 0; for (let i = 0; i <= 100; i++) mn0 = Math.min(mn0, f0(a + (b - a) * i / 100));
    const s = mn0 < 0 ? 4 / -mn0 : 1, f = x => s * f0(x);
    return fit(f, Math.floor(a), Math.ceil(b), -5, 5, { pts: rs.map(r => ({ x: r, y: 0, lab: "x = " + nice(r), dy: 15, an: "middle", dx: 0 })) });
  }
  function evalNum(s){ s = mn(s).replace(/\s+/g, ""); if (!/^[-+\d./√()]+$/.test(s)) return NaN;
    s = s.replace(/(\d)√/g, "$1*√").replace(/√(\d+)/g, "Math.sqrt($1)"); try { return Function("return " + s)(); } catch (e) { return NaN; } }
  function rootsFromAnswer(c){ // "x = 2 or x = −8", "x = ±4", "x = 3 ± √7", "x = (−2 ± √10)/3"
    if (/i/.test(c)) return null; const out = [];
    for (let part of mn(c).split(/\s+or\s+/)) { part = part.replace(/^x\s*=\s*/, "");
      let div = 1; const d = part.match(/^\((.*)\)\/(\d+)$/); if (d) { part = d[1]; div = +d[2]; }
      if (part.includes("±")) { const [A, B] = part.split("±"); const a = A.trim() ? evalNum(A) : 0, bb = evalNum(B); if (!isFinite(a) || !isFinite(bb)) return null; out.push((a - bb) / div, (a + bb) / div); }
      else { const v = evalNum(part); if (!isFinite(v)) return null; out.push(v / div); } }
    return out.length ? [...new Set(out.map(v => Math.round(v * 1e6) / 1e6))].sort((a, b) => a - b) : null;
  }
  // ---- skills ----
  wrap("fvert", p => { let a, b, c;
    if (p._form === "v" || p._h != null) { a = p._a; b = -2 * p._a * p._h; c = p._a * p._h * p._h + p._k; }
    else { const T = terms(mn(p.ex).replace(/^g\(x\)\s*=\s*/, "")); if (!T) return; a = b = c = 0; T.forEach(t => { if (t.p === 2) a = t.c; else if (t.p === 1) b = t.c; else c = t.c; }); }
    if (!a) return; const h = -b / (2 * a), k = a * h * h + b * h + c;
    return addStep(p, 1, [quadGraph(a, b, c, { axis: 1, pts: [{ x: h, y: k, lab: `vertex (${nice(h)}, ${nice(k)})`, dy: a > 0 ? 16 : -8, an: "middle", dx: 0 }] }), `Dashed line = axis x = ${nice(h)}`]); });
  wrap("fend", p => { const T = terms(mn(p.ex).replace(/^f\(x\)\s*=\s*/, "")); if (!T) return;
    const L = T.reduce((m, t) => t.p > m.p ? t : m, { p: -1 }); if (L.p < 1) return;
    const sgn = Math.sign(L.c), f = x => sgn * 4 * Math.pow(x / 2, L.p) / 1;
    const ends = (L.p % 2 ? (sgn > 0 ? "down on the left, up on the right" : "up on the left, down on the right") : (sgn > 0 ? "up on both ends" : "down on both ends"));
    return addStep(p, 1, [fit(f, -4, 4, -5, 5, { pts: [{ x: 0, y: 0, lab: "leads like " + show(L), dy: -10, dx: 6 }] }),
      `${L.p % 2 ? "Odd" : "Even"} degree, ${sgn > 0 ? "positive" : "negative"}: ${ends}`]); });
  // the shape only (scaled so the x-axis is always in view): what matters is how many times it meets the axis
  const discPic = (a, b, c) => { const D = b * b - 4 * a * c, h = -b / (2 * a), sg = Math.sign(a), d = D > 0 ? Math.sqrt(D) / (2 * Math.abs(a)) : 0;
    const W = Math.max(5, Math.ceil(d) + 2), xa = Math.floor(h - W), xb = Math.ceil(h + W);
    const f = D > 0 ? x => sg * 3 * ((x - h) * (x - h) / (d * d) - 1) : D === 0 ? x => sg * 0.6 * (x - h) * (x - h) : x => sg * (0.4 * (x - h) * (x - h) + 2);
    const rs = D > 0 ? [h - d, h + d] : D === 0 ? [h] : [];
    return [fit(f, xa, xb, -5, 5, { pts: rs.map(r => ({ x: r, y: 0 })) }), D > 0 ? "Crosses the x-axis twice: 2 real" : D === 0 ? "Touches once: 1 real" : "Never touches: 2 imaginary"]; };
  wrap("fdisc", p => { const I = p._in; if (!I || !I.a) return; return addStep(p, p.walk.length, discPic(I.a, I.b, I.c)); });
  wrap("fqf", p => { const I = p._in; if (!I || !I.a) return; return addStep(p, p.walk.length, discPic(I.a, I.b, I.c)); });
  wrap("fqsol", p => { const rs = rootsFromAnswer(p.c); if (!rs) return; return addStep(p, p.walk.length, [rootsGraph(rs), "The answers are where it crosses"]); });
  wrap("fzero", p => { if (!p._zs || /<svg/.test(p.ex) || typeof finZeroGraph !== "function") return;
    return addStep(p, p.walk.length, [finZeroGraph(p._zs), "Touch and turn = repeated zero"]); });
  // area model: factoring (from the answer), multiplying polynomials, multiplying complex numbers
  // ffac: the box only for plain trinomials (no GCF, not a square minus a square); the student found it
  // unnecessary elsewhere (Dec 14). Placed last, as the check that it multiplies back.
  wrap("ffac", p => { const m = mn(p.c).match(/^\(([^()]+)\)(?:\(([^()]+)\)|²)$/); if (!m) return;
    const A = terms(m[1]), B = terms(m[2] || m[1]); if (!A || !B || A.length !== 2 || B.length !== 2) return;
    if (A[0].c * B[1].c + A[1].c * B[0].c === 0) return;
    return addStep(p, p.walk.length, [box(A, B), "Check: the box multiplies back to the question"]); });
  // "You picked X": multiply the picked factoring back out and show why it isn't the question (ffac, fcube).
  // Any letter works as the variable; a factor may be squared.
  const SUPN = s => +s.split("").map(ch => SUP[ch]).join("");
  function pmul(a, b){ const r = Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { r[i + j] += x * y; })); return r; }
  function polyOf(s, v){ // "x² − 3x + 2" -> coefficients low..high, or null
    const out = []; for (const raw of mn(s).split(/\s(?=[+-]\s)/)) { const t = raw.replace(/\s+/g, "");
      const m = t.match(new RegExp("^([+-]?)(\\d*)(" + v + "?)([⁰¹²³⁴⁵⁶⁷⁸⁹]*)$")); if (!m || (!m[2] && !m[3])) return null;
      const c = (m[1] === "-" ? -1 : 1) * (m[2] ? +m[2] : 1), e = m[3] ? (m[4] ? SUPN(m[4]) : 1) : 0; out[e] = (out[e] || 0) + c; }
    for (let i = 0; i < out.length; i++) out[i] = out[i] || 0; return out; }
  function expand(s, v){ s = mn(s).replace(/\s+/g, " ").trim(); let acc = [1];
    const lead = s.match(new RegExp("^([-\\d]*)(" + v + "?)(?=\\()")); if (lead && (lead[1] || lead[2])) { const c = lead[1] === "-" ? -1 : lead[1] ? +lead[1] : 1; acc = lead[2] ? [0, c] : [c]; s = s.slice(lead[0].length); }
    const re = /\(([^()]+)\)([²³])?/g; let m, used = 0;
    while ((m = re.exec(s))) { const q = polyOf(m[1], v); if (!q) return null; const n = m[2] === "³" ? 3 : m[2] ? 2 : 1; for (let i = 0; i < n; i++) acc = pmul(acc, q); used += m[0].length; }
    return used === s.length ? acc : null; }
  const same = (a, b) => { const n = Math.max(a.length, b.length); for (let i = 0; i < n; i++) if (Math.abs((a[i] || 0) - (b[i] || 0)) > 1e-9) return false; return true; };
  function polyStr(c, v){ const t = []; for (let e = c.length - 1; e >= 0; e--) if (c[e]) t.push({ c: c[e], v: e ? v : "", p: e });
    return t.map((x, i) => { const sh = show({ ...x, v: x.v ? v : "" }); return i ? (x.c < 0 ? "− " + sh.slice(1) : "+ " + sh) : sh; }).join(" ") || "0"; }
  function factorTraps(p){ const v = (mn(p.c).match(/[a-z]/) || ["x"])[0], Q = polyOf(mn(p.ex), v); if (!Q || !Array.isArray(p.w)) return;
    const trap = { ...(p.trap || {}) };
    for (const w of p.w) { const E = expand(w, v); if (!E) continue;
      trap[w] = same(E, Q) ? "That multiplies back right, but a piece of it still factors. Factor completely."
        : `Multiply it back: it gives <b>${polyStr(E, v)}</b>, not <b>${mn(p.ex).replace(/-/g, "−")}</b>.`; }
    return { ...p, trap }; }
  wrap("ffac", factorTraps); wrap("fcube", factorTraps);
  // Dec 14 (student: "we're getting the formulas for the test, so on the side include it"): a small formula card
  // under the question, before answering, for questions whose method is a given formula.
  const F = {
    cubes: ["a³ + b³ = (a + b)(a² − ab + b²)", "a³ − b³ = (a − b)(a² + ab + b²)"],
    squares: ["a² − b² = (a + b)(a − b)"],
    qf: ["x = (−b ± √(b² − 4ac)) / 2a"],
    disc: ["b² − 4ac > 0: two real", "b² − 4ac = 0: one real", "b² − 4ac < 0: two imaginary"],
    vert: ["Axis: x = −b / 2a"],
    i: ["i = √−1", "i² = −1"] };
  const card = L => `<div class="fml"><span>Formula</span>${L.map(x => `<div>${x}</div>`).join("")}</div>`;
  const withF = (k, pick) => wrap(k, p => { const L = pick(p); if (!L) return; return { ...p, q: p.q + card(L) }; });
  withF("fcube", p => p._fam === "cu" ? F.cubes : null);
  withF("ffac", p => /^(ds|gcfds|gxds)$/.test(p._fam) ? F.squares : null);
  withF("fqf", () => F.qf);
  withF("fdisc", () => F.disc);
  withF("fvert", p => /\)²/.test(mn(p.ex)) ? null : F.vert);
  withF("fcpx", () => F.i); withF("fcmul", () => F.i);
  // add / subtract: every term colored by its power, so like terms are easy to spot; subtracting flips the second group's signs
  const paint = T => T.map(t => `<span class="fpt" style="background:${COL[t.p % COL.length]}">${show(t)}</span>`).join(" ");
  wrap("fpops", p => { if (p._st === "add" || p._st === "sub") { const m = mn(p.ex).match(/^\(([^()]+)\)\s*([+-])\s*\(([^()]+)\)$/); if (!m) return;
      const A = terms(m[1]), B0 = terms(m[3]); if (!A || !B0) return; const sub = m[2] === "-", B = sub ? B0.map(t => ({ ...t, c: -t.c })) : B0;
      return addStep(p, 1, [paint(A) + "<br>" + paint(B), sub ? "Minus flipped every sign. Same color = add" : "Same color = like terms: add them"]); }
    if (p._st !== "mul") return; const m = mn(p.ex).match(/^\(([^()]+)\)\(([^()]+)\)$/); if (!m) return;
    const A = terms(m[1]), B = terms(m[2]); if (!A || !B) return;
    return addStep(p, 1, [box(A, B), "Same color = like terms: add them"]); });
  wrap("fcmul", p => { const s = mn(p.ex); let m = s.match(/^\(([^()]+)\)\(([^()]+)\)$/), A, B;
    if (m) { A = terms(m[1]); B = terms(m[2]); } else if ((m = s.match(/^([^()]+)\(([^()]+)\)$/))) { A = terms(m[1]); B = terms(m[2]); } else if ((m = s.match(/^\(([^()]+)\)²$/))) { A = B = terms(m[1]); } else return;
    if (!A || !B) return; return addStep(p, 1, [box(A, B, true), "Blue boxes: i² turns into −1"]); });
  // synthetic division: the walkthrough itself (fin/d.js) now builds the table one column at a time

  // Dec 14 (student picked "mix in next-step"): for calculation-heavy skills, some questions show the work so far
  // and ask which line comes next. Built from the question's own walkthrough; wrong choices are that same line
  // with one sign flipped or one number changed (the usual slips). Final-answer questions stay the majority.
  const NEXT_STEP_SHARE = 0.35, NEXT_STEP_MAX_SHOWN = 3;
  const NEXT_STEP_SKILLS = ["fcube", "fqf", "fcmul", "fdiv", "fpev", "fqsol", "ffac", "fvert", "fdisc", "fpops"];
  const plainStep = x => typeof x === "string" && !/[<>]/.test(x) && /\d/.test(x) && x.length <= 60;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // slips change only the part being worked out: after the last "=" or "→" (or before "= 0"), else the whole line
  function slipPart(line, part){ const out = new Set(), flips = new Set(), sp = [...part.matchAll(/ ([+−]) /g)], nums = [...part.matchAll(/\d+/g)];
    sp.forEach(m => flips.add(part.slice(0, m.index) + " " + (m[1] === "+" ? "−" : "+") + " " + part.slice(m.index + 3)));
    nums.forEach(m => { const n = +m[0], pre = part.slice(0, m.index), post = part.slice(m.index + m[0].length);
      [n + 1, n - 1, n * 2, n + 2].forEach(v => { if (v > 0 && v !== n) out.add(pre + v + post); }); });
    const t = part.trimStart(), pad = part.slice(0, part.length - t.length);
    if (t[0] === "−") out.add(pad + t.slice(1)); else if (/\d/.test(t[0] || "")) out.add(pad + "−" + t);
    flips.delete(part); out.delete(part); flips.forEach(f => out.delete(f));
    return [...shuffle([...flips]).slice(0, 2), ...shuffle([...out])]; }
  function slips(line){ let cut = Math.max(line.lastIndexOf("="), line.lastIndexOf("→"));
    if (cut >= 0 && line.slice(cut + 1).trim() === "0") { const pre = line.slice(0, cut); return slipPart(line, pre).map(x => x + line.slice(cut)).filter(x => x !== line); }
    if (cut < 0) return slipPart(line, line);
    const head = line.slice(0, cut + 1); return slipPart(line, line.slice(cut + 1)).map(x => head + x).filter(x => x !== line); }
  // Dec 14 (student: "multiple steps and I need to choose the one that gets the answer"): each choice is a whole
  // worked solution (the last NEXT_STEP_LINES lines of the work, ending in the answer). One is right all the way;
  // each other one has exactly one wrong line: a slipped middle line, or a wrong final answer from the question's
  // own wrong choices. After answering, a wrong pick says which line was wrong and what it should be.
  const NEXT_STEP_LINES = 3;
  function nextStep(p){ if (Math.random() >= NEXT_STEP_SHARE || !Array.isArray(p.walk) || p.words || p.type || !Array.isArray(p.w)) return;
    let L = p.walk.map(s => s[0]).filter(x => plainStep(x) && mn(x) !== mn(p.ex));
    L = L.filter((x, i) => i === 0 || x !== L[i - 1]); const endIs = x => mn(x).replace(/^=\s*/, "") === mn(p.c) || mn(x).endsWith("= " + mn(p.c)); if (!L.length || !endIs(L[L.length - 1])) L.push(p.c);
    L = L.slice(-NEXT_STEP_LINES); if (L.length < 2) return;
    const last = L.length - 1, made = new Map(), key = a => a.join("\n");
    const asLast = w => L[last].endsWith(p.c) ? L[last].slice(0, L[last].length - p.c.length) + w : w;
    const tryAdd = (k, bad) => { if (!bad || bad === L[k]) return; const a = L.slice(); a[k] = bad; if (!made.has(key(a))) made.set(key(a), [a, k]); };
    shuffle(p.w.slice()).slice(0, 1).forEach(w => tryAdd(last, asLast(w)));
    for (let k = 0; k < last && made.size < 3; k++) shuffle(slips(L[k])).slice(0, 2).forEach(b => made.size < 3 && tryAdd(k, b));
    shuffle(p.w.slice()).forEach(w => made.size < 3 && tryAdd(last, asLast(w)));
    if (made.size < 3) return;
    const show = a => a.join("<br>"), wrong = [...made.values()].slice(0, 3), trap = {};
    wrong.forEach(([a, k]) => { trap[show(a)] = `Line ${k + 1} is wrong: it should be <b>${L[k]}</b>.`; });
    const stem = p.q.replace(/<div class="fml">[\s\S]*$/, ""), fml = (p.q.match(/<div class="fml">[\s\S]*$/) || [""])[0];
    return { ...p, q: `<span class="nxq">Pick the work</span> ${stem}<div class="nxh">Only one is right all the way. The others each have one wrong line.</div>` + fml,
      c: show(L), w: wrong.map(([a]) => show(a)), trap, why: "Check each line against the one before it.", _next: 1 }; }
  NEXT_STEP_SKILLS.forEach(k => wrap(k, nextStep));
})();
