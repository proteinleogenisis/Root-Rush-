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
  // review-sheet questions (p._n, fin/s1-s3.js) bring their own pictures
  const addStep = (p, i, step) => { if (!p || p._n || !Array.isArray(p.walk)) return p; const w = p.walk.slice(); w.splice(i, 0, step); return { ...p, walk: w }; };
  const tierOf = k => { try { return typeof finTier === "function" ? finTier(k) : 2; } catch (e) { return 2; } };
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
  // Dec 14 (student: "I don't understand the math itself", wants "a short rule card"): a 1-2 line rule for the
  // question's type, shown under the question while learning (tiers 0 and 1). Words, not symbols, where possible.
  const RULE_TIERS = window.FIN_RULE_TIERS = 1;
  const RULE = window.FIN_RULE = {
    fpar: () => "Six shapes: line (x), U (x²), V (|x|), half U on its side (√x), S (x³), sideways S (∛x).",
    fvert: p => /\)²/.test(mn(p.ex)) ? "a(x − h)² + k: vertex is (h, k). Flip the sign you see next to x." : "Axis: x = −b ÷ 2a. Put that x back in to get y.",
    ftrans: () => "x − h moves RIGHT h, x + h moves LEFT. + k moves up. A minus in front flips it.",
    fcpx: () => "√−n = i√n (pull the minus out as i). Add the plain numbers, add the i numbers.",
    fcmul: () => "Multiply everything (FOIL), then every i² becomes −1. Combine.",
    fdisc: () => "Make it = 0. b² − 4ac: positive = 2 real, zero = 1 real, negative = 2 imaginary.",
    fqf: () => "Make it = 0, read a, b, c, plug them into the formula.",
    ffac: p => /^(ds)$/.test(p._fam) ? "Square minus square: x² − 9 = (x + 3)(x − 3)." : /^g/.test(p._fam) ? "First pull out what every term shares. Then factor what's left." : p._fam === "lead" ? "a·c: multiply a and c, find two numbers (times a·c, plus b), split the middle, group." : "Find two numbers: they multiply to c and add to b.",
    fqsol: p => /^(sq|sqr|az|hk|ah)$/.test(p._fam) ? "Get the square alone, then take ± the square root." : p._fam === "gx" ? "Every term has x: pull it out, then each factor = 0." : "Get 0 on one side, factor, then each factor = 0.",
    fcube: p => p._fam === "cu" ? "Find a and b (the cube roots). Put them in the formula. Signs: Same, Opposite, Always +." : "Split it in half. Pull out what each half shares. Write the matching bracket once.",
    fzero: () => "Each factor = 0 gives a zero. A squared factor touches the x-axis and turns.",
    fpev: () => "Put the number in for x, in ( ). Powers first. A minus to an even power turns +.",
    fend: () => "Only the biggest power matters. Even: both ends the same. Odd: opposite. Positive: right end up.",
    fpops: p => p._st === "mul" ? "Every term times every term, then combine same powers." : p._st === "sub" ? "Flip every sign in the second ( ), then add same powers." : "Add the numbers in front of the same power.",
    fdiv: p => p._st === "long" ? "Divide the first terms, multiply back, subtract, repeat." : "Box number = what makes the divisor 0. Drop, times, add. Last number = remainder." };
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
  withF("ffac", p => p._n === 11 || /^(ds|gcfds|gxds)$/.test(p._fam) ? F.squares : null);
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
  function nextStep(p){ if (typeof FIN_TEST_ONLY !== "undefined" && FIN_TEST_ONLY) return; if (Math.random() >= NEXT_STEP_SHARE || !Array.isArray(p.walk) || p.words || p.type || !Array.isArray(p.w)) return;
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
  NEXT_STEP_SKILLS.forEach(k => wrap(k, p => tierOf(k) >= 1 ? nextStep(p) : undefined));

  // Dec 14 (student: "cubes and grouping is so hard, I want to use little brain power but know enough to execute
  // on the test", then "do that for calculate heavy too"): one-thought recipe questions. Each asks the single
  // decision of the recipe (b = ?, what do the last two share?, which signs?, b² − 4ac = ?, swap i², which k).
  // Early on (tier 0) most questions are recipe questions; by the top tier only full test problems remain, so
  // mastering a skill still means doing the whole problem.
  const RECIPE_SHARE_BY_TIER = [0.5, 0.25, 0];
  const nf = n => (n < 0 ? "−" : "") + Math.abs(n);
  const flipS = x => x[0] === "−" ? x.slice(1) : "−" + x;
  const fmlOf = p => (p.q.match(/<div class="fml">[\s\S]*$/) || [""])[0];
  function micro(p, kind, q, ex, c, pool, why, walk){ const w = [...new Set(pool.map(String))].filter(x => x && x !== String(c) && !/NaN|undefined|Infinity/.test(x));
    if (w.length < 3) return null; return { ...p, q: `<span class="nxq">Recipe</span> ${q}` + (kind.fml ? fmlOf(p) : ""), ex, c: String(c), w: shuffle(w).slice(0, 3),
      why, walk: walk || p.walk, trap: null, words: kind.words ? 1 : undefined, _recipe: kind.k }; }
  function rCubes(p){ const m = mn(p.ex).match(/^(\d*)([a-z])³ ([+-]) (\d+)$/); if (!m) return null;
    const co = m[1] ? +m[1] : 1, v = m[2], sg = m[3] === "+" ? "+" : "−", op = sg === "+" ? "−" : "+", N = +m[4];
    const ac = Math.round(Math.cbrt(co)), k = Math.round(Math.cbrt(N)); if (ac ** 3 !== co || k ** 3 !== N) return null;
    const A = ac === 1 ? v : ac + v, A2 = (ac * ac === 1 ? "" : ac * ac) + v + "²", AK = (ac * k === 1 ? "" : ac * k) + v;
    const form = (s1, s2, s3) => `(${A} ${s1} ${k})(${A2} ${s2} ${AK} ${s3} ${k * k})`;
    if (form(sg, op, "+") !== p.c) return null;
    const ex = mn(p.ex).replace(/-/g, "−"), walk = [[`${A}³ ${sg} ${k}³`, `a = ${A}, b = ${k}`], [form(sg, op, "+"), "SOAP: Same, Opposite, Always Positive"]];
    const pick = shuffle([ac > 1 ? "a" : "b", "b", "signs", "signs"])[0];
    if (pick === "b") return micro(p, { k: "b" }, `What is b? (b³ = ${N})`, ex, k, [k * k, N / 3, k + 1, k - 1 || 5, 3 * k], `${k}³ = ${N}, so b = ${k}.`, walk);
    if (pick === "a") return micro(p, { k: "a" }, `What is a? (a³ = ${co}${v}³)`, ex, A, [co + v, ac * ac + v, (ac + 1) + v, v], `${ac}³ = ${co}, so a = ${A}.`, walk);
    return micro(p, { k: "signs", fml: 1 }, `a = ${A}, b = ${k}. Pick the right signs.`, ex, form(sg, op, "+"),
      [form(sg, sg, "+"), form(op, op, "+"), form(sg, op, "−"), form(op, sg, "+")], "Same, Opposite, Always Positive.", walk); }
  function rGroup(p){ const i = p.walk.findIndex(s => /each pair/i.test(s[1])); if (i < 0 || !p.walk[i + 1]) return null;
    const L1 = p.walk[i][0], L2 = p.walk[i + 1][0], m = mn(L1).match(/^(.+?)\((.+?)\) ([+-]) (.+?)\((.+?)\)$/); if (!m || m[2] !== m[5]) return null;
    const v = (mn(p.ex).match(/[a-z]/) || ["x"])[0], T = mn(p.ex).replace(/-/g, "−").split(/ (?=[+−] )/); if (T.length !== 4) return null;
    const lead = t => t.replace(/^\+ /, "").replace(/^− /, "−"), h1 = lead(T[0]) + " " + T[1], h2 = lead(T[2]) + " " + T[3], g1 = m[1].replace(/-/g, "−"), g2 = (m[3] === "-" ? "−" : "") + m[4].replace(/-/g, "−");
    const ex = mn(p.ex).replace(/-/g, "−"), pick = shuffle(["first", "second", "second", "join"])[0];
    if (pick === "first") return micro(p, { k: "first" }, `Group: (${h1}) and (${h2}). What do the first two share?`, ex, g1, [v, v + "³", flipS(g1), g1 + v], `Both have ${g1}: ${L1.split(/ [+−] (?=[^)]*\()/)[0]}.`);
    if (pick === "second") { const pool = /[a-z]/.test(g2) ? [flipS(g2), g2.replace(v, "") || "1", flipS(g2).replace(v, "") || "−1"] : [flipS(g2), g2 + v, flipS(g2) + v];
      return micro(p, { k: "second" }, `Group: (${h1}) and (${h2}). What do the last two share? Take the sign with it.`, ex, g2, pool, `Pull out ${g2} so the bracket matches: ${L1}.`); }
    return micro(p, { k: "join" }, `${L1}. Write the bracket once:`, ex, L2, slips(L2), `Same bracket twice: write it once, leftovers in the other bracket.`); }
  function rQuad(p, disc){ const I = p._in; if (!I || !I.a) return null; const { a, b, c } = I, D = b * b - 4 * a * c;
    const std = (p.walk.find(s => / = 0$/.test(mn(s[0]))) || [p.ex])[0], abc = (A, B, C) => `a = ${nf(A)}, b = ${nf(B)}, c = ${nf(C)}`;
    const picks = disc ? ["abc", "D", "D", "count"] : ["abc", "D", "D", "plug"], pick = shuffle(picks)[0];
    if (pick === "abc") return micro(p, { k: "abc", words: 1 }, "Read a, b, c (equation = 0 first).", std, abc(a, b, c), [abc(a, -b, c), abc(a, b, -c), abc(a, c, b), abc(-a, b, c)], "a goes with x², b with x, c is the plain number. Signs come along.");
    if (pick === "D") return micro(p, { k: "D", fml: 1 }, `${abc(a, b, c)}. What is b² − 4ac?`, `(${nf(b)})² − 4(${nf(a)})(${nf(c)})`, nf(D), [nf(b * b + 4 * a * c), nf(-b * b - 4 * a * c), nf(b * b - 2 * a * c), nf(2 * b - 4 * a * c)], `${b * b} ${4 * a * c >= 0 ? "−" : "+"} ${Math.abs(4 * a * c)} = ${nf(D)}. (−b)² is always positive.`);
    if (pick === "count") { const r = D > 0 ? "Two real solutions" : D === 0 ? "One real solution" : "Two imaginary solutions";
      return micro(p, { k: "count", words: 1, fml: 1 }, `b² − 4ac = ${nf(D)}. How many solutions?`, nf(D), r, ["Two real solutions", "One real solution", "Two imaginary solutions", "No solutions"], D > 0 ? "Positive: two real." : D === 0 ? "Zero: one real." : "Negative: two imaginary."); }
    if (D < 0 || Math.round(Math.sqrt(D)) ** 2 !== D) return null; const r = Math.round(Math.sqrt(D));
    return micro(p, { k: "plug", fml: 1 }, `${abc(a, b, c)}, b² − 4ac = ${D}. Plug in:`, "x = (−b ± √(b² − 4ac)) / 2a", `x = (${nf(-b)} ± ${r})/${nf(2 * a)}`,
      [`x = (${nf(b)} ± ${r})/${nf(2 * a)}`, `x = (${nf(-b)} ± ${r})/${nf(a)}`, `x = (${nf(-b)} ± ${D})/${nf(2 * a)}`, `x = (${nf(b)} ± ${D})/${nf(2 * a)}`], "−b flips b's sign; the bottom is 2a; the root of " + D + " is " + r + "."); }
  function rCmul(p){ const L = p.walk.map(s => mn(s[0])).find(x => /i²$/.test(x) && !/=/.test(x)); if (!L) return null;
    const m = L.match(/(?:^|([+-]) )(\d*)i²$/); if (!m) return null; const n = (m[1] === "-" ? -1 : 1) * (m[2] ? +m[2] : 1);
    return micro(p, { k: "i2", fml: 1 }, "Swap in i² = −1:", `${nf(n)}i² = ?`, nf(-n), [nf(n), nf(n) + "i", nf(-n) + "i", nf(n * n)], `${nf(n)} · (−1) = ${nf(-n)}.`); }
  function rVert(p){ if (p._form !== "s" || p._a == null) return null; const a = p._a, h = p._h, b = -2 * a * h;
    return micro(p, { k: "h", fml: 1 }, `a = ${nf(a)}, b = ${nf(b)}. Axis: x = −b / 2a = ?`, mn(p.ex).replace(/-/g, "−"), `x = ${nf(h)}`, [`x = ${nf(-h)}`, `x = ${nf(2 * h)}`, `x = ${nf(-2 * h)}`, `x = ${nf(h + 1)}`], `−(${nf(b)}) / (2 · ${nf(a)}) = ${nf(h)}.`); }
  function rDiv(p){ const m = mn(p.ex).match(/÷ \(x ([+-]) (\d+)\)$/); if (!m) return null; const k = m[1] === "-" ? +m[2] : -m[2];
    return micro(p, { k: "k" }, "Synthetic division: which number goes in the box?", `÷ (x ${m[1] === "-" ? "−" : "+"} ${m[2]})`, nf(k), [nf(-k), "1", nf(2 * k), "0"], `x ${m[1] === "-" ? "−" : "+"} ${m[2]} = 0 when x = ${nf(k)}.`); }
  function rEv(p){ const m = mn((p.walk[0] || [""])[0]).match(/^f\((-?\d+)\)/); if (!m) return null; const x = +m[1], e = /³/.test(p.ex) ? 3 : 2, v = x ** e;
    return micro(p, { k: "pow" }, "Do the power first:", `(${nf(x)})${e === 3 ? "³" : "²"}`, nf(v), [nf(-v), nf(x * e), nf(-x * e), nf(v + 1)], x < 0 ? (e === 3 ? "Odd power keeps the minus." : "Even power makes it positive.") : `${x} · ${x}${e === 3 ? " · " + x : ""} = ${v}.`); }
  const RECIPES = { fcube: p => p._fam === "cu" ? rCubes(p) : rGroup(p), fqf: p => rQuad(p, false), fdisc: p => rQuad(p, true), fcmul: rCmul, fvert: rVert, fdiv: rDiv, fpev: rEv };
  // Grouping problems only come at the top tier of "Cubes and grouping", so in the middle tier half the questions
  // are grouping recipe questions, drawn from a top-tier problem: the recipe is learned before the full ones arrive.
  const GROUP_PREVIEW_SHARE = 0.5;
  wrap("fcube", p => { if (tierOf("fcube") !== 1 || Math.random() >= GROUP_PREVIEW_SHARE) return; let U; try { U = FIN_UNITS.fcube; } catch (e) { return; }
    if (!U || !U.gen) return; for (let i = 0; i < 20; i++) { const q = U.gen(2); if (q._fam !== "cu") { const r = rGroup({ ...p, ...q }); if (r) return r; } } });
  Object.keys(RECIPES).forEach(k => wrap(k, p => { if (p._next != null || Math.random() >= (RECIPE_SHARE_BY_TIER[tierOf(k)] || 0)) return; return RECIPES[k](p) || undefined; }));

  // Dec 14 (student: Unit 5's "what do you do" questions worked best): pick the METHOD for the whole problem.
  // Wrong choices are methods that do not work on this problem. Applied to what is left after the other modes.
  const METHOD_SHARE_BY_TIER = [0.5, 0.3, 0];
  const FM = { gcf: "Pull out what every term shares (GCF) first", ds: "Square minus square: (a + b)(a − b)", two: "Two numbers: times = c, plus = b",
    ac: "a·c method: find the pair, split the middle, group", cubeS: "Sum of cubes formula", cubeD: "Difference of cubes formula", group: "Group in pairs, pull out the matching bracket" };
  const FW = { two: ["ds", "group", "cubeS", "cubeD"], ds: ["group", "cubeS", "cubeD", "ac"], gcf: ["group", "cubeS", "cubeD", "ac"], ac: ["ds", "cubeS", "cubeD", "two"],
    cubeS: ["cubeD", "ds", "group", "two"], cubeD: ["cubeS", "ds", "group", "two"], group: ["cubeS", "cubeD", "two", "ds"] };
  const methodQ = (p, right, wrong, why) => { const w = [...new Set(wrong)].filter(x => x !== right); if (w.length < 3) return;
    return { ...p, q: `<span class="nxq">What do you do?</span> ${p.q.replace(/<div class="fml[^"]*">[\s\S]*$/, "")}`, c: right, w: shuffle(w).slice(0, 3), words: 1, trap: null, why, _method: 1 }; };
  const famKey = p => ({ pp: "two", mix: "two", ds: "ds", gcf: "gcf", gcfds: "gcf", gx3: "gcf", gxds: "gcf", gxtri: "gcf", lead: "ac" })[p._fam];
  const METHODS = {
    ffac: p => { const k = famKey(p); if (!k) return; return methodQ(p, FM[k], FW[k].map(x => FM[x]), FM[k] + "."); },
    fcube: p => { const k = p._fam === "cu" ? (/ \+ /.test(p.ex) ? "cubeS" : "cubeD") : "group"; return methodQ(p, FM[k], FW[k].map(x => FM[x]), FM[k] + "."); },
    fqsol: p => p._fam === "gx" ? methodQ(p, "Pull out x, then each factor = 0", ["Square root both sides right away", "Divide both sides by x", "Square both sides"], "Every term has an x: pull it out. Never divide by x, you'd lose x = 0.")
      : /^(sq|sqr|az|hk|ah)$/.test(p._fam)
      ? methodQ(p, "Get the square alone, then ± square root", ["Square both sides", "Pull out x, then each factor = 0", "Cube root both sides"], "The square is the only x part, so undo it with ±√.")
      : methodQ(p, "Get 0 on one side, factor, each factor = 0", ["Square root both sides right away", "Divide both sides by x", "Square both sides"], "There's an x² and an x term: factor it."),
    fpops: p => { const L = { add: "Add the numbers in front of the same power", sub: "Flip every sign in the second ( ), then combine", mul: "Every term times every term, then combine" }[p._st]; if (!L) return;
      return methodQ(p, L, [p._st !== "add" ? "Add the numbers in front of the same power, signs as they are" : "Flip every sign in the second ( ), then combine", "Multiply the exponents", p._st === "mul" ? "Multiply the first terms and the last terms only" : "Every term times every term, then combine"], L + "."); },
    fdiv: p => { if (p._st === "long") return methodQ(p, "Long division (the divisor is 2x ± 1)", ["Synthetic division with 1 in the box", "Multiply the two polynomials", "Cancel the x's top and bottom"], "A divisor like 2x − 1 needs long division.");
      const m = mn(p.ex).match(/÷ \(x ([+-]) (\d+)\)$/); if (!m) return; const k = m[1] === "-" ? +m[2] : -m[2];
      return methodQ(p, `Synthetic division with ${nf(k)} in the box`, [`Synthetic division with ${nf(-k)} in the box`, "Multiply the two polynomials", "Cancel the x's top and bottom"], `x ${m[1] === "-" ? "−" : "+"} ${m[2]} = 0 when x = ${nf(k)}.`); },
    fcmul: p => { const e = mn(p.ex); if (/\)²$/.test(e)) return methodQ(p, "Write it twice and FOIL, then i² = −1", ["Square each part: a² + (bi)²", "Add the real parts and the i parts", "FOIL, and leave i² as it is"], "A square of a sum has a middle term.");
      if (/^\(.+\)\(.+\)$/.test(e)) return methodQ(p, "FOIL, then every i² becomes −1", ["Multiply the first parts and the last parts only", "Add the real parts and the i parts", "FOIL, and leave i² as it is"], "Every term times every term, then i² = −1.");
      return methodQ(p, "Distribute to both parts, then i² = −1", ["Multiply only the first part", "Add the real parts and the i parts", "Distribute, and leave i² as it is"], "The outside number multiplies both parts."); } };
  Object.keys(METHODS).forEach(k => wrap(k, p => { if (p._next != null || p._recipe || Math.random() >= (METHOD_SHARE_BY_TIER[tierOf(k)] || 0)) return; return METHODS[k](p) || undefined; }));
  Object.keys(window.FIN_RULE).forEach(k => wrap(k, p => { if (tierOf(k) > window.FIN_RULE_TIERS || p._method || /<div class="fml">/.test(p.q)) return; const r = window.FIN_RULE[k](p); if (!r) return;
    const card = `<div class="fml rule"><span>Rule</span>${r}</div>`, at = p.q.indexOf('<div class="fml">');
    return { ...p, q: at < 0 ? p.q + card : p.q.slice(0, at) + card + p.q.slice(at) }; }));
})();
