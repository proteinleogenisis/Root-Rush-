// Pictures for one walkthrough step (Dec 15, student: "make the video nicer, more understandable, actually seeing what's going on").
// window.RRViz.render(el, viz, opts) draws one viz from fin/SHEET.md as an animated SVG and returns {ms} (null for an unknown
// type or bad data; it never throws and then draws nothing). Every move is a Web Animations API animation created up front with
// a delay, so one call pauses, resumes or finishes the whole picture (RRViz.pause / play / settle) and removing the SVG cancels it.
// Colors are the app's CSS variables, so dark and light both work. prefers-reduced-motion jumps to the final state.
(function () {
  "use strict";
  // ---- pacing (ms): change these to make every picture slower or faster ----
  const VZ_FADE_MS = 450;     // a piece fading or sliding in
  const VZ_DRAW_MS = 700;     // a stroke being drawn
  const VZ_MOVE_MS = 1000;    // a piece travelling to its new place
  const VZ_POP_MS = 450;      // a result popping in
  const VZ_BEAT_MS = 800;     // pause between two ideas
  const VZ_ARROW_MS = 650;    // one multiply arrow drawing
  const VZ_ROW_MS = 900;      // one row / one line appearing
  const VZ_START_MS = 250;    // quiet moment before anything moves
  const VZ_MIN_FS = 18;       // smallest text size (picture units; the picture is about 1 unit = 1 px on a phone)
  const VW = 360;             // picture width in units
  const EASE = "cubic-bezier(.4,0,.2,1)";
  const NS = "http://www.w3.org/2000/svg";
  const FONT = "ui-monospace,Menlo,Consolas,'Courier New',monospace";
  const C = { ink: "var(--ink)", mute: "var(--mute)", hot: "var(--hot)", good: "var(--good)", bad: "var(--bad)", root: "var(--root)", pow: "var(--pow)", line: "var(--line)", card: "var(--card)", bg: "var(--bg)" };
  const PAL = [C.hot, C.root, C.pow, "color-mix(in srgb, var(--hot) 50%, var(--root))", "color-mix(in srgb, var(--pow) 55%, var(--ink))"];
  const TINT = (c, p) => `color-mix(in srgb, ${c} ${p}%, transparent)`;
  let uid = 0;

  // ---------- text helpers ----------
  const dec = s => s.replace(/&minus;/g, "−").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
  function segs(s) { s = String(s == null ? "" : s).replace(/<(?!\/?sup>)[^>]*>/g, ""); const out = []; const re = /<sup>(.*?)<\/sup>/g; let i = 0, m;
    while ((m = re.exec(s))) { if (m.index > i) out.push({ t: dec(s.slice(i, m.index)) }); out.push({ t: dec(m[1]), sup: 1 }); i = re.lastIndex; }
    if (i < s.length) out.push({ t: dec(s.slice(i)) }); return out; }
  const plain = s => segs(s).map(x => x.t).join("");
  const num = s => { const v = Number(String(s).replace(/−/g, "-").replace(/\s/g, "")); return isFinite(v) && String(s).trim() !== "" ? v : NaN; };
  const mi = n => n < 0 ? "−" + (-n) : String(n);
  const par = s => /^[−-]/.test(String(s).trim()) ? "(" + s + ")" : String(s);
  // a term inside a sum: "−3" after the first one reads "− 3", "5" reads "+ 5"
  const sg = (t, first) => { t = String(t); if (first) return t; return /^[−-]/.test(t) ? "− " + t.slice(1).trim() : "+ " + t; };
  const S = (tag, attrs) => { const n = document.createElementNS(NS, tag); if (attrs) for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  const st = (n, css) => { n.setAttribute("style", css); return n; };
  const rootSym = r => ({ 2: "√", 3: "∛", 4: "∜" }[r] || ("<sup>" + r + "</sup>√"));

  // ---------- one picture: svg + a timeline of animations ----------
  function make(el) {
    const svg = S("svg", { viewBox: `0 0 ${VW} 285`, preserveAspectRatio: "xMidYMid meet", role: "img" });
    st(svg, "display:block;width:100%;height:100%;overflow:visible");
    el.appendChild(svg);
    const meas = S("text", { x: 0, y: 0 }); st(meas, `font-family:${FONT};fill:transparent;opacity:0;pointer-events:none`); svg.appendChild(meas);
    const cache = new Map(); const anims = []; let end = 0;
    const X = { svg, anims, get end() { return end; } };
    const mw = (t, fs) => { const k = fs + "|" + t; if (cache.has(k)) return cache.get(k); let w = 0;
      try { meas.style.fontSize = fs + "px"; meas.textContent = t; w = meas.getComputedTextLength(); } catch (e) {}
      if (!w) w = t.length * 0.6 * fs; cache.set(k, w); return w; };
    // stacked fractions and root signs (mathfmt.js): lay(pieces, fs) measures, put() draws. y is measured from the math axis
    // (where the fraction bar sits), so bars, = and ± line up.
    const M = window.RRMath, rich = new Map(), pieces = str => { if (!M) return null; if (!rich.has(str)) rich.set(str, M.parse(String(str == null ? "" : str).replace(/<(?!\/?sup>)[^>]*>/g, ""))); return rich.get(str); };
    const lay = (U, fs) => { const it = []; let w = 0, up = .55 * fs, dn = .55 * fs, run = ""; const flush = () => { if (!run) return; const sp = run.match(/^ */)[0].length, se = run.trim() ? run.match(/ *$/)[0].length : 0; run = run.trim(); w += sp * .5 * fs; if (!run) return; const rw = segs(run).reduce((a, g) => a + mw(g.t, fs * (g.sup ? .7 : 1)), 0); it.push({ x: w + rw / 2, s: run }); w += rw + se * .5 * fs; run = ""; };
      const add = (b, o) => { up = Math.max(up, b.up); dn = Math.max(dn, b.dn); it.push(Object.assign({ x: w }, o)); w += o.w; };
      U.forEach((u, i) => { if (u.n) { flush(); const f = fs * (M.FRAC_SCALE), n = lay(u.n, f), d = lay(u.d, f), bw = Math.max(n.w, d.w) + .4 * fs, g = .1 * fs; add({ up: n.up + n.dn + g, dn: d.up + d.dn + g }, { f, n, d, bw, g, w: bw + .12 * fs }); }
        else if (u.root) { flush(); const b = lay(u.root, fs), lead = (.6 + .26 * Math.max(0, u.i.length - 1) + (u.i ? .12 : 0)) * fs; add({ up: b.up + .12 * fs, dn: b.dn }, { r: b, lead, i: u.i, w: lead + b.w + .1 * fs }); }
        else if (u.grp) { const solo = M.solo(u.grp) && !M.tight(U[i - 1]) && !(U[i + 1] && M.tight(U[i + 1])), b = lay(u.grp, fs), big = u.grp.some(x => x.n); if (big || b.it.some(q => q.s == null)) { flush(); const pw = solo ? 0 : .5 * fs; add(b, { p: b, pw, w: b.w + 2 * pw }); } else run += "(" + b.it.map(q => q.s).join("") + ")"; }
        else run += u.sup ? `<sup>${u.sup}</sup>` : u.c; }); flush(); return { it, w, up, dn, fs }; };
    const put = (p, L, x0, cy, fill, bold) => { const fs = L.fs, pth = (d, sw) => { const q = S("path", { d }); st(q, `fill:none;stroke:${fill};stroke-width:${sw};stroke-linecap:round;stroke-linejoin:round`); p.appendChild(q); }, sw = Math.max(1.3, fs * .07);
      L.it.forEach(q => { const x = x0 + q.x;
        if (q.s != null) raw(p, q.s, x, cy, fs, fill, { bold });
        else if (q.n) { put(p, q.n, x + (q.w - q.n.w) / 2, cy - q.g - q.n.dn, fill, bold); put(p, q.d, x + (q.w - q.d.w) / 2, cy + q.g + q.d.up, fill, bold); pth(`M${x + .06 * fs},${cy} h${q.bw}`, sw); }
        else if (q.r) { const t = cy - q.r.up - .06 * fs, b = cy + q.r.dn - .1 * fs, r = x + q.lead; pth(`M${r - .56 * fs},${b - .42 * (b - t)} L${r - .42 * fs},${b - .5 * (b - t)} L${r - .24 * fs},${b} L${r - .02 * fs},${t} H${r + q.r.w + .04 * fs}`, sw); if (q.i) raw(p, q.i, r - (.42 + .13 * q.i.length) * fs + .1 * fs, b - .5 * (b - t) - .3 * fs, fs * .62, fill, { bold }); put(p, q.r, r, cy, fill, bold); }
        else if (q.p) { if (q.pw) { const a = cy - q.p.up * .95, b = cy + q.p.dn * .95, e = .22 * fs; pth(`M${x + .4 * fs},${a} Q${x + .4 * fs - 2 * e},${cy} ${x + .4 * fs},${b}`, sw); const z = x + q.w - .4 * fs; pth(`M${z},${a} Q${z + 2 * e},${cy} ${z},${b}`, sw); } put(p, q.p, x + q.pw, cy, fill, bold); } }); };
    // font size at which a stacked line is at most 2 * half tall
    X.fitH = (str, half, fs) => { const U = pieces(str); if (!U) return fs; const L = lay(U, fs), h = Math.max(L.up + L.dn) / 2; return h <= half ? fs : Math.max(11, fs * half / h); };
    X.sqrt = (p, r, t, b, w, fs, col) => X.add(p, "path", { d: `M${r - .56 * fs},${b - .42 * (b - t)} L${r - .42 * fs},${b - .5 * (b - t)} L${r - .24 * fs},${b} L${r - .02 * fs},${t} H${r + w}` }, `fill:none;stroke:${col};stroke-width:${Math.max(1.3, fs * .07)};stroke-linecap:round;stroke-linejoin:round`);
    X.wid = (str, fs) => pieces(str) ? lay(pieces(str), fs).w : segs(str).reduce((a, g) => a + mw(g.t, fs * (g.sup ? 0.7 : 1)), 0);
    X.fit = (str, maxW, fs, minFs) => { const w = X.wid(str, fs); return w <= maxW ? fs : Math.max(minFs || VZ_MIN_FS, fs * maxW / w); };
    X.vh = h => svg.setAttribute("viewBox", `0 0 ${VW} ${h}`);
    X.add = (p, tag, attrs, css) => { const n = S(tag, attrs); if (css) st(n, css); p.appendChild(n); return n; };
    X.g = (p, css) => X.add(p || svg, "g", null, css);
    // text centered on (cx, cy); sup segments are raised and smaller
    X.text = (p, str, cx, cy, fs, fill, o) => { o = o || {}; const U = pieces(str); if (!U) return raw(p, str, cx, cy, fs, fill, o);
      const L = lay(U, fs), g = S("g", { class: "rrv-m", "data-s": plain(str) }); st(g, `transform-box:fill-box;transform-origin:center;${o.css || ""}`); p.appendChild(g); const x0 = cx - (o.anchor === "start" ? 0 : o.anchor === "end" ? L.w : L.w / 2);
      put(g, L, x0, cy + (L.up - L.dn) / 2 * (L.it.length === 1 ? 1 : 0), fill || C.ink, o.bold); g._w = L.w; g._cx = cx; g._cy = cy; g._fs = fs; return g; };
    const raw = (p, str, cx, cy, fs, fill, o) => { o = o || {};
      // WebKit scales a <text> around the wrong point but a <g> around its center, so chapter 6 pictures (X.boxed) wrap each text
      if (X.boxed && !o.inner) { const w = X.g(p, `transform-box:fill-box;transform-origin:center;${o.css || ""}`); raw(w, str, cx, cy, fs, fill, { bold: o.bold, anchor: o.anchor, inner: 1 }); w._w = X.wid(str, fs); w._cx = cx; w._cy = cy; w._fs = fs; return w; }
      const t = S("text", { x: cx, y: cy + 0.34 * fs, class: "rrv-t" });
      st(t, `font-family:${FONT};font-size:${fs}px;fill:${fill || C.ink};text-anchor:${o.anchor || "middle"};transform-box:fill-box;transform-origin:center;${o.bold ? "font-weight:700;" : ""}${o.css || ""}`);
      let lifted = false; segs(str).forEach((g, i) => { const ts = S("tspan"); ts.textContent = g.t;
        if (g.sup) { ts.setAttribute("dy", -0.4 * fs); ts.setAttribute("font-size", fs * 0.7); lifted = true; } else if (lifted) { ts.setAttribute("dy", 0.4 * fs); lifted = false; }
        t.appendChild(ts); });
      p.appendChild(t); t._w = X.wid(str, fs); t._cx = cx; t._cy = cy; t._fs = fs; return t; };
    // one plain line, never stacked (exponents, small bases)
    X.raw = raw; X.rwid = (str, fs) => segs(str).reduce((a, g) => a + mw(g.t, fs * (g.sup ? 0.7 : 1)), 0);
    // a row of pieces centered on cx, shrunk to maxW; gap in em
    X.seq = (p, parts, cx, cy, fs, maxW, gap) => { parts = parts.map(q => typeof q === "string" ? { s: q } : q); gap = gap == null ? 0.3 : gap; let f = fs, ws, tot;
      for (let k = 0; k < 6; k++) { ws = parts.map(q => X.wid(q.s, f)); tot = ws.reduce((a, b) => a + b, 0) + gap * f * (parts.length - 1); if (tot <= maxW || f <= VZ_MIN_FS) break; f = Math.max(VZ_MIN_FS, f * maxW / tot * 0.99); }
      const rows = [[]]; let acc = 0; parts.forEach((q, i) => { const first = !rows[rows.length - 1].length, w = ws[i] + (first ? 0 : gap * f); if (!first && acc + w > maxW) { rows.push([i]); acc = ws[i]; } else { rows[rows.length - 1].push(i); acc += w; } });
      const els = [], xs = [], ys = [], lh = f * 1.35;
      rows.forEach((idx, r) => { const rt = idx.reduce((a, i) => a + ws[i], 0) + gap * f * (idx.length - 1); let x = cx - rt / 2; idx.forEach(i => { const c = x + ws[i] / 2; xs[i] = c; ys[i] = cy + r * lh; els[i] = X.text(p, parts[i].s, c, ys[i], f, parts[i].c, { bold: parts[i].bold }); x += ws[i] + gap * f; }); });
      return { els, xs, ys, ws, fs: f, total: tot, cx, cy, nrows: rows.length }; };
    // ---- animation primitives: the element's own style is its FINAL state ----
    const A = (n, kf, t, d, ease, fill) => { const a = n.animate(kf, { delay: Math.round(t), duration: Math.max(1, Math.round(d)), easing: ease || EASE, fill: fill || "both" }); anims.push(a); end = Math.max(end, t + d); return a; };
    X.A = A;
    X.in = (n, t, o) => { o = o || {}; return A(n, [{ opacity: 0, transform: `translate(${o.dx || 0}px,${o.dy || 0}px) scale(${o.s == null ? 1 : o.s})` }, { opacity: 1, transform: "translate(0px,0px) scale(1)" }], t, o.d || VZ_FADE_MS, o.ease); };
    X.pop = (n, t, o) => { o = o || {}; return A(n, [{ opacity: 0, transform: "scale(.5)", offset: 0 }, { opacity: 1, transform: "scale(1.2)", offset: .6 }, { opacity: 1, transform: "scale(1)", offset: 1 }], t, o.d || VZ_POP_MS); };
    X.gone = (n, t, d) => A(n, [{ opacity: 1 }, { opacity: 0 }], t, d == null ? VZ_FADE_MS : d, null, "forwards");
    X.mv = (n, t, d, dx, dy, ease) => A(n, [{ transform: "translate(0px,0px)" }, { transform: `translate(${dx}px,${dy}px)` }], t, d, ease, "forwards");
    X.arc = (n, t, d, dx, dy, lift) => A(n, [{ transform: "translate(0px,0px)", offset: 0 }, { transform: `translate(${dx / 2}px,${dy / 2 - lift}px)`, offset: .5 }, { transform: `translate(${dx}px,${dy}px)`, offset: 1 }], t, d, null, "forwards");
    X.pulse = (n, t, d, s) => A(n, [{ transform: "scale(1)", offset: 0 }, { transform: `scale(${s || 1.25})`, offset: .5 }, { transform: "scale(1)", offset: 1 }], t, d || 600, null, "forwards");
    X.draw = (n, t, d) => { n.setAttribute("pathLength", 1); n.style.strokeDasharray = "1"; return A(n, [{ strokeDashoffset: 1, opacity: 0, offset: 0 }, { strokeDashoffset: .97, opacity: 1, offset: .04 }, { strokeDashoffset: 0, opacity: 1, offset: 1 }], t, d || VZ_DRAW_MS); };
    X.grow = (n, t, d) => A(n, [{ opacity: 0, transform: "scaleX(0)" }, { opacity: 1, transform: "scaleX(1)" }], t, d || VZ_FADE_MS);
    X.arrowHead = (p, x, y, ang, col, sz) => { sz = sz || 10; const h = S("path", { d: `M${-sz},${-sz * .6} L0,0 L${-sz},${sz * .6} Z`, transform: `translate(${x},${y}) rotate(${ang})` }); st(h, `fill:${col}`); const g = X.g(p); g.appendChild(h); return g; };
    X.tick = (p, cx, cy, r, col) => { const n = X.add(p, "path", { d: `M${cx - r * .6},${cy} L${cx - r * .1},${cy + r * .5} L${cx + r * .7},${cy - r * .5}` }, `fill:none;stroke:${col};stroke-width:4;stroke-linecap:round;stroke-linejoin:round`); return n; };
    X.cross = (p, cx, cy, r, col) => { const g = X.g(p); X.add(g, "path", { d: `M${cx - r * .5},${cy - r * .5} L${cx + r * .5},${cy + r * .5} M${cx + r * .5},${cy - r * .5} L${cx - r * .5},${cy + r * .5}` }, `fill:none;stroke:${col};stroke-width:4;stroke-linecap:round`); return g; };
    X.line = (p, x1, y1, x2, y2, col, w, extra) => X.add(p, "line", { x1, y1, x2, y2 }, `stroke:${col};stroke-width:${w || 2};stroke-linecap:round;${extra || ""}`);
    return X;
  }

  // ======================================================================== the types
  const B = {};

  // ---- x: the teacher's X ----
  B.x = (X, d) => { const top = String(d.top), bot = String(d.bot), l = String(d.l), r = String(d.r); X.vh(282);
    const cx = 180, cy = 116, hw = 90, hh = 72, g = X.g();
    const s1 = X.add(g, "path", { d: `M${cx - hw},${cy - hh} L${cx + hw},${cy + hh}` }, `fill:none;stroke:${C.ink};stroke-width:5;stroke-linecap:butt`);
    const s2 = X.add(g, "path", { d: `M${cx + hw},${cy - hh} L${cx - hw},${cy + hh}` }, `fill:none;stroke:${C.ink};stroke-width:5;stroke-linecap:butt`);
    X.draw(s1, VZ_START_MS, 600); X.draw(s2, VZ_START_MS + 600, 600);
    let t = VZ_START_MS + 1300;
    const tn = X.text(g, top, cx, cy - 40, X.fit(top, 64, 30), C.ink, { bold: 1 }); X.in(tn, t, { dy: -40, d: 600 });
    if (d.topL) { const e = X.text(g, d.topL, cx, 22, 18, C.mute); X.in(e, t + 300); }
    t += 800;
    const bn = X.text(g, bot, cx, cy + 40, X.fit(bot, 64, 30), C.ink, { bold: 1 }); X.in(bn, t, { dy: 40, d: 600 });
    if (d.botL) { const e = X.text(g, d.botL, cx, cy + hh + 24, 18, C.mute); X.in(e, t + 300); }
    t += 1000;
    const note = 236, sideW = 56;
    (Array.isArray(d.tries) ? d.tries.slice(0, 3) : []).forEach(tr => { const a = String(tr[0]), b = String(tr[1]), sum = num(a) + num(b);
      const ta = X.text(g, a, cx - hw * .6, cy, X.fit(a, sideW, 26), C.mute), tb = X.text(g, b, cx + hw * .6, cy, X.fit(b, sideW, 26), C.mute);
      X.in(ta, t, { dx: -20 }); X.in(tb, t, { dx: 20 });
      const txt = isNaN(sum) ? `${a} and ${b}` : `${a} + ${par(b)} = ${mi(sum)}`; const nt = X.text(g, txt, cx - 14, note, X.fit(txt, 270, 22), C.bad); X.in(nt, t + 500);
      const xi = X.cross(g, cx + nt._w / 2 + 6, note, 18, C.bad); X.in(xi, t + 800);
      const k1 = X.line(g, cx - hw * .6 - 24, cy + 14, cx - hw * .6 + 24, cy - 14, C.bad, 4), k2 = X.line(g, cx + hw * .6 - 24, cy + 14, cx + hw * .6 + 24, cy - 14, C.bad, 4);
      X.grow(k1, t + 800, 300); X.grow(k2, t + 800, 300);
      [ta, tb, nt, xi, k1, k2].forEach(n => X.gone(n, t + 1700, 350)); t += 2100; });
    const gl = X.text(g, l, cx - hw * .6, cy, X.fit(l, sideW, 30), C.good, { bold: 1 }), gr = X.text(g, r, cx + hw * .6, cy, X.fit(r, sideW, 30), C.good, { bold: 1 });
    X.pop(gl, t, {}); X.pop(gr, t + 150, {}); t += 800;
    const l1 = `${l} · ${par(r)} = ${top}`, l2 = `${l} + ${par(r)} = ${bot}`;
    const e1 = X.text(g, l1, cx, note, X.fit(l1, 330, 24), C.ink), e2 = X.text(g, l2, cx, note + 32, X.fit(l2, 330, 24), C.ink);
    X.in(e1, t, { dy: 14 }); X.in(e2, t + 700, { dy: 14 }); X.pulse(tn, t + 200, 600); X.pulse(bn, t + 900, 600); };

  // ---- arrows: multiply every first item by every second item ----
  B.arrows = (X, d) => { const a = d.a.map(String), b = d.b.map(String), out = d.out.map(String);
    if (!a.length || !b.length || out.length !== a.length * b.length) throw new Error("arrows");
    X.vh(284); const cy = 118, g = X.g(), fs0 = 40, parts = [], ai = [], bi = [];
    a.forEach((s, i) => { let t = sg(s, i === 0); if (a.length > 1) { if (i === 0) t = "(" + t; if (i === a.length - 1) t += ")"; } ai.push(parts.length); parts.push({ s: t, c: PAL[i % 3], bold: 1 }); });
    b.forEach((s, j) => { let t = sg(s, j === 0); if (j === 0) t = "(" + t; if (j === b.length - 1) t += ")"; bi.push(parts.length); parts.push({ s: t, bold: 1 }); });
    const row = X.seq(g, parts, 180, cy, fs0, 346, 0.22); X.in(g, VZ_START_MS, { d: 500 });
    const prod = X.seq(g, out.map((s, i) => ({ s: sg(s, i === 0), c: PAL[Math.floor(i / b.length) % 3], bold: 1 })), 180, 240, 26, 340, 0.3);
    let t = 900, k = 0;
    a.forEach((_, i) => b.forEach((__, j) => { const xa = row.xs[ai[i]], xb = row.xs[bi[j]], up = i % 2 === 0, col = PAL[i % 3], sgn = up ? -1 : 1;
      const y0 = cy + sgn * row.fs * 0.62, hh = 16 + Math.abs(xb - xa) * 0.14 + Math.floor(i / 2) * 16, y1 = y0 + sgn * 12;
      const path = X.add(g, "path", { d: `M${xa},${y0} C${xa},${y0 + sgn * hh * 1.33} ${xb},${y1 + sgn * hh * 1.33} ${xb},${y1}` }, `fill:none;stroke:${col};stroke-width:3.5;stroke-linecap:butt`);
      const head = X.arrowHead(g, xb, y0 + sgn * 2, up ? 90 : -90, col, 11);
      X.pulse(row.els[ai[i]], t, 500, 1.18); X.draw(path, t, VZ_ARROW_MS); X.in(head, t + VZ_ARROW_MS - 80, { d: 150 });
      X.pop(prod.els[k], t + VZ_ARROW_MS, {}); t += VZ_ARROW_MS + 450; k++; })); };

  // ---- gcf: split each term, slide the common piece out front ----
  B.gcf = (X, d) => { const gs = String(d.g), T = d.terms.map(String), P = d.parts.map(String); if (!T.length || T.length !== P.length) throw new Error("gcf"); X.vh(280);
    const g = X.g(), n = T.length;
    const r1 = X.seq(g, T.map((s, i) => ({ s: sg(s, i === 0), bold: 1 })), 180, 36, 28, 340, 0.3); X.in(g, VZ_START_MS, { d: 400 });
    const colW = 360 / n, y2 = 124; let t = 900; const gEls = [], pEls = [], junk = [];
    T.forEach((s, i) => { const cx = (i + .5) * colW, grp = X.seq(g, [{ s: gs, c: C.hot, bold: 1 }, { s: "·" }, { s: par(P[i]), bold: 1 }], cx, y2, 24, colW - 8, 0.25);
      const ln = X.line(g, r1.xs[i], 58, cx, y2 - 28, C.mute, 2.5), hd = X.arrowHead(g, cx, y2 - 24, 90, C.mute, 8);
      X.in(ln, t, { d: 300 }); X.in(hd, t + 250, { d: 150 }); grp.els.forEach(e => X.in(e, t + 300, { dy: 12, d: 400 }));
      gEls.push(grp.els[0]); pEls.push(grp.els[2]); junk.push(grp.els[1], ln, hd); t += VZ_ROW_MS - 150; });
    t += 700;
    const fin = X.seq(g, [{ s: gs, c: C.hot, bold: 1 }, { s: "(" }, ...P.map((s, i) => ({ s: sg(s, i === 0), bold: 1 })), { s: ")" }], 180, 224, 30, 340, 0.2);
    const fg = fin.els[0], parts = fin.els.slice(2, 2 + n), br = [fin.els[1], fin.els[fin.els.length - 1]];
    gEls.forEach(e => { X.mv(e, t, VZ_MOVE_MS, fg._cx - e._cx, fg._cy - e._cy); X.gone(e, t + VZ_MOVE_MS - 200, 250); });
    pEls.forEach((e, i) => { X.mv(e, t, VZ_MOVE_MS, parts[i]._cx - e._cx, parts[i]._cy - e._cy); X.gone(e, t + VZ_MOVE_MS - 200, 250); });
    junk.forEach(e => X.gone(e, t, 300));
    X.in(fg, t + VZ_MOVE_MS - 250, { d: 350 }); parts.forEach(e => X.in(e, t + VZ_MOVE_MS - 250, { d: 350 })); br.forEach(e => X.in(e, t + VZ_MOVE_MS - 400, { d: 500 }));
    X.pulse(fg, t + VZ_MOVE_MS + 100, 600, 1.3); };

  // ---- groups: two boxed pairs, each pulls out a factor, the matching bracket merges ----
  B.groups = (X, d) => { const G = d.g; if (!Array.isArray(G) || G.length !== 2) throw new Error("groups"); const ins = String(d.inside), out = String(d.out); X.vh(280);
    const g = X.g(), f1 = String(G[0].f), f2 = String(G[1].f), fr = String(G[0].from), to = String(G[1].from), neg2 = /^[−-]/.test(to.trim());
    const r1 = X.seq(g, [{ s: fr, c: PAL[0] }, { s: neg2 ? "−" : "+" }, { s: neg2 ? to.trim().slice(1).trim() : to, c: PAL[1] }], 180, 40, 24, 336, 0.5);
    const boxes = [0, 2].map((k, i) => { const e = r1.els[k], b = X.add(g, "rect", { x: e._cx - e._w / 2 - 8, y: e._cy - r1.fs * .8, width: e._w + 16, height: r1.fs * 1.6, rx: 10 }, `fill:${TINT(PAL[i], 14)};stroke:${PAL[i]};stroke-width:3`); g.insertBefore(b, g.firstChild); return b; });
    r1.els.forEach(e => X.in(e, VZ_START_MS, { d: 400 })); boxes.forEach((b, i) => X.in(b, VZ_START_MS + 300 + i * 400, { s: .9, d: 450 }));
    let t = 1600; const fE = [], iE = [], hl = [], junk = [];
    [f1, f2].forEach((f, i) => { const cx = i ? 262 : 98, hasP = /^\s*\(.*\)\s*$/.test(ins), grp = X.seq(g, hasP ? [{ s: f, c: PAL[i], bold: 1 }, { s: ins, bold: 1 }] : [{ s: f, c: PAL[i], bold: 1 }, { s: "(" }, { s: ins, bold: 1 }, { s: ")" }], cx, 128, 26, 170, hasP ? 0.45 : 0.1), ii = hasP ? 1 : 2;
      const ie = grp.els[ii], hb = X.add(g, "rect", { x: ie._cx - ie._w / 2 - 6, y: 128 - 21, width: ie._w + 12, height: 42, rx: 8 }, `fill:${TINT(C.good, 22)};stroke:${C.good};stroke-width:2.5`); g.insertBefore(hb, g.firstChild);
      const src = r1.els[i * 2], ln = X.line(g, src._cx, 40 + r1.fs * .85, cx, 128 - 30, PAL[i], 2.5); X.in(ln, t, { d: 300 });
      X.in(grp.els[0], t + 200, { dy: -14, d: 450 }); X.pulse(grp.els[0], t + 700, 500, 1.3); const par2 = hasP ? [] : [grp.els[1], grp.els[3]]; par2.forEach(e => X.in(e, t + 400)); X.in(ie, t + 400); X.in(hb, t + 400);
      fE.push(grp.els[0]); iE.push(ie); hl.push(hb); junk.push(...par2, ln); t += 1100; });
    t += 500; hl.forEach(h => X.pulse(h, t, 700, 1.12)); t += 900;
    const br = out.match(/\([^()]*\)/g) || []; let F = null, I = null, fin = null;
    if (br.length === 2) { const norm = s => s.replace(/\s/g, ""), ii = norm(br[0]) === norm(ins) ? 0 : 1;
      fin = X.seq(g, ii === 1 ? [{ s: br[0], bold: 1 }, { s: br[1], c: C.good, bold: 1 }] : [{ s: br[0], c: C.good, bold: 1 }, { s: br[1], bold: 1 }], 180, 222, 32, 340, 0.1); F = fin.els[ii === 1 ? 0 : 1]; I = fin.els[ii === 1 ? 1 : 0]; }
    else { fin = X.seq(g, [{ s: out, bold: 1 }], 180, 222, 32, 340); F = fin.els[0]; I = null; }
    fE.forEach(e => { X.mv(e, t, VZ_MOVE_MS, F._cx - e._cx, F._cy - e._cy); X.gone(e, t + VZ_MOVE_MS - 200, 250); });
    iE.forEach(e => { const T = I || F; X.mv(e, t, VZ_MOVE_MS, T._cx - e._cx, T._cy - e._cy); X.gone(e, t + VZ_MOVE_MS - 200, 250); });
    junk.forEach(e => X.gone(e, t, 300)); hl.forEach(h => X.gone(h, t + 200, 500));
    fin.els.forEach(e => X.pop(e, t + VZ_MOVE_MS - 250, {})); };

  // ---- like: every like-term row in one color, then the terms slide together into the sum ----
  B.like = (X, d) => { const R = d.rows; if (!Array.isArray(R) || !R.length) throw new Error("like"); const n = R.length, pitch = Math.min(60, 236 / n); X.vh(Math.max(150, 24 + n * pitch + 24));
    const g = X.g(), rows = []; let t = VZ_START_MS;
    R.forEach((row, i) => { const col = PAL[i % 5], y = 24 + pitch * (i + .5), T = row.terms.map(String), sum = String(row.sum);
      const parts = T.map((s, k) => ({ s: sg(s, k === 0), c: col, bold: 1 })); parts.push({ s: "=", c: C.mute }); parts.push({ s: sum, c: col, bold: 1 });
      const sq = X.seq(g, parts, 192, y, 30, 312, 0.3), nT = T.length, terms = sq.els.slice(0, nT), eq = sq.els[nT], sumEl = sq.els[nT + 1];
      const dot = X.add(g, "circle", { cx: 14, cy: y, r: 7 }, `fill:${col}`); X.in(dot, t, { d: 300 }); terms.forEach(e => X.in(e, t, { dy: 8, d: 350 }));
      const ul = terms.map((e, k) => { const y2 = y + sq.fs * .72, w = e._w + 4, dash = ["", "", "7 5", "2 5", ""][i % 5], extra = dash ? `stroke-dasharray:${dash};` : "";
        const grp = X.g(g, "transform-box:fill-box;transform-origin:0% 50%"); X.line(grp, e._cx - w / 2, y2, e._cx + w / 2, y2, col, 3.5, extra);
        if (i % 5 === 1) X.line(grp, e._cx - w / 2, y2 + 6, e._cx + w / 2, y2 + 6, col, 3.5); if (i % 5 === 4) grp.firstChild.setAttribute("stroke-dasharray", "10 3 3 3");
        X.grow(grp, t + 450 + k * 250, 350); return grp; });
      rows.push({ sq, ul, terms, eq, sumEl, y, col }); t += VZ_FADE_MS + 650; });
    t += 600;
    rows.forEach((r, i) => { const T0 = t + i * 300;
      // copies of the terms slide to where the sum will stand, the originals stay (dimmed) so the row ends as "terms = sum"
      r.terms.forEach(e => { const c = X.text(g, e.textContent, e._cx, e._cy, e._fs, r.col, { bold: 1 }); X.mv(c, T0, VZ_MOVE_MS - 200, r.sumEl._cx - e._cx, 0); X.gone(c, T0 + VZ_MOVE_MS - 500, 300); X.A(e, [{ opacity: 1 }, { opacity: .55 }], T0, 500, null, "forwards"); });
      r.ul.forEach(u => X.gone(u, T0 + 300, 400)); X.in(r.eq, T0 + VZ_MOVE_MS - 400, { d: 300 }); X.pop(r.sumEl, T0 + VZ_MOVE_MS - 250, {}); }); };

  // ---- split: one line forks into two columns ----
  B.split = (X, d) => { const L = d.l.map(String), Rr = d.r.map(String), M = Array.isArray(d.m) ? d.m.map(String) : null, from = String(d.from); if (!L.length || !Rr.length) throw new Error("split"); X.vh(284);
    const g = X.g(), top = X.text(g, from, 180, 30, X.fit(from, 340, 26), C.ink, { bold: 1 }); X.in(top, VZ_START_MS, { dy: -10 });
    const three = !!(M && M.length), all = [L, M || [], Rr], longest = Math.max(...all.flat().map(q => X.wid(q, 18))), stack = longest > (three ? 106 : 160);
    if (stack) return splitStacked(X, g, [L, ...(three ? [M] : []), Rr], (three ? [PAL[0], PAL[2], PAL[1]] : [PAL[0], PAL[1]]));
    const cols = three ? [[L, 62, PAL[0]], [M, 180, PAL[2]], [Rr, 298, PAL[1]]] : [[L, 94, PAL[0]], [Rr, 266, PAL[1]]], cw = three ? 114 : 172, tw = three ? 106 : 160;
    const n = Math.max(L.length, Rr.length, M ? M.length : 0), H = Math.min(52, (284 - 112 - 24) / n); let tt = 900;
    cols.forEach(([lines, x, col], ci) => { const br = X.add(g, "path", { d: `M180,52 C180,86 ${x},70 ${x},102` }, `fill:none;stroke:${col};stroke-width:4`);
      X.draw(br, tt + ci * 150, 650); const hd = X.arrowHead(g, x, 108, 90, col, 11); X.in(hd, tt + ci * 150 + 600, { d: 150 });
      const card = X.add(g, "rect", { x: x - cw / 2, y: 114, width: cw, height: 16 + lines.length * H, rx: 14 }, `fill:${TINT(col, 10)};stroke:${col};stroke-width:2.5`); X.in(card, tt + ci * 150 + 650, { d: 300 });
      lines.forEach((s, i) => { const last = i === lines.length - 1, e = X.text(g, s, x, 114 + 8 + H * (i + .5), X.fitH(s, H * .4, X.fit(s, tw, last ? 22 : 20)), last ? col : C.ink, { bold: last });
        const t0 = tt + 950 + i * 800; X.in(e, t0, { dy: -10 }); if (last) X.pop(e, t0, {});
        if (i < lines.length - 1) { const a = X.line(g, x, 114 + 8 + H * (i + 1) - 11, x, 114 + 8 + H * (i + 1) + 3, C.mute, 2.5); X.in(a, t0 + 350, { d: 250 }); } }); }); };
  // long lines: the branches become full-width cards one under the other, joined by a rail on the left
  function splitStacked(X, g, groups, cols) { const nl = groups.reduce((a, q) => a + q.length, 0), top = 62, gap = 10, H = Math.min(34, (284 - top - 8 - groups.length * (14 + gap) ) / nl); let y = top, tt = 900; const rail = X.add(g, "path", { d: `M14,48 L14,${top + groups.length * 14 + nl * H + (groups.length - 1) * gap - 20}` }, `fill:none;stroke:${C.mute};stroke-width:3`); X.draw(rail, tt - 100, 700);
    groups.forEach((lines, ci) => { const col = cols[ci], h = 14 + lines.length * H, tick = X.line(g, 14, y + 18, 28, y + 18, col, 4); X.in(tick, tt + ci * 500, { d: 250 });
      const card = X.add(g, "rect", { x: 30, y, width: 324, height: h, rx: 14 }, `fill:${TINT(col, 10)};stroke:${col};stroke-width:2.5`); X.in(card, tt + ci * 500, { d: 300 });
      lines.forEach((s, i) => { const last = i === lines.length - 1, e = X.text(g, s, 192, y + 7 + H * (i + .5), X.fitH(s, H * .48, X.fit(s, 310, last ? 22 : 20)), last ? col : C.ink, { bold: last }); X.in(e, tt + ci * 500 + 300 + i * 450, { dy: -8 }); if (last) X.pop(e, tt + ci * 500 + 300 + i * 450, {}); });
      y += h + gap; }); }

  // ---- plug: each number flies from the key into the place of its letter ----
  B.plug = (X, d) => { const P = d.parts, K = d.key; if (!Array.isArray(P) || !P.length || !Array.isArray(K)) throw new Error("plug"); X.vh(284);
    const g = X.g(), kc = new Map(K.map((k, i) => [String(k[0]), { v: String(k[1]), c: PAL[i % 3], i }]));
    const cf = 22, lws = K.map(k => X.wid(`${k[0]} =`, cf)), vws = K.map(k => X.wid(String(k[1]), cf)), chips = K.map((k, i) => lws[i] + 8 + vws[i] + 28), gap = 10, tot = chips.reduce((a, b) => a + b, 0) + gap * (chips.length - 1), sc = Math.min(1, 340 / tot);
    let x = 180 - tot * sc / 2; const chipEl = new Map();
    K.forEach((k, i) => { const w = chips[i] * sc, c = PAL[i % 3], cg = X.g(g); X.add(cg, "rect", { x, y: 14, width: w, height: 44, rx: 22 }, `fill:${TINT(c, 12)};stroke:${c};stroke-width:2.5`);
      const x0 = x + w / 2 - (lws[i] + 8 + vws[i]) * sc / 2; X.text(cg, `${k[0]} =`, x0 + lws[i] * sc / 2, 36, cf * sc, c, { bold: 1 });
      const ve = X.text(cg, String(k[1]), x0 + (lws[i] + 8) * sc + vws[i] * sc / 2, 36, cf * sc, C.ink, { bold: 1 }); chipEl.set(String(k[0]), ve);
      X.in(cg, VZ_START_MS + i * 250, { dy: -10 }); x += (w + gap * sc); });
    const items = P.map(p => ({ s: String(p.s), to: p.to == null ? null : String(p.to) })); let ff = 40, ws, tw = 0; const GP = .12;
    for (let k = 0; k < 6; k++) { ws = items.map(p => Math.max(X.wid(p.s, ff), p.to ? X.wid(p.to, ff) : 0)); tw = ws.reduce((a, b) => a + b, 0) + ff * GP * (items.length - 1); if (tw <= 340 || ff <= VZ_MIN_FS) break; ff = Math.max(VZ_MIN_FS, ff * 340 / tw * .98); }
    // the quadratic formula keeps its real shape: top over bottom, with the bar and the root sign
    const qf = P.length === 10 && items[0].s === "x = (−" && /^\)\)\/\(2$/.test(items[7].s);
    if (qf) { items[0].s = "−"; items[7].s = "2"; items[9].s = ""; items[2].s = "±"; const W = f => items.map(p => Math.max(X.wid(p.s, f), p.to ? X.wid(p.to, f) : 0)); ff = 26; const lead = f => X.wid("x = ", f), tot = f => lead(f) + W(f).slice(0, 7).reduce((a, b) => a + b, 0) + f * 2.2; while (tot(ff) > 344 && ff > 11) ff -= .5; ws = W(ff); }
    const rows = [[]]; let acc = 0; if (!qf) items.forEach((p, i) => { const first = !rows[rows.length - 1].length, w = ws[i] + (first ? 0 : ff * GP); if (!first && acc + w > 340) { rows.push([i]); acc = ws[i]; } else { rows[rows.length - 1].push(i); acc += w; } });
    const lh = ff * 1.7, fy0 = rows.length > 1 ? 112 : 132, fl = X.g(g), pos = []; X.in(fl, 700, { dy: 14 });
    rows.forEach((idx, r) => { const rt = idx.reduce((a, i) => a + ws[i], 0) + ff * GP * (idx.length - 1); let px = 180 - rt / 2; idx.forEach(i => { pos[i] = [px + ws[i] / 2, fy0 + r * lh]; px += ws[i] + ff * GP; }); });
    if (qf) { const bar = 150, yn = bar - ff * .95, yd = bar + ff * .95, lw = X.wid("x = ", ff), nw = ws.slice(0, 7).reduce((a, b) => a + b, 0) + ff * 1.43, x0 = 180 - (lw + nw + ff * .55) / 2, n0 = x0 + lw + ff * .45; X.text(fl, "x =", x0 + X.wid("x =", ff) / 2, bar, ff, C.ink);
      let px = n0; for (let i = 0; i < 7; i++) { if (i === 3) { px += ff * .95; const rw = ws[3] + ws[4] + ws[5] + ws[6]; X.sqrt(fl, px, yn - ff * .68, yn + ff * .5, rw + ff * .05, ff, C.ink); } if (i === 2) px += ff * .4; pos[i] = [px + ws[i] / 2, yn]; px += ws[i]; }
      const dw = ws[7] + ws[8]; px = n0 + nw / 2 - dw / 2; for (const i of [7, 8]) { pos[i] = [px + ws[i] / 2, yd]; px += ws[i]; } pos[9] = [px, yd]; X.line(fl, n0 - ff * .1, bar, n0 + nw + ff * .1, bar, C.ink, 2); }
    let t = 1100;
    items.forEach((p, i) => { if (!p.s) return; const [cx, fy] = pos[i], key = kc.get(p.s.trim()), base = X.text(fl, p.s, cx, fy, ff, key ? key.c : C.ink, { bold: !!key });
      if (p.to != null && key) { const src = chipEl.get(p.s.trim()), nm = X.text(g, p.to, cx, fy, ff, key.c, { bold: 1 });
        if (src) { const dx = src._cx - cx, dy = src._cy - fy; X.A(nm, [{ opacity: 0, transform: `translate(${dx}px,${dy}px) scale(.7)`, offset: 0 }, { opacity: 1, transform: `translate(${dx * .6}px,${dy * .6 - 10}px) scale(1)`, offset: .2 }, { opacity: 1, transform: "translate(0px,0px) scale(1)", offset: 1 }], t, VZ_MOVE_MS + 150); }
        else X.in(nm, t);
        X.A(base, [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(.5)" }], t + VZ_MOVE_MS - 350, 350, null, "forwards"); X.pulse(src || nm, t - 200, 500, 1.2); t += VZ_MOVE_MS - 100; } }); };

  // ---- calc: small sums, one row at a time ----
  B.calc = (X, d) => { const R = d.rows; if (!Array.isArray(R) || !R.length) throw new Error("calc"); const n = R.length, pitch = Math.min(60, 236 / n); X.vh(Math.max(150, 20 + pitch * n + 24));
    const g = X.g(); let t = VZ_START_MS;
    R.forEach((row, i) => { const y = 24 + pitch * (i + .5), l = String(row[0]), r = String(row[1]);
      const sq = X.seq(g, [{ s: l, bold: 1 }, { s: "=", c: C.mute }, { s: r, c: C.good, bold: 1 }], 186, y, Math.min(X.fitH(l, pitch * .46, 38), X.fitH(r, pitch * .46, 38), pitch * 0.62), 310, 0.35);
      const nn = X.text(g, String(i + 1), 12, y, 18, C.mute); X.in(nn, t, { d: 300 });
      X.in(sq.els[0], t, { dy: 10 }); X.in(sq.els[1], t + 600, { d: 250 }); X.pop(sq.els[2], t + 750, {}); t += VZ_ROW_MS + 400; }); };

  // ---- both: the same thing lands on both sides ----
  B.both = (X, d) => { const l = String(d.l), r = String(d.r), op = String(d.op), l2 = String(d.l2), r2 = String(d.r2); X.vh(276);
    const g = X.g(), cap = X.text(g, "same on both sides", 180, 16, 18, C.mute); X.in(cap, 300);
    let eq = 40, pad = 28, fs = 34; const need = f => Math.max(X.wid(l, f) + X.wid(r, f), X.wid(l2, f) + X.wid(r2, f)) + 2 * pad + eq;
    for (let k = 0; k < 6 && need(fs) > 350 && fs > VZ_MIN_FS; k++) fs = Math.max(VZ_MIN_FS, fs - 2);
    if (need(fs) > 356) { pad = 14; eq = 28; const lo = Math.max(...[l, r, l2, r2].map(minFs)); while (need(fs) > 350 && fs > lo) fs--; }   // two long logs: slimmer boxes instead of running off the edge
    const row = (a, b, cy, col) => { const wa = X.wid(a, fs) + pad, wb = X.wid(b, fs) + pad, tot = wa + wb + eq, x0 = 180 - tot / 2, gg = X.g(g);
      X.add(gg, "rect", { x: x0, y: cy - 28, width: wa, height: 56, rx: 14 }, `fill:${C.card};stroke:${col};stroke-width:3`); X.add(gg, "rect", { x: x0 + wa + eq, y: cy - 28, width: wb, height: 56, rx: 14 }, `fill:${C.card};stroke:${col};stroke-width:3`);
      X.text(gg, a, x0 + wa / 2, cy, X.fitH(a, 25, fs), C.ink, { bold: 1 }); X.text(gg, "=", x0 + wa + eq / 2, cy, fs, C.ink, { bold: 1 }); X.text(gg, b, x0 + wa + eq + wb / 2, cy, X.fitH(b, 25, fs), C.ink, { bold: 1 });
      return { g: gg, ca: x0 + wa / 2, cb: x0 + wa + eq + wb / 2 }; };
    const r1 = row(l, r, 126, C.mute); X.in(r1.g, VZ_START_MS, { d: 450 });
    const cf = Math.min(24, X.fit(op, 130, 24)), cw = X.wid(op, cf) + 30; let t = 1000;
    [r1.ca, r1.cb].forEach(c0 => { const cx = Math.max(cw / 2 + 2, Math.min(358 - cw / 2, c0)), cg = X.g(g); X.add(cg, "rect", { x: cx - cw / 2, y: 54, width: cw, height: 38, rx: 19 }, `fill:${C.hot}`); X.text(cg, op, cx, 73, cf, "var(--bg)", { bold: 1 });
      X.A(cg, [{ opacity: 0, transform: "translate(0px,-60px)", offset: 0 }, { opacity: 1, transform: "translate(0px,6px)", offset: .6 }, { opacity: 1, transform: "translate(0px,-3px)", offset: .8 }, { opacity: 1, transform: "translate(0px,0px)", offset: 1 }], t, 900, "ease-in"); });
    t += 1700; const ar = X.line(g, 180, 160, 180, 188, C.hot, 4); X.in(ar, t, { d: 300 }); const hd = X.arrowHead(g, 180, 196, 90, C.hot, 11); X.in(hd, t + 250, { d: 150 });
    const r2g = row(l2, r2, 232, C.good); X.in(r2g.g, t + 350, { dy: -50, d: 700 }); X.A(r1.g, [{ opacity: 1 }, { opacity: .5 }], t + 300, 500, null, "forwards"); };

  // ---- roots: groups of n escape the root sign ----
  B.roots = (X, d) => { const n = Math.max(2, Math.round(+d.n)), raw = d.items.map(String), out = d.out == null ? "" : String(d.out); if (!raw.length) throw new Error("roots"); X.vh(210);
    const order = []; raw.forEach(s => { if (!order.includes(s)) order.push(s); }); const items = []; order.forEach(s => raw.forEach(q => { if (q === s) items.push(s); }));
    const groups = [], left = []; order.forEach(s => { const idx = []; items.forEach((q, i) => { if (q === s) idx.push(i); }); const k = Math.floor(idx.length / n); for (let m = 0; m < k; m++) groups.push(idx.slice(m * n, (m + 1) * n)); idx.slice(k * n).forEach(i => left.push(i)); });
    const E = groups.length, N = items.length, g = X.g(), cy = 124, esc = E ? Math.min(124, Math.max(64, E * 16 + 14, X.wid(out, 26) + 14)) : 0;
    const sx = 6 + esc + 4, availW = VW - 6 - sx - 46, maxCh = Math.max(...items.map(s => X.wid(s, 20))) / 20, pitch = Math.min(44, Math.max(availW / N, 14));
    const fs = Math.max(VZ_MIN_FS, Math.min(34, pitch * 0.85 / (maxCh * 0.6 / 1) * 0.6 / 0.6, pitch / (maxCh + 0.15)));
    const ix = i => sx + 34 + pitch * (i + .5), vx1 = sx + 34 + pitch * N + 6, vx0 = sx + 22;
    const sign = X.add(g, "path", { d: `M${sx},${cy + 2} L${sx + 8},${cy + 18} L${sx + 22},${cy - 40} L${vx1},${cy - 40}` }, `fill:none;stroke:${C.ink};stroke-width:4.5;stroke-linejoin:round;stroke-linecap:round`); X.draw(sign, VZ_START_MS, 800);
    if (n > 2) { const nt = X.text(g, String(n), sx + 10, cy - 58, 18, C.ink, { bold: 1 }); X.in(nt, 700); }
    const els = items.map((s, i) => { const e = X.text(g, s, ix(i), cy, fs, C.ink, { bold: 1 }); X.pop(e, 700 + i * 90, {}); return e; });
    let t = 700 + N * 90 + 700; const tokens = [], ep = E ? Math.min(20, (esc - 12) / E) : 0;
    groups.forEach((gi, k) => { const mid = (ix(gi[0]) + ix(gi[gi.length - 1])) / 2, ring = X.add(g, "ellipse", { cx: mid, cy: cy, rx: pitch * gi.length / 2 - 1, ry: fs * .95 }, `fill:${TINT(PAL[k % 5], 12)};stroke:${PAL[k % 5]};stroke-width:3`);
      g.insertBefore(ring, g.firstChild); X.in(ring, t, { s: .6, d: 450 });
      const ex = 6 + esc / 2 - (E - 1) * ep / 2 + k * ep, tok = X.text(g, items[gi[0]], ex, cy, fs, PAL[k % 5], { bold: 1 }); tokens.push(tok);
      gi.forEach(i => { X.mv(els[i], t + 600, 500, mid - els[i]._cx, 0); X.gone(els[i], t + 800, 300); }); X.gone(ring, t + 1500, 400);
      X.A(tok, [{ opacity: 0, transform: `translate(${mid - ex}px,0px) scale(.8)`, offset: 0 }, { opacity: 1, transform: `translate(${(mid - ex) * .5}px,-50px) scale(1.15)`, offset: .5 }, { opacity: 1, transform: "translate(0px,0px) scale(1)", offset: 1 }], t + 900, 900);
      t += 2100; });
    if (E && out) { const o = X.text(g, out, 6 + esc / 2 + 2, cy, X.fit(out, esc - 4, 30), C.good, { bold: 1 }); tokens.forEach(e => X.gone(e, t, 300)); X.pop(o, t + 100, {}); t += 700; }
    if (!left.length) { const one = X.text(g, "1", (vx0 + vx1) / 2, cy, fs, C.mute); X.in(one, t - 500); }
    else left.forEach(i => X.pulse(els[i], t, 600, 1.25)); };

  // ---- swap: x and y trade places along arcs ----
  B.swap = (X, d) => { const F = d.from.map(String), T = d.to.map(String); if (!F.length || F.length !== T.length) throw new Error("swap"); X.vh(240);
    const g = X.g(), fs0 = 46; let fs = fs0, ws; const gp = .35;
    for (let k = 0; k < 4; k++) { ws = F.map((s, i) => Math.max(X.wid(s, fs), X.wid(T[i], fs))); const tt = ws.reduce((a, b) => a + b, 0) + gp * fs * (F.length - 1); if (tt <= 340 || fs <= VZ_MIN_FS) break; fs = Math.max(VZ_MIN_FS, fs * 340 / tt * .98); }
    const tot = ws.reduce((a, b) => a + b, 0) + gp * fs * (F.length - 1); let x = 180 - tot / 2; const cx = [], cy = 105; ws.forEach(w => { cx.push(x + w / 2); x += w + gp * fs; });
    const moved = []; F.forEach((s, i) => { if (s === T[i]) return; const j = T.findIndex((q, k) => q === s && F[k] !== T[k] && !moved.some(m => m.to === k)); if (j >= 0) moved.push({ from: i, to: j }); });
    const els = F.map((s, i) => { const mv = moved.find(m => m.from === i), col = mv ? PAL[moved.indexOf(mv) % 2] : C.ink; const e = X.text(g, s, cx[i], cy, fs, col, { bold: 1 }); X.in(e, VZ_START_MS + i * 150, { dy: 10 }); return e; });
    let t = VZ_START_MS + F.length * 150 + 500;
    moved.forEach((m, k) => { const up = k % 2 === 0, col = PAL[k % 2], a = cx[m.from], b = cx[m.to], lift = 52 * (up ? 1 : -1);
      const arc = X.add(g, "path", { d: `M${a},${cy + (up ? -26 : 26)} Q${(a + b) / 2},${cy + (up ? -26 : 26) - lift * 1.6} ${b},${cy + (up ? -26 : 26)}` }, `fill:none;stroke:${col};stroke-width:3;stroke-dasharray:7 6;opacity:.9`); X.in(arc, t, { d: 500 }); });
    t += 700;
    moved.forEach((m, k) => { const up = k % 2 === 0; X.arc(els[m.from], t, 1200, cx[m.to] - cx[m.from], 0, up ? 60 : -60); });
    F.forEach((s, i) => { if (s !== T[i] && !moved.some(m => m.from === i)) { const j = moved.some(m => m.to === i); if (j) return; const nw = X.text(g, T[i], cx[i], cy, fs, PAL[2], { bold: 1 }); X.gone(els[i], t, 700); X.in(nw, t + 400, { d: 600 }); } });
    if (moved.length === 2) { const a = F[moved[0].from], b = F[moved[1].from], lb = X.text(g, `${a} and ${b} trade places`, 180, 200, X.fit(`${a} and ${b} trade places`, 330, 22), C.mute); X.in(lb, t + 900, { dy: 8 }); } };

  // ---- fexp: bottom is the root, top is the power ----
  B.fexp = (X, d) => { const base = String(d.base), p = String(d.p), r = String(d.r), root = String(d.root), ans = String(d.ans), neg = +d.neg ? 1 : 0; X.vh(282);
    const g = X.g(), bf = Math.min(66, X.fit(base, 120, 66)), bw = X.wid(base, bf), ef = 28, fw = Math.max(X.wid(p, ef), X.wid(r, ef)) + 6, sw = neg ? X.wid("−", ef) + 2 : 0, totw = bw + 8 + sw + fw, x0 = 180 - totw / 2;
    const be = X.text(g, base, x0 + bw / 2, 66, bf, C.ink, { bold: 1 }); X.pop(be, VZ_START_MS, {});
    const fx = x0 + bw + 8 + sw + fw / 2, pe = X.text(g, p, fx, 34, ef, C.ink, { bold: 1 }), re = X.text(g, r, fx, 72, ef, C.ink, { bold: 1 }), bar = X.line(g, fx - fw / 2, 53, fx + fw / 2, 53, C.ink, 3.5);
    [pe, re, bar].forEach(e => X.in(e, VZ_START_MS + 500, { dx: -14 })); if (neg) { const ne = X.text(g, "−", x0 + bw + 8 + sw / 2, 53, ef, C.ink, { bold: 1 }); X.in(ne, VZ_START_MS + 500); }
    let t = 1700; const lab = (s, col, ti) => { const e = X.text(g, s, 180, 114, 20, col, { bold: 1 }); X.in(e, ti, { dy: 6 }); return e; };
    const bb = /^[−-]/.test(base) ? "(" + base + ")" : base;
    const ring1 = X.add(g, "ellipse", { cx: fx, cy: 72, rx: fw / 2 + 8, ry: 19 }, `fill:${TINT(C.root, 14)};stroke:${C.root};stroke-width:3`); X.in(ring1, t, { s: .6 });
    const l1 = lab("bottom number = the root", C.root, t), e1 = X.text(g, `${rootSym(r)}${bb} = ${root}`, 180, 156, 30, C.root, { bold: 1 }); X.in(e1, t + 500, { dy: 14 }); X.pulse(re, t, 600, 1.35);
    t += 2300; const ring2 = X.add(g, "ellipse", { cx: fx, cy: 34, rx: fw / 2 + 8, ry: 19 }, `fill:${TINT(C.pow, 14)};stroke:${C.pow};stroke-width:3`); X.in(ring2, t, { s: .6 }); X.gone(ring1, t, 300); X.gone(l1, t, 300);
    const l2 = lab("top number = the power", C.pow, t + 200); X.pulse(pe, t, 600, 1.35);
    const e2 = X.text(g, `${par(root)}<sup>${p}</sup> = ${ans}`, 180, 198, 30, C.pow, { bold: 1 }); X.in(e2, t + 700, { dy: 14 });
    if (neg) { t += 2400; X.gone(ring2, t, 300); X.gone(l2, t, 300); lab("negative exponent: flip it", C.hot, t + 200);
      const one = X.text(g, "1", 180, 232, 24, C.hot, { bold: 1 }), fb = X.line(g, 180 - 38, 246, 180 + 38, 246, C.hot, 3.5), den = X.text(g, ans, 180, 264, 24, C.hot, { bold: 1 });
      [one, fb, den].forEach(e => X.in(e, t + 700, { dy: -14 })); X.pulse(den, t + 1300, 500, 1.3); } else { t += 1200; X.gone(ring2, t, 300); } };

  // ---- flip: a negative exponent moves across the bar and loses its minus ----
  B.flip = (X, d) => { const from = String(d.from), stay = String(d.stay), move = String(d.move), out = String(d.out); X.vh(250);
    const g = X.g(), orig = stay !== "1" && from.startsWith(stay) ? from.slice(stay.length) : from, fs = 44, by = 118, ny = 76, dy_ = 168, bw = Math.max(150, X.wid(from, fs) + 60);
    const bar = X.line(g, 180 - bw / 2, by, 180 + bw / 2, by, C.ink, 4); X.in(bar, VZ_START_MS, { d: 400 });
    const hasStay = stay !== "1", sw = hasStay ? X.wid(stay, fs) : 0, ow = X.wid(orig, fs), tw = sw + (hasStay ? 10 : 0) + ow, nx0 = 180 - tw / 2;
    const se = hasStay ? X.text(g, stay, nx0 + sw / 2, ny, fs, C.ink, { bold: 1 }) : null, ox = nx0 + sw + (hasStay ? 10 : 0) + ow / 2, oe = X.text(g, orig, ox, ny, fs, C.bad, { bold: 1 });
    const one = X.text(g, "1", 180, dy_, fs, C.ink, { bold: 1 }), mw = X.wid(move, fs), ne = X.text(g, move, ox, ny, fs, C.good, { bold: 1 });
    if (se) X.in(se, VZ_START_MS + 300); X.in(oe, VZ_START_MS + 300); X.in(one, VZ_START_MS + 500);
    const cap = X.text(g, "move it down, lose the −", 180, 222, 22, C.mute); X.in(cap, 1100, { dy: 8 });
    const ring = X.add(g, "ellipse", { cx: ox, cy: ny, rx: ow / 2 + 10, ry: 30 }, `fill:${TINT(C.bad, 12)};stroke:${C.bad};stroke-width:3`); X.in(ring, 1000, { s: .7 });
    const t = 1900, dx = 180 - ox, dy = dy_ - ny;
    X.A(oe, [{ opacity: 1, transform: "translate(0px,0px)", offset: 0 }, { opacity: 1, transform: `translate(${dx * .3}px,${dy * .3}px)`, offset: .3 }, { opacity: 0, transform: `translate(${dx * .6}px,${dy * .6}px)`, offset: .7 }, { opacity: 0, transform: `translate(${dx}px,${dy}px)`, offset: 1 }], t, VZ_MOVE_MS + 200, null, "forwards");
    X.A(ne, [{ opacity: 0, transform: "translate(0px,0px)", offset: 0 }, { opacity: 0, transform: `translate(${dx * .3}px,${dy * .3}px)`, offset: .3 }, { opacity: 1, transform: `translate(${dx * .6}px,${dy * .6}px)`, offset: .7 }, { opacity: 1, transform: `translate(${dx}px,${dy}px)`, offset: 1 }], t, VZ_MOVE_MS + 200);
    X.gone(ring, t, 300); X.gone(one, t + VZ_MOVE_MS - 400, 350); if (!hasStay) { const o1 = X.text(g, "1", ox, ny, fs, C.ink, { bold: 1 }); X.in(o1, t + VZ_MOVE_MS, {}); }
    };

  // ---- check: plug each candidate in and compare ----
  B.check = (X, d) => { const R = d.rows; if (!Array.isArray(R) || !R.length) throw new Error("check"); const n = R.length, stack = R.some(r => X.wid(String(r.l), 18) > 146 || X.wid(String(r.r), 18) > 146), H = Math.min(stack ? 104 : 88, 262 / n); X.vh(Math.max(160, 14 + n * H));
    const g = X.g(); let t = VZ_START_MS; X.boxed = stack;
    R.forEach((row, i) => { const y = 8 + H * i + H / 2, ok = !!(+row.ok), col = ok ? C.good : C.bad, gg = X.g(g), top = y - H / 2 + 3;
      const box = X.add(gg, "rect", { x: 6, y: top, width: 348, height: H - 6, rx: 14 }, `fill:${C.card};stroke:${C.line};stroke-width:2`);
      const lab = (stack ? X.raw : X.text)(gg, `x = ${row.x}`, 20, top + 17, 20, C.ink, { anchor: "start", bold: 1 });
      let le, re, sgn; if (stack) { const roomy = H > 100, ly = top + (roomy ? 47 : 41), ry = top + (roomy ? 77 : 63), L = String(row.l), Rr = String(row.r), k = L.lastIndexOf(" = "), fr = q => /\//.test(plain(q)), flat = (fr(L) || fr(Rr)) && (!roomy || (fr(L) && fr(Rr))), W = flat ? X.rwid : X.wid, T = flat ? X.raw : X.text;
        // two lines of one equation: the second "=" stands right under the first one, its value right after it
        let f = 21, ew, gp, wl, wr, pre, tot; do { f--; ew = W("=", f); gp = f * .55; wl = W(L, f); wr = W(Rr, f); pre = k > 0 ? W(L.slice(0, k + 2), f) - ew / 2 : 0; tot = Math.max(wl, pre + ew / 2 + gp + wr); } while (tot > 332 && f > VZ_MIN_FS);
        let x0 = 180 - tot / 2, ex = x0 + pre; if (k <= 0) { x0 = 180 - wl / 2; ex = 180 - (ew + gp + wr) / 2 + ew / 2; } else if (tot > 332) { x0 = Math.max(14, 180 - tot / 2); ex = Math.min(x0 + pre, 346 - wr - gp - ew / 2); }
        le = T(gg, L, x0 + wl / 2, ly, f, C.ink); sgn = X.text(gg, ok ? "=" : "≠", ex, ry, f, col, { bold: 1 }); re = T(gg, Rr, ex + ew / 2 + gp + wr / 2, ry, f, C.ink, { bold: 1 }); }
      else { const ly = y + H / 2 - 24; le = X.text(gg, String(row.l), 88, ly, X.fit(String(row.l), 146, 20), C.ink); re = X.text(gg, String(row.r), 272, ly, X.fit(String(row.r), 146, 20), C.ink); sgn = X.text(gg, ok ? "=" : "≠", 180, ly, 28, col, { bold: 1 }); }
      const ob = X.add(gg, "rect", { x: 6, y: top, width: 348, height: H - 6, rx: 14 }, `fill:${TINT(col, 8)};stroke:${col};stroke-width:3.5`);
      X.in(box, t, { d: 300 }); X.in(lab, t + 100, { dx: -14 }); X.in(le, t + 600, { dx: stack ? -12 : -30 }); X.in(re, t + (stack ? 900 : 600), { dx: 30 }); X.pop(sgn, t + 1300, {}); X.in(ob, t + 1500, { d: 400 });
      if (ok) { const tk = X.tick(gg, 326, top + 19, 16, C.good); X.draw(tk, t + 1600, 450); } else { const xx = X.cross(gg, 326, top + 19, 24, C.bad); X.in(xx, t + 1600, { s: .5, d: 350 }); const sk = X.line(gg, 16, top + 19, 24 + lab._w, top + 19, C.bad, 4); X.grow(sk, t + 1900, 350); X.A(lab, [{ opacity: 1 }, { opacity: 1, offset: .5 }, { opacity: .6 }], t, 2400, null, "forwards"); }
      t += 2500; }); };

  // ---- sort ----
  B.sort = (X, d) => { const norm = s => { s = String(s).replace(/\s+/g, " ").trim(); return /^[−-]/.test(s) ? "−" + s.slice(1).trim() : "+" + s.replace(/^\+\s*/, ""); };
    const F = d.from.map(norm), T = d.to.map(norm), hi = d.hi == null ? -1 : +d.hi, note = d.note ? String(d.note) : ""; if (!F.length || F.length !== T.length) throw new Error("sort");
    const same = F.every((s, i) => s === T[i]); X.vh(same ? 170 : 262); const g = X.g();
    const lay = (arr, cy) => X.seq(g, arr.map(s => ({ s, bold: 1 })), 180, cy, 26, 340, 0.5), match = new Map(), used = new Set();
    F.forEach((s, i) => { const j = T.findIndex((q, k) => q === s && !used.has(k)); used.add(j); match.set(i, j); });
    let t = VZ_START_MS, tgt;
    if (same) { const r = lay(F, 70); r.els.forEach((e, i) => X.in(e, t + i * 150, { dy: 8 })); tgt = r.els[hi]; t += 900; }
    else { const lab1 = X.text(g, "as written", 180, 18, 18, C.mute); X.in(lab1, t); const top = lay(F, 58), bot = X.seq(g, T.map(s => ({ s, bold: 1 })), 180, 168, top.fs, 340, 0.5);
      top.els.forEach((e, i) => { X.in(e, t + i * 150, { dy: 8 }); }); t += F.length * 150 + 500;
      const lab2 = X.text(g, "biggest power first", 180, 118, 18, C.mute); X.in(lab2, t);
      bot.els.forEach(e => e.remove()); const mover = top.els.map((e, i) => { const j = match.get(i), c = X.text(g, F[i], e._cx, e._cy, top.fs, PAL[i % 5], { bold: 1 }); X.in(c, t - 400, { d: 300 }); X.mv(c, t + i * 200, VZ_MOVE_MS, bot.xs[j] - e._cx, 168 - e._cy); return [c, j]; });
      top.els.forEach(e => X.A(e, [{ opacity: 1 }, { opacity: .3 }], t, 500, null, "forwards")); t += F.length * 200 + VZ_MOVE_MS + 300; tgt = null;
      var finalX = bot.xs, finalY = 168, finalW = bot.ws, finalFs = bot.fs; }
    if (hi >= 0 && hi < T.length) { let cx, cy, w, fsz; if (same) { cx = tgt._cx; cy = tgt._cy; w = tgt._w; fsz = tgt._fs; } else { cx = finalX[hi]; cy = finalY; w = finalW[hi]; fsz = finalFs; }
      const box = X.add(g, "rect", { x: cx - w / 2 - 8, y: cy - fsz * .85, width: w + 16, height: fsz * 1.7, rx: 10 }, `fill:${TINT(C.good, 16)};stroke:${C.good};stroke-width:3`); X.in(box, t, { s: .8, d: 450 }); X.pulse(box, t + 450, 600, 1.1);
      if (note) { const nt = X.text(g, note, 180, cy + fsz * 1.6 + 10, X.fit(note, 330, 22), C.good, { bold: 1 }); X.in(nt, t + 300, { dy: 8 }); const ar = X.line(g, cx, cy + fsz * .85 + 6, cx, cy + fsz * 1.6 - 4, C.good, 3); X.in(ar, t + 250, { d: 300 }); } } };

  // ---- graphs ----
  const FN = { sq: x => x * x, abs: Math.abs, lin: x => x, sqrt: x => x >= 0 ? Math.sqrt(x) : NaN, cube: x => x * x * x, cbrt: Math.cbrt };
  const fmtA = a => { a = Math.abs(a); if (Math.abs(a - Math.round(a)) < 1e-9) return String(Math.round(a)); for (let q = 2; q <= 10; q++) { const p = Math.round(a * q); if (Math.abs(p / q - a) < 1e-6) return `${p}/${q}`; } return a.toFixed(2); };
  function frame(X, g, xmin, xmax, ymin, ymax, o) { o = o || {}; const xs = xmax - xmin, ys = ymax - ymin, AW = o.aw || 312, AH = 196; let ux, uy;
    if (o.eq === false) { ux = AW / xs; uy = AH / ys; } else ux = uy = Math.min(AW / xs, AH / ys);
    const w = xs * ux, h = ys * uy, x0 = 352 - AW + (AW - w) / 2, y0 = 38 + (AH - h) / 2, px = x => x0 + (x - xmin) * ux, py = y => y0 + h - (y - ymin) * uy;
    const fg = X.g(g); X.in(fg, 0, { d: X.calm ? 120 : 500 }); const id = "rrvc" + (++uid);
    X.add(fg, "rect", { x: x0, y: y0, width: w, height: h }, `fill:${C.card};stroke:${C.line};stroke-width:2`);
    const stepFor = (u, minPx) => { for (const s of [1, 2, 5, 10, 20, 50]) if (s * u >= minPx) return s; return 100; };
    const sx = stepFor(ux, 40), sy = stepFor(uy, 28);
    const gx = o.thin && ux < 8 ? sx : 1, gy = o.thin && uy < 8 ? sy : 1;
    for (let x = Math.ceil(xmin); x <= xmax; x++) if (x % gx === 0) X.line(fg, px(x), y0, px(x), y0 + h, C.line, 1.2);
    if (o.gridY !== false) for (let y = Math.ceil(ymin); y <= ymax; y++) if (y % gy === 0) X.line(fg, x0, py(y), x0 + w, py(y), C.line, 1.2);
    if (xmin <= 0 && xmax >= 0) X.line(fg, px(0), y0, px(0), y0 + h, C.ink, 2.5); if (ymin <= 0 && ymax >= 0) X.line(fg, x0, py(0), x0 + w, py(0), C.ink, 2.5);
    const xnums = []; if (!o.noXNums) for (let x = Math.ceil(xmin); x <= xmax; x++) if (x % sx === 0) xnums.push(X.text(fg, mi(x), px(x), y0 + h + 14, 18, C.mute));
    if (!o.noYNums) for (let y = Math.ceil(ymin); y <= ymax; y++) if (y % sy === 0 && !(y === Math.ceil(ymin) && py(y) > y0 + h - 12)) X.text(fg, mi(y), x0 - 5, py(y), 18, C.mute, { anchor: "end" });
    const cp = X.add(X.add(X.svg, "defs"), "clipPath", { id }); X.add(cp, "rect", { x: x0, y: y0, width: w, height: h });
    const clipG = X.g(g); clipG.setAttribute("clip-path", `url(#${id})`); const og = X.g(clipG); og.setAttribute("transform", `translate(${px(0)},${py(0)})`);
    return { xnums, fg, clipG, og, x0, y0, w, h, ux, uy, px, py, xmin, xmax, ymin, ymax, xs, ys, id }; }
  const lpath = (F, fn, xa, xb) => { const xsx = new Set(); const N = 200; for (let i = 0; i <= N; i++) xsx.add(xa + (xb - xa) * i / N); [0, 1e-4, 1e-3, .01, .03, .06, .1, .2].forEach(v => { if (xa <= v && v <= xb) xsx.add(v); if (xa <= -v && -v <= xb) xsx.add(-v); });
    const xs = [...xsx].sort((p, q) => p - q), lim = F.ys * 3; let dd = "", pen = false; const pts = []; xs.forEach(x => { const y = fn(x); if (!isFinite(y)) { pen = false; return; } const yc = Math.max(-lim, Math.min(lim, y)); dd += `${pen ? "L" : "M"}${(x * F.ux).toFixed(1)},${(-yc * F.uy).toFixed(1)} `; pen = true; pts.push([x, y]); }); return { d: dd, pts }; };
  const strokeCss = (col, w, extra) => `fill:none;stroke:${col};stroke-width:${w};stroke-linejoin:round;stroke-linecap:round;${extra || ""}`;
  function placer(F, avoid) { const placed = []; return (cx, cy, str, fs, o) => { o = o || {}; const w = F.X.wid(str, fs) + 4, h = fs + 6; let best = null;
      const cands = []; for (const k of [1, 1.9, 2.8]) for (const [sx, sy] of [[1, -1], [-1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [1, 0], [-1, 0]]) cands.push([cx + sx * (w / 2 + 9) * k, cy + sy * (h / 2 + 7) * k]);
      for (const [x, y] of cands) { let sc = 0; const l = x - w / 2, r = x + w / 2, tp = y - h / 2, bt = y + h / 2;
        if (l < F.x0 + 2 || r > F.x0 + F.w - 2 || tp < F.y0 + 2 || bt > F.y0 + F.h - 2) sc += 5000;
        for (const [ax, ay] of avoid) if (ax > l - 3 && ax < r + 3 && ay > tp - 3 && ay < bt + 3) sc += 25;
        for (const p of placed) if (!(r < p.l - 3 || l > p.r + 3 || bt < p.t - 3 || tp > p.b + 3)) sc += 600;
        if (o.dots) for (const [ax, ay] of o.dots) if (ax > l - 8 && ax < r + 8 && ay > tp - 8 && ay < bt + 8) sc += 400;
        sc += Math.hypot(x - cx, y - cy) * .05; if (!best || sc < best.sc) best = { x, y, sc, l, r, t: tp, b: bt }; }
      best.ok = best.sc < 60; if (best.ok) placed.push(best); return best; }; }
  // many small steps along a polyline (screen units), kept inside the frame, so a label can't straddle a thin curve unseen
  const dens = (F, P) => { const out = []; for (let i = 0; i < P.length; i++) { const [x0, y0] = P[i]; out.push([x0, y0]); if (i + 1 < P.length) { const [x1, y1] = P[i + 1], n = Math.min(80, Math.floor(Math.hypot(x1 - x0, y1 - y0) / 3)); for (let k = 1; k < n; k++) out.push([x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n]); } }
    return out.filter(([x, y]) => x >= F.x0 - 2 && x <= F.x0 + F.w + 2 && y >= F.y0 - 2 && y <= F.y0 + F.h + 2); };
  const toPx = (F, pts) => pts.map(([x, y]) => [F.px(x), F.py(y)]).filter(([x, y]) => x >= F.x0 - 2 && x <= F.x0 + F.w + 2 && y >= F.y0 - 2 && y <= F.y0 + F.h + 2);
  const topLabel = (X, g, s, col, t, tOut) => { const e = X.text(g, s, 180, 17, X.fit(s, 340, 21), col, { bold: 1 }); X.in(e, t, { dy: -6 }); if (tOut != null) X.gone(e, tOut, 300); return e; };

  B.graph = (X, d) => { X.vh(284); if (d.zeros) return gZeros(X, d); if (d.end) return gEnd(X, d); if (d.f === "exp" || d.f === "log") return gExpLog(X, d); return gFunc(X, d); };

  function gFunc(X, d) { const fn = FN[d.f]; if (!fn) throw new Error("graph f"); const a = +d.a, h = +d.h || 0, k = +d.k || 0; if (!isFinite(a) || a === 0) throw new Error("graph a");
    const pts = (d.pts || []).map(p => [+p[0], +p[1]]), fin = x => a * fn(x - h) + k, g = X.g(), was = Array.isArray(d.from) ? d.from.map(Number) : null, cl = v => Math.max(-9, Math.min(9, v));
    if (was && (was.length !== 3 || was.some(v => !isFinite(v)) || !was[0])) throw new Error("graph from");
    const KP = [[0, 0], [h, k], ...pts]; if (was) KP.push([was[1], was[2]], [was[1] - 1, was[0] * fn(-1) + was[2]], [was[1] + 1, was[0] * fn(1) + was[2]]); if (!pts.length) [2, 4].forEach(dx => { const y = fin(h + dx); if (isFinite(y)) KP.push([h + dx, cl(y)]); });
    let xmin = Math.floor(Math.min(...KP.map(p => p[0]))) - 1, xmax = Math.ceil(Math.max(...KP.map(p => p[0]))) + 1, ymin = Math.floor(Math.min(...KP.map(p => p[1]))) - 1, ymax = Math.ceil(Math.max(...KP.map(p => p[1]))) + 1;
    const ex = (lo, hi, m) => { const c = (lo + hi) / 2, s = Math.max(hi - lo, m); return [Math.floor(c - s / 2), Math.ceil(c + s / 2)]; };
    [xmin, xmax] = ex(xmin, xmax, 8); [ymin, ymax] = ex(ymin, ymax, 6); xmin = Math.min(xmin, 0); xmax = Math.max(xmax, 0); ymin = Math.min(ymin, 0); ymax = Math.max(ymax, 0);
    const F = frame(X, g, xmin, xmax, ymin, ymax); F.X = X; const solid = C.hot;
    const par_ = lpath(F, fn, xmin - Math.abs(h) - 1, xmax + Math.abs(h) + 1), avoid = dens(F, lpath(F, fin, xmin, xmax).pts.map(p => [F.px(p[0]), F.py(p[1])]));
    if (d.from && !was) dens(F, par_.pts.map(p => [F.px(p[0]), F.py(a === 1 ? p[1] : p[1])])).forEach(q => avoid.push(q));
    if (+d.axis) for (let yy = F.y0; yy <= F.y0 + F.h; yy += 4) avoid.push([F.px(h), yy]);
    for (let xx = F.x0; xx <= F.x0 + F.w; xx += 4) avoid.push([xx, F.py(0)]); for (let yy = F.y0; yy <= F.y0 + F.h; yy += 4) avoid.push([F.px(0), yy]);
    let t = 500;
    if (was) { // one move, from the curve of the step before (dashed) to the new one
      const [a0, h0, k0] = was, old = x => a0 * fn(x - h0) + k0, isPar = a0 === 1 && !h0 && !k0, od = lpath(F, old, xmin - 1, xmax + 1);
      dens(F, od.pts.map(p => [F.px(p[0]), F.py(p[1])])).forEach(q => avoid.push(q));
      const ghost = X.add(F.og, "path", { d: od.d }, strokeCss(C.mute, 3, "stroke-dasharray:8 7")); X.in(ghost, t, { d: 500 });
      const r = Math.abs(h) + Math.abs(h0) + 1, base = lpath(F, fn, xmin - r, xmax + r), gT = X.g(F.og), cur = X.add(gT, "path", { d: base.d }, strokeCss(solid, 4.5, "vector-effect:non-scaling-stroke;transform-origin:0 0;transform-box:view-box"));
      const tr = (hh, kk) => `translate(${hh * F.ux}px,${-kk * F.uy}px)`; cur.style.transform = `scale(1,${a})`; gT.style.transform = tr(h, k);
      X.A(cur, [{ opacity: 0 }, { opacity: 1 }], t, 500); t += 1300; topLabel(X, g, isPar ? "start with the parent" : "start with the last graph", C.mute, 400, t - 200);
      const q = a / a0, mv = a !== a0 ? (q === -1 ? "flip over the x-axis" : `${q < 0 ? "flip and " : ""}${Math.abs(q) > 1 ? "stretch" : "shrink"} by ${fmtA(q)}`) : h !== h0 ? `${h > h0 ? "right" : "left"} ${fmtA(h - h0)}` : `${k > k0 ? "up" : "down"} ${fmtA(k - k0)}`;
      topLabel(X, g, mv, a !== a0 ? C.hot : h !== h0 ? C.root : C.pow, t, t + 2400);
      // a and k change together, so a stretch multiplies every height, the way the algebra does
      if (a !== a0) X.A(cur, [{ transform: `scale(1,${a0})` }, { transform: `scale(1,${a})` }], t + 300, 1400);
      if (h !== h0 || k !== k0) X.A(gT, [{ transform: tr(h0, k0) }, { transform: tr(h, k) }], t + 300, 1400); t += 2000;
    } else if (d.from) {
      const parent = X.add(F.og, "path", { d: par_.d }, strokeCss(C.mute, 3, "stroke-dasharray:8 7")); X.in(parent, t, { d: 500 });
      const gH = X.g(F.og), gK = X.g(gH), cur = X.add(gK, "path", { d: par_.d }, strokeCss(solid, 4.5, "vector-effect:non-scaling-stroke;transform-origin:0 0;transform-box:view-box"));
      cur.style.transform = `scale(1,${a})`; X.A(cur, [{ opacity: 0 }, { opacity: 1 }], t, 500); t += 1300;
      const first = topLabel(X, g, "start with the parent", C.mute, 400, t - 200);
      if (a !== 1) { const sq = Math.abs(a) === 1 ? "flip over the x-axis" : `${a < 0 ? "flip and " : ""}${Math.abs(a) > 1 ? "stretch" : "shrink"} by ${fmtA(a)}`; topLabel(X, g, sq, C.hot, t, t + 1900);
        X.A(cur, [{ transform: "scale(1,1)" }, { transform: `scale(1,${a})` }], t + 300, 1300); t += 2000; }
      if (h) { const s = `${h > 0 ? "right" : "left"} ${fmtA(h)}`; topLabel(X, g, s, C.root, t, t + 1700); X.A(gH, [{ transform: "translate(0px,0px)" }, { transform: `translate(${h * F.ux}px,0px)` }], t + 300, 1100); gH.style.transform = `translate(${h * F.ux}px,0px)`; t += 1800; }
      if (k) { const s = `${k > 0 ? "up" : "down"} ${fmtA(k)}`; topLabel(X, g, s, C.pow, t, t + 1700); X.A(gK, [{ transform: "translate(0px,0px)" }, { transform: `translate(0px,${-k * F.uy}px)` }], t + 300, 1100); gK.style.transform = `translate(0px,${-k * F.uy}px)`; t += 1800; }
    } else { const cur = X.add(F.og, "path", { d: lpath(F, fin, xmin - 1, xmax + 1).d }, strokeCss(solid, 4.5)); if (X.calm) { X.A(cur, [{ opacity: 0 }, { opacity: 1 }], 0, 200); t = 250; } else { X.draw(cur, t, 1400); t += 1500; } }
    const legend = [], place = placer(F, avoid), dots = pts.map(p => [F.px(p[0]), F.py(p[1])]).concat([[F.px(h), F.py(k)]]);
    if (+d.axis) { const ax = X.add(F.fg, "line", { x1: F.px(h), y1: F.y0, x2: F.px(h), y2: F.y0 + F.h }, `stroke:${C.pow};stroke-width:3;stroke-dasharray:9 6`); X.in(ax, t, { d: 500 });
      const s = `x = ${mi(h)}`, pl = place(F.px(h), F.y0 + 14, s, 18, { skipAxis: 1 }); if (pl.ok) { const lb = X.text(F.fg, s, pl.x, pl.y, 18, C.pow, { bold: 1 }); X.in(lb, t + 300); } else legend.push(["axis " + s, C.pow]); t += 900; }
    pts.forEach((p, i) => { const dot = X.add(F.fg, "circle", { cx: F.px(p[0]), cy: F.py(p[1]), r: 6.5 }, `fill:${C.good};stroke:${C.bg};stroke-width:2`); X.pop(dot, t, {});
      const s = `(${mi(p[0])}, ${mi(p[1])})`, pl = place(F.px(p[0]), F.py(p[1]), s, 18, { dots }); if (pl.ok) { const lb = X.text(F.fg, s, pl.x, pl.y, 18, C.ink, { bold: 1 }); X.in(lb, t + 250); } else legend.push([s, C.ink]); t += 650; });
    if (legend.length) { const wsum = legend.reduce((a, [s]) => a + X.wid(s, 18) + 12.6, 0), nr = Math.max(1, Math.ceil(wsum / 344)); if (nr > 1) F.xnums.forEach(e => e.remove()); const lg = X.seq(g, legend.map(([s, c]) => ({ s, c, bold: 1 })), 180, 266 - (nr - 1) * 25, 18, 344, 0.7); lg.els.forEach(e => X.in(e, t, { dy: 6 })); } }

  function gZeros(X, d) { const Z = d.zeros.map(z => [+z[0], +z[1]]); if (!Z.length || Z.some(z => !isFinite(z[0]) || !(z[1] >= 1))) throw new Error("zeros"); const lead = (+d.lead || 1) < 0 ? -1 : 1, g = X.g();
    const zs = Z.map(z => z[0]), zmin = Math.min(...zs), zmax = Math.max(...zs), span = Math.max(zmax - zmin, 2), pad = .12 * span + .55, xmin = zmin - pad, xmax = zmax + pad;
    const p = x => lead * Z.reduce((a, [z, m]) => a * Math.pow(x - z, m), 1); let mx = 0; for (let i = 0; i <= 300; i++) mx = Math.max(mx, Math.abs(p(xmin + (xmax - xmin) * i / 300))); const c = .88 / (mx || 1), y = x => c * p(x);
    const F = frame(X, g, xmin, xmax, -1, 1, { eq: false, noXNums: true, noYNums: true, gridY: false }); F.X = X;
    // grid labels: only the zeros are numbered, under the frame
    Z.forEach(([z]) => X.text(F.fg, mi(z), F.px(z), F.y0 + F.h + 14, 18, C.ink, { bold: 1 }));
    const cur = X.add(F.og, "path", { d: lpath(F, y, xmin, xmax).d }, strokeCss(C.hot, 4.5)); if (X.calm) X.A(cur, [{ opacity: 0 }, { opacity: 1 }], 0, 200); else X.draw(cur, 500, 2000);
    const samples = dens(F, lpath(F, y, xmin, xmax).pts.map(q => [F.px(q[0]), F.py(q[1])])), place = placer(F, samples), dots = Z.map(([z]) => [F.px(z), F.py(0)]);
    let t = X.calm ? 300 : 1500; const sorted = Z.slice().sort((a, b) => a[0] - b[0]);
    sorted.forEach(([z, m]) => { const bounce = m % 2 === 0, col = bounce ? C.hot : C.root, dot = X.add(F.fg, "circle", { cx: F.px(z), cy: F.py(0), r: 7.5 }, bounce ? `fill:${C.card};stroke:${col};stroke-width:4` : `fill:${col};stroke:${C.bg};stroke-width:2`); X.pop(dot, t, {});
      const s = bounce ? "bounce" : "cross", pl = place(F.px(z), F.py(0), s, 18, { dots }); if (pl.ok) { const lb = X.text(F.fg, s, pl.x, pl.y, 18, col, { bold: 1 }); X.in(lb, t + 250); } t += 700; });
    const note = X.text(g, "crosses at odd, bounces at even", 180, 268, 18, C.mute); X.in(note, t, { dy: 6 });
    topLabel(X, g, "where it touches the x-axis", C.mute, 300); }

  function gEnd(X, d) { const deg = Math.max(1, Math.round(+d.end[0])), s = (+d.end[1]) < 0 ? -1 : 1, g = X.g(), xr = 1.5;
    const raw = x => s * (Math.pow(x, deg) - (deg >= 3 ? 1.3 * Math.pow(x, deg - 2) : 0)); let mx = 0; for (let i = 0; i <= 200; i++) mx = Math.max(mx, Math.abs(raw(-xr + 2 * xr * i / 200))); const y = x => .8 * raw(x) / mx;
    const F = frame(X, g, -xr, xr, -1, 1, { eq: false, noXNums: true, noYNums: true, gridY: false }); F.X = X;
    const lp = lpath(F, y, -xr, xr), cur = X.add(F.og, "path", { d: lp.d }, strokeCss(C.hot, 4.5)); if (X.calm) X.A(cur, [{ opacity: 0 }, { opacity: 1 }], 0, 200); else X.draw(cur, 700, 2000);
    const P = lp.pts, ends = [[P[0], P[1]], [P[P.length - 1], P[P.length - 2]]], dirs = [];
    ends.forEach(([a, b], i) => { const ax = F.px(a[0]), ay = F.py(a[1]), bx = F.px(b[0]), by = F.py(b[1]), ang = Math.atan2(ay - by, ax - bx) * 180 / Math.PI; const hd = X.arrowHead(F.fg, ax, ay, ang, C.hot, 14); X.in(hd, X.calm ? 250 : 2500, { d: 300 }); dirs.push(ay < F.py(0) ? "up" : "down"); });
    const avoid = dens(F, P.map(q => [F.px(q[0]), F.py(q[1])])), place = placer(F, avoid);
    ends.forEach(([a], i) => { const col = dirs[i] === "up" ? C.good : C.bad, pl = place(F.px(a[0]), F.py(a[1]), dirs[i], 18); const e = X.text(F.fg, dirs[i], pl.x, pl.y, 18, col, { bold: 1 }); X.in(e, X.calm ? 400 : 2700); });
    topLabel(X, g, `degree ${deg}, lead ${s > 0 ? "+" : "−"}`, C.mute, 300);
    const word = deg % 2 === 0 ? (s > 0 ? "both ends go up" : "both ends go down") : (s > 0 ? "left down, right up" : "left up, right down"); const bt = X.text(g, `${deg % 2 ? "odd" : "even"} degree: ${word}`, 180, 268, X.fit(`${deg % 2 ? "odd" : "even"} degree: ${word}`, 340, 19), C.ink, { bold: 1 }); X.in(bt, X.calm ? 600 : 3000, { dy: 6 }); }

  // ---- disc: how many times the parabola meets the x-axis ----
  B.disc = (X, d) => { const v = num(d.v); if (isNaN(v)) throw new Error("disc"); X.vh(276); const g = X.g(), kind = v > 0 ? 0 : v === 0 ? 1 : 2;
    const hd = X.text(g, `b² − 4ac = ${mi(v)}`, 180, 18, 24, C.ink, { bold: 1 }); X.in(hd, VZ_START_MS, { dy: -8 });
    const ay = 104, yv = [138, 104, 66][kind], k = (34 - yv) / (110 * 110); let dd = ""; for (let x = 70; x <= 290; x += 5) dd += `${x === 70 ? "M" : "L"}${x},${(yv + k * (x - 180) * (x - 180)).toFixed(1)} `;
    const ax = X.line(g, 28, ay, 332, ay, C.ink, 3); X.in(ax, 300, { d: 400 }); const al = X.text(g, "x-axis", 330, ay - 14, 18, C.mute, { anchor: "end" }); X.in(al, 500);
    const cur = X.add(g, "path", { d: dd }, strokeCss(C.hot, 4.5)); X.draw(cur, 800, 1400);
    let t = 2300; const dx = kind === 0 ? Math.sqrt((ay - yv) / k) : 0, hits = kind === 0 ? [180 - dx, 180 + dx] : kind === 1 ? [180] : [];
    hits.forEach(x => { const dot = X.add(g, "circle", { cx: x, cy: ay, r: 8 }, `fill:${C.good};stroke:${C.bg};stroke-width:2.5`); X.pop(dot, t, {}); t += 400; });
    if (!hits.length) { const nt = X.text(g, "never touches the axis", 180, ay + 30, 20, C.mute); X.in(nt, t, { d: 500 }); t += 600; }
    const rows = [["positive", "2 real"], ["zero", "1 real"], ["negative", "2 imaginary"]];
    rows.forEach(([a, b], i) => { const y = 188 + i * 32, on = i === kind, e = X.text(g, `${a}: ${b}`, 180, y, 21, on ? C.good : C.mute, { bold: on });
      if (on) { const bx = X.add(g, "rect", { x: 40, y: y - 15, width: 280, height: 30, rx: 15 }, `fill:${TINT(C.good, 14)};stroke:${C.good};stroke-width:2.5`); g.insertBefore(bx, e); X.in(bx, t + 200, { d: 400 }); X.pop(e, t + 200, {}); } else X.A(e, [{ opacity: 0 }, { opacity: .8 }], VZ_START_MS + 600 + i * 250, 400); }); };

  // ======================================================================== chapter 6 (exponentials and logs), specs in ch6/CONTRACT.md
  const FRAC_MIN_FS = 21;     // a line with a stacked fraction stays at least this big (its digits are drawn a bit smaller)
  const ASYM_GAP = 5;         // the curve never comes closer than this to its dashed line, so it hugs but never touches
  const DIM = .5;             // how faded the line we came from is at the end
  const str = (v, what) => { if (v == null || typeof v === "object" || !String(v).trim() || /^(NaN|undefined|Infinity)$/.test(String(v))) throw new Error(what); return String(v).trim(); };
  const strs = (a, lo, hi, what) => { if (!Array.isArray(a) || a.length < lo || a.length > hi) throw new Error(what); return a.map(v => str(v, what)); };
  const minFs = s => /\//.test(plain(s)) ? FRAC_MIN_FS : VZ_MIN_FS;
  // "1,200", "$45", "1/8", "−3" as a number
  const val = s => { const q = plain(s).replace(/[,$%≈\s]/g, "").replace(/−/g, "-").split("/"); if (q.length > 2 || q.some(v => v === "")) return NaN; return q.length === 2 ? +q[0] / +q[1] : +q[0]; };
  const r3 = n => mi(+(+n).toFixed(3));
  // one line of math made of separate pieces, no gap between them except their own spaces. k: "sup" raised, "sub" lowered
  function run(X, g, parts, cx, cy, fs, maxW) { const frac = q => !q.k && !q.flat && minFs(q.s) > VZ_MIN_FS, size = (q, f) => q.k ? Math.max(VZ_MIN_FS, f * .66) : frac(q) ? Math.max(FRAC_MIN_FS, f * .62) : f, lo = VZ_MIN_FS;
    const M = f => parts.map(q => { const s = String(q.s), c = s.trim(), a = c ? s.match(/^ */)[0].length * .5 * f : s.length * .5 * f, z = c ? s.match(/ *$/)[0].length * .5 * f : 0, w = !c ? 0 : q.k || q.flat ? X.rwid(c, size(q, f)) : X.wid(c, size(q, f)); return { a, z, w, c, t: a + w + z + (q.k ? .06 * f : 0) }; });
    let f = fs, m = M(f); const tot = () => m.reduce((a, b) => a + b.t, 0); while (tot() > maxW && f > lo) { f = Math.max(lo, f - 1); m = M(f); }
    const total = tot(); let x = cx - total / 2; const els = parts.map((q, i) => { const o = m[i], ex = x + o.a + o.w / 2 + (q.k ? .04 * f : 0), ey = cy + (q.k === "sup" ? -.46 * f : q.k === "sub" ? .34 * f : 0); x += o.t; if (!o.c) return null;
      const e = (q.k || q.flat ? X.raw : X.text)(g, o.c, ex, ey, size(q, f), q.c || C.ink, { bold: 1 }); e._w = o.w; return e; });
    return { els, fs: f, total, cx, cy }; }
  // n (drawn at its final place) travels there from where src stands, along a curve; fade: comes into view on the way
  const fly = (X, n, src, t, d, lift, fade) => { const dx = src._cx - n._cx, dy = src._cy - n._cy, s = src._fs / n._fs, K = 10, kf = []; for (let i = 0; i <= K; i++) { const u = i / K, v = 1 - u; kf.push({ offset: u, opacity: fade ? Math.min(1, u / .4) : 1, transform: `translate(${(dx * v).toFixed(2)}px,${(dy * v - 4 * (lift || 0) * u * v).toFixed(2)}px) scale(${(s * v + u).toFixed(3)})` }); }
    if (!fade) kf.splice(1, 0, Object.assign({}, kf[0], { offset: .01 })); kf[0].opacity = 0; return X.A(n, kf, t, d || VZ_MOVE_MS); };
  // a copy of n travels to (x, y) and melts away there
  const melt = (X, g, s, src, x, y, col, t, d, lift, flat) => { const c = (flat ? X.raw : X.text)(g, s, src._cx, src._cy, src._fs, col, { bold: 1 }), K = 10, kf = []; for (let i = 0; i <= K; i++) { const u = i / K; kf.push({ offset: u, opacity: u < .7 ? 1 : (1 - u) / .3, transform: `translate(${((x - src._cx) * u).toFixed(2)}px,${((y - src._cy) * u - 4 * (lift || 0) * u * (1 - u)).toFixed(2)}px)` }); }
    kf.splice(1, 0, Object.assign({}, kf[0], { offset: .01 })); kf[0].opacity = 0; c.style.opacity = 0; X.A(c, kf, t, d || VZ_MOVE_MS); return c; };
  const say = (X, g, s, y, col, t) => { const e = X.text(g, s, 180, y, X.fit(s, 348, 19), col, { bold: col !== C.mute }); X.in(e, t, { dy: 6 }); return e; };
  const fade = (X, e, t) => e && X.A(e, [{ opacity: 1 }, { opacity: DIM }], t, 500, null, "forwards");
  const strike = (X, g, e, t) => { const w = e._w / 2 + 1, h = e._fs * .38, n = X.line(g, e._cx - w, e._cy - h, e._cx + w, e._cy + h, C.bad, 4); X.draw(n, t, 400); return n; };

  // point labels right next to their own dot. They have a solid back, so they may cover an axis or a faded curve, never the curve,
  // the dashed line, another label or another dot
  function nearLabel(F, curve, asym, dots, ghost) { const taken = [], hitP = (P, q, m) => P.reduce((n, [x, y]) => n + (x > q.l - m && x < q.r + m && y > q.t - m && y < q.b + m ? 1 : 0), 0);
    const f = labels => labels.map((s, i) => { const w = F.X.rwid(s, 18), h = 17, [cx, cy] = dots[i]; let best = null;
      for (let gap = 10; gap <= 34; gap += 4) for (let k = 0; k < 24; k++) { const u = k * Math.PI / 12, vx = Math.cos(u), vy = Math.sin(u), x = cx + vx * gap + Math.sign(+vx.toFixed(3)) * w / 2 * Math.min(1, Math.abs(vx) * 1.6), y = cy + vy * gap + Math.sign(+vy.toFixed(3)) * h / 2 * Math.min(1, Math.abs(vy) * 1.6), q = { x, y, l: x - w / 2, r: x + w / 2, t: y - h / 2, b: y + h / 2 };
        if (q.l < F.x0 + 3 || q.r > F.x0 + F.w - 3 || q.t < F.y0 + 3 || q.b > F.y0 + F.h - 3 || hitP(curve, q, 4) || hitP(dots, q, 7)) continue; if (asym[0] != null && asym[0] > q.l - 3 && asym[0] < q.r + 3) continue; if (asym[1] != null && asym[1] > q.t - 3 && asym[1] < q.b + 3) continue;
        if (taken.some(o => !(q.r < o.l - 4 || q.l > o.r + 4 || q.b < o.t - 3 || q.t > o.b + 3))) continue;
        const dist = ([dx, dy]) => Math.hypot(Math.max(q.l - dx, 0, dx - q.r), Math.max(q.t - dy, 0, dy - q.b)), own = dist([cx, cy]); if (dots.some((d, j) => j !== i && dist(d) < own + 3)) continue;
        const ax = (v, a, b) => v > a - 2 && v < b + 2 ? 16 : 0, sc = own + ax(F.px(0), q.l, q.r) + ax(F.py(0), q.t, q.b) + Math.min(12, hitP(ghost, q, 2)); if (!best || sc < best.sc) best = Object.assign(q, { sc }); }
      if (best) taken.push(best); return best; }); f.taken = taken; return f; }

  // ---- graph of y = a·b^(x − h) + k or y = a·log_b(x − h) + k ----
  function gExpLog(X, d) { X.boxed = 1; const log = d.f === "log", b = d.b === "e" ? Math.E : val(d.b), a = d.a == null ? 1 : +d.a, h = +(d.h || 0), k = +(d.k || 0), LN = Math.log(b);
    if (!(b > 0) || !isFinite(b) || b === 1 || !isFinite(a) || !a || !isFinite(h) || !isFinite(k)) throw new Error("graph exp");
    const pts = (d.pts || []).map(p => [+p[0], +p[1]]); if (pts.some(p => !isFinite(p[0]) || !isFinite(p[1]))) throw new Error("graph pts");
    const was = Array.isArray(d.from) ? d.from.map(Number) : d.from ? [1, 0, 0] : null; if (was && (was.length !== 3 || was.some(v => !isFinite(v)) || !was[0])) throw new Error("graph from");
    const f = (x, A, H, K) => log ? (x > H ? A * Math.log(x - H) / LN + K : NaN) : A * Math.pow(b, x - H) + K, g = X.g();
    // window: the axes, the dashed line, the marked points, and the y-intercept unless it is far off
    const KP = [[0, 0], ...pts], key = (A, H, K) => { if (log) KP.push([H, K], [H + 1, K], [H + Math.max(b, 1 / b), K + (b > 1 ? A : -A)], [H, K - A * Math.sign(LN) * Math.min(3, Math.log(8) / Math.abs(LN))]); else KP.push([H, K], [H, K + A]); };
    key(a, h, k); if (was) key(...was); const y0 = f(0, a, h, k); if (isFinite(y0) && Math.abs(y0 - k) <= 30) KP.push([0, y0]);
    const xsK = KP.map(p => p[0]), ysK = KP.map(p => p[1]), wide = (lo, hi, m) => { while (hi - lo < m) { hi++; if (hi - lo < m) lo--; } return [lo, hi]; };
    let [xmin, xmax] = wide(Math.floor(Math.min(...xsK)) - (log ? 1 : 2), Math.ceil(Math.max(...xsK)) + (log ? 2 : 1), 8);
    const yr = Math.max(...ysK) - Math.min(...ysK), py = Math.max(1, Math.ceil(yr * .12)); let [ymin, ymax] = wide(Math.floor(Math.min(...ysK)) - py, Math.ceil(Math.max(...ysK)) + py, 7);
    const F = frame(X, g, xmin, xmax, ymin, ymax, { eq: false, thin: true, aw: Math.max(Math.abs(ymin) + (ymin < 0 ? 900 : 0), ymax) >= 1000 ? 300 : 312 }); F.X = X; F.xnums.forEach(e => { if (e._cx + e._w / 2 > 358) e.remove(); });
    // the curve around its own corner point (h, k), in screen units; the distance to the dashed line is never under ASYM_GAP
    const shape = A => { const pad = Math.abs(h) + Math.abs(was ? was[1] : 0) + 1, P = [], hug = v => Math.sqrt(v * v + ASYM_GAP * ASYM_GAP), N = 400, lim = F.h * 8;
      if (log) { const xr = (xmax - xmin + pad) * F.ux, yr = (F.ys + Math.abs(k) + Math.abs(was ? was[2] : 0) + 2) * Math.max(1, 1 / Math.abs(A), was ? 1 / Math.abs(was[0]) : 1), uMax = Math.log(xmax - xmin + pad) / Math.abs(LN); for (let i = 0; i <= N; i++) { const u = -yr + (yr + uMax) * i / N, s = b > 1 ? u : -u, x = hug(Math.pow(b, s) * F.ux); if (x <= xr) P.push([x, -A * s * F.uy]); } }
      else for (let i = 0; i <= N; i++) { const x = xmin - pad + (xmax - xmin + 2 * pad) * i / N, y = hug(Math.abs(A) * Math.pow(b, x) * F.uy); if (y < lim) P.push([x * F.ux, -Math.sign(A) * y]); }
      return P; };
    const dOf = P => P.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "), onScreen = (P, H, K) => dens(F, P.map(p => [F.px(H) + p[0], F.py(K) + p[1]]));
    const P1 = shape(a), avoid = onScreen(P1, h, k), tr = (x, y) => `translate(${(x * F.ux).toFixed(2)}px,${(-y * F.uy).toFixed(2)}px)`;
    for (let xx = F.x0; xx <= F.x0 + F.w; xx += 4) avoid.push([xx, F.py(0)]); for (let yy = F.y0; yy <= F.y0 + F.h; yy += 4) avoid.push([F.px(0), yy]);
    const asymLine = () => log ? X.line(X.g(F.clipG), F.px(h), F.y0, F.px(h), F.y0 + F.h, C.pow, 3, "stroke-dasharray:9 6;stroke-linecap:butt") : X.line(X.g(F.clipG), F.x0, F.py(k), F.x0 + F.w, F.py(k), C.pow, 3, "stroke-dasharray:9 6;stroke-linecap:butt");
    let t = 500; const asym = +d.asym ? asymLine() : null; if (asym) { if (log) for (let yy = F.y0; yy <= F.y0 + F.h; yy += 4) avoid.push([F.px(h), yy]); else for (let xx = F.x0; xx <= F.x0 + F.w; xx += 4) avoid.push([xx, F.py(k)]); X.in(asym.parentNode, X.calm ? 0 : t, { d: 500 }); }
    if (was) { const [a0, h0, k0] = was, P0 = shape(a0); onScreen(P0, h0, k0).forEach(q => avoid.push(q));
      const ghost = X.add(X.g(F.og), "path", { d: dOf(P0) }, strokeCss(C.mute, 3, "stroke-dasharray:8 7")); ghost.setAttribute("transform", `translate(${h0 * F.ux},${-k0 * F.uy})`); X.in(ghost.parentNode, t, { d: 500 });
      const gH = X.g(F.og), gK = X.g(gH), cur = X.add(gK, "path", { d: dOf(P1) }, strokeCss(C.hot, 4.5, "vector-effect:non-scaling-stroke;transform-origin:0 0;transform-box:view-box")); gH.style.transform = tr(h, 0); gK.style.transform = tr(0, k); X.A(cur, [{ opacity: 0 }, { opacity: 1 }], t, 500); t += 1300;
      topLabel(X, g, a0 === 1 && !h0 && !k0 ? "start with the parent" : "start with the last graph", C.mute, 400, t - 200);
      if (a !== a0) { const q = a / a0, s = q === -1 ? (!log && k0 ? "flip over the dashed line" : k0 ? "flip upside down" : "flip over the x-axis") : `${q < 0 ? "flip and " : ""}${Math.abs(q) > 1 ? "stretch" : "shrink"} by ${fmtA(q)}`; topLabel(X, g, s, C.hot, t, t + 1900); X.A(cur, [{ transform: `scale(1,${a0 / a})` }, { transform: "scale(1,1)" }], t + 300, 1300); t += 2000; }
      if (h !== h0) { topLabel(X, g, `${h > h0 ? "right" : "left"} ${fmtA(h - h0)}`, C.root, t, t + 1700); X.A(gH, [{ transform: tr(h0, 0) }, { transform: tr(h, 0) }], t + 300, 1100); if (asym && log) X.A(asym, [{ transform: tr(h0 - h, 0) }, { transform: tr(0, 0) }], t + 300, 1100); t += 1800; }
      if (k !== k0) { topLabel(X, g, `${k > k0 ? "up" : "down"} ${fmtA(k - k0)}`, C.pow, t, t + 1700); X.A(gK, [{ transform: tr(0, k0) }, { transform: tr(0, k) }], t + 300, 1100); if (asym && !log) X.A(asym, [{ transform: tr(0, k0 - k) }, { transform: tr(0, 0) }], t + 300, 1100); t += 1800; }
    } else { const cur = X.add(F.og, "path", { d: dOf(P1), transform: `translate(${h * F.ux},${-k * F.uy})` }, strokeCss(C.hot, 4.5)); if (X.calm) { X.A(cur, [{ opacity: 0 }, { opacity: 1 }], 0, 200); t = 250; } else { X.draw(cur, t + 300, 1400); t += 1800; } }
    const legend = [], place = placer(F, avoid), dots = pts.map(p => [F.px(p[0]), F.py(p[1])]), near = nearLabel(F, onScreen(P1, h, k), asym ? (log ? [F.px(h), null] : [null, F.py(k)]) : [null, null], dots, was ? onScreen(shape(was[0]), was[1], was[2]) : []);
    if (asym) { const s = log ? `x = ${r3(h)}` : `y = ${r3(k)}`; let pl = null; for (const u of [.85, .15, .7, .3, .5]) { pl = log ? place(F.px(h), F.y0 + F.h * u, s, 18, { dots }) : place(F.x0 + F.w * u, F.py(k), s, 18, { dots }); if (pl.ok) break; }
      if (pl.ok) { near.taken.push({ l: pl.l, r: pl.r, t: pl.t, b: pl.b }); X.in(X.text(F.fg, s, pl.x, pl.y, 18, C.pow, { bold: 1 }), t); } else legend.push([s, C.pow]); t += 600; }
    const spots = near(pts.map(p => `(${r3(p[0])}, ${r3(p[1])})`));
    pts.forEach((p, i) => { const dot = X.add(g, "circle", { cx: F.px(p[0]), cy: F.py(p[1]), r: 6.5 }, `fill:${C.good};stroke:${C.bg};stroke-width:2;transform-box:fill-box;transform-origin:center`); X.pop(dot, t, {});
      const s = `(${r3(p[0])}, ${r3(p[1])})`, pl = spots[i]; if (pl) { const q = X.g(g); X.add(q, "rect", { x: pl.l - 2, y: pl.t, width: pl.r - pl.l + 4, height: pl.b - pl.t, rx: 4 }, `fill:${C.card}`); X.raw(q, s, pl.x, pl.y, 18, C.ink, { bold: 1 }); X.in(q, t + 250); } else legend.push([s, C.ink]); t += 650; });
    if (legend.length) { const rows = legend.reduce((a, [s]) => a + X.wid(s, 18) + 12.6, 0) > 344 ? 2 : 1; if (rows > 1) F.xnums.forEach(e => e.remove()); X.seq(g, legend.map(([s, c]) => ({ s, c, bold: 1 })), 180, 268 - (rows - 1) * 24, 18, 344, .7).els.forEach(e => X.in(e, t, { dy: 6 })); } }

  // ---- loop: power form and log form, the base stays, the other two trade places ----
  B.loop = (X, d) => { X.boxed = 1; const b = str(d.b, "loop b"), p = str(d.p, "loop p"), v = str(d.v, "loop v"); if (d.to !== "log" && d.to !== "exp") throw new Error("loop to"); X.vh(284);
    const g = X.g(), hid = b === "10" || b === "e", vl = /^[\d.,\/]+$|^[a-z](<sup>.*<\/sup>|[²³])?$|^\(.*\)$/i.test(v) ? v : `(${v})`, toLog = d.to === "log";
    const pw = (y) => { const r = run(X, g, [{ s: b, c: C.hot }, { s: p, k: "sup", c: C.pow }, { s: " = " }, { s: v, c: C.root }], 180, y, 50, 340); return { b: r.els[0], p: r.els[1], eq: r.els[2], v: r.els[3], all: r.els }; };
    const lg = (y) => { const r = run(X, g, [{ s: b === "e" ? "ln" : "log", c: hid ? C.hot : C.ink }, ...(hid ? [] : [{ s: b, k: "sub", c: C.hot }]), { s: " " + vl, c: C.root }, { s: " = " }, { s: p, c: C.pow }], 180, y, 46, 340), e = r.els, o = hid ? 0 : 1; return { w: e[0], b: hid ? null : e[1], v: e[1 + o], eq: e[2 + o], p: e[3 + o], all: e }; };
    const lab = (s, y, t) => X.in(X.text(g, s, 180, y, 18, C.mute), t, { d: 400 }), A = toLog ? pw(70) : lg(66), Z = toLog ? lg(180) : pw(186);
    lab(toLog ? "power form" : "log form", 14, VZ_START_MS); A.all.forEach(e => e && X.in(e, VZ_START_MS, { dy: -8 }));
    let t = 1200; lab(toLog ? "log form" : "power form", 128, t); X.in(Z.eq, t + 200); if (Z.w) X.in(Z.w, t + 200); t += 700;
    X.pulse(A.b || A.w, t, 500, 1.3); t += 400;
    if (Z.b) fly(X, Z.b, A.b || A.w, t, VZ_MOVE_MS); else { melt(X, g, b, A.b, Z.w._cx, Z.w._cy, C.hot, t, VZ_MOVE_MS); X.pulse(Z.w, t + VZ_MOVE_MS - 200, 500, 1.25); }
    say(X, g, b === "10" ? "log means base 10" : b === "e" ? "ln means base e" : "the base stays the base", 236, C.hot, t); t += VZ_MOVE_MS + VZ_BEAT_MS - 100;
    fly(X, Z.v, A.v, t, VZ_MOVE_MS + 300, -14); fly(X, Z.p, A.p, t, VZ_MOVE_MS + 300, 14); say(X, g, "the other two trade places", 264, C.ink, t); };

  // ---- pct: a 100% bar gains or loses r% and turns into the factor ----
  B.pct = (X, d) => { X.boxed = 1; const r = val(d.r), up = +d.up ? 1 : 0, out = str(d.out, "pct out"), tot = 100 + (up ? r : -r); if (!(r > 0) || !isFinite(r) || tot < 0) throw new Error("pct r"); const ov = val(out); if (isFinite(ov) && Math.abs(ov - tot / 100) > .006) throw new Error("pct out");
    X.vh(276); const g = X.g(), full = 328, u = full / (up ? 100 + r : 100), x0 = 16, w1 = 100 * u, wr = r * u, y = 58, H = 58, col = up ? C.good : C.bad, xr = up ? x0 + w1 : x0 + w1 - wr, wk = up ? w1 : w1 - wr;
    const bar = X.add(g, "rect", { x: x0, y, width: Math.max(1, wk), height: H, rx: Math.min(8, wk / 2) }, `fill:${TINT(C.root, 30)};stroke:${C.root};stroke-width:2.5`); X.in(bar, VZ_START_MS);
    const pc = `${up ? "+" : "−"} ${r3(r)}%`, pw = X.wid(pc, 22), px = Math.max(8 + pw / 2, Math.min(352 - pw / 2, xr + wr / 2)), inX = up ? x0 + w1 / 2 : 180;
    const whole = X.text(g, "100%", inX, y + H / 2, X.fit("100%", Math.max(44, (up ? w1 : full) - 12), 26), C.ink, { bold: 1 }); X.in(whole, VZ_START_MS);
    let t = 1300; const pl = X.text(g, pc, px, 32, 22, col, { bold: 1 }); X.in(pl, t, { dy: -8 });
    const chunk = X.add(g, "rect", { x: xr, y, width: Math.max(2, wr), height: H, rx: Math.min(8, wr / 2) }, `fill:${TINT(col, 45)};stroke:${col};stroke-width:2.5`);
    if (up) { X.A(chunk, [{ opacity: 0, transform: "translate(0px,96px)", offset: 0 }, { opacity: 1, transform: "translate(0px,84px)", offset: .3 }, { opacity: 1, transform: "translate(0px,0px)", offset: 1 }], t + 300, VZ_MOVE_MS); }
    else { const hole = X.add(g, "rect", { x: xr, y, width: Math.max(2, wr), height: H, rx: Math.min(8, wr / 2) }, `fill:none;stroke:${C.mute};stroke-width:2;stroke-dasharray:5 5`); g.insertBefore(hole, chunk); X.in(hole, t, { d: 300 });
      chunk.style.opacity = 0; X.in(chunk, VZ_START_MS); X.A(chunk, [{ opacity: 1, transform: "translate(0px,0px)", offset: 0 }, { opacity: 1, transform: "translate(0px,30px)", offset: .5 }, { opacity: 0, transform: "translate(0px,74px)", offset: 1 }], t + 300, VZ_MOVE_MS + 200, "ease-in", "forwards");
      X.gone(whole, t + 300, 300); const ls = `${r3(tot)}%`; if (wk > X.wid(ls, 22) + 10) X.in(X.text(g, ls, x0 + wk / 2, y + H / 2, 24, C.ink, { bold: 1 }), t + 1100); }
    t += VZ_MOVE_MS + 700; const s = `100% ${up ? "+" : "−"} ${r3(r)}% = ${r3(tot)}%`; X.in(X.text(g, s, 180, 150, X.fit(s, 344, 24), C.ink, { bold: 1 }), t, { dy: -14 }); t += VZ_BEAT_MS + 200;
    const ar = X.line(g, 180, 170, 180, 184, C.hot, 4); X.in(ar, t, { d: 250 }); X.in(X.arrowHead(g, 180, 194, 90, C.hot, 11), t + 150, { d: 150 });
    const os = `× ${out}`, of = X.fit(os, 200, 38), ow = X.wid(os, of) + 44; X.in(X.add(g, "rect", { x: 180 - ow / 2, y: 204, width: ow, height: 58, rx: 16 }, `fill:${TINT(C.good, 14)};stroke:${C.good};stroke-width:3`), t + 250, { dy: -20 }); X.pop(X.text(g, os, 180, 233, minFs(os) > 18 ? Math.max(FRAC_MIN_FS, X.fitH(os, 25, of)) : of, C.good, { bold: 1 }), t + 450, {}); };

  // ---- grow: every bar is the last one times the same number ----
  B.grow = (X, d) => { X.boxed = 1; const m = str(d.m, "grow m"), V = strs(d.vals, 3, 5, "grow vals"), xs = strs(d.xs, V.length, V.length, "grow xs"), nums = V.map(val), n = V.length, unit = d.unit ? String(d.unit) : ""; if (nums.some(v => !(v > 0) || !isFinite(v))) throw new Error("grow vals");
    X.vh(284); const g = X.g(), cw = 348 / n, cx = i => 6 + cw * (i + .5), bw = cw * .6, base = unit ? 226 : 246, top = 122, mx = Math.max(...nums), H = nums.map(v => Math.max(3, (base - top) * v / mx));
    X.in(X.line(g, 6, base, 354, base, C.ink, 2.5), VZ_START_MS); const mf = X.rwid(m, 24) > 200 ? VZ_MIN_FS : 24, mw = X.rwid(m, mf) + 28, chip = X.g(g); const mh = 17; X.add(chip, "rect", { x: 180 - mw / 2, y: 1, width: mw, height: mh * 2, rx: 17 }, `fill:${C.hot}`); X.raw(chip, m, 180, 1 + mh, mf, C.bg, { bold: 1 });
    const xw = Math.max(...xs.map(s => X.wid(s, 18))), skip = xw > cw - 6 ? 2 : 1; xs.forEach((s, i) => { if (i % skip === 0) X.in(X.text(g, s, cx(i), base + 16, 18, C.mute), VZ_START_MS); }); if (unit) say(X, g, unit, 268, C.mute, VZ_START_MS);
    // value labels sit on their bars; one that would hit a neighbor moves up
    const L = []; V.forEach((s, i) => { const f = X.fit(s, cw - 6, 22, minFs(s)), w = X.wid(s, f), hh = minFs(s) > 18 ? 22 : f * .62, x = Math.max(4 + w / 2, Math.min(356 - w / 2, cx(i))), hit = y => { const o = L[i - 1]; if (o && x - w / 2 < o.x + o.w / 2 + 3 && Math.abs(y - o.y) < hh + o.hh) return true; return [i - 1, i + 1].some(j => j >= 0 && j < n && x - w / 2 < cx(j) + bw / 2 && x + w / 2 > cx(j) - bw / 2 && y + hh > base - H[j]); };
      const y0 = base - H[i] - hh - 3; let y = y0; while (hit(y) && y > 84) y -= 4; if (hit(y)) y = y0; L.push({ x, y, w, hh, f }); });
    let t = 700; V.forEach((s, i) => { const col = i ? C.root : C.pow, r = X.add(g, "rect", { x: cx(i) - bw / 2, y: base - H[i], width: bw, height: H[i], rx: Math.min(5, H[i] / 2) }, `fill:${TINT(col, 40)};stroke:${col};stroke-width:2.5;transform-box:fill-box;transform-origin:50% 100%`), lb = X.text(g, s, L[i].x, L[i].y, L[i].f, C.ink, { bold: 1 });
      if (!i) { X.A(r, [{ opacity: 0, transform: "scaleY(0)" }, { opacity: 1, transform: "scaleY(1)" }], t, 600); X.in(lb, t + 400); t += 1200; X.in(chip, t, { dy: -10 }); t += 500; return; }
      const xa = cx(i - 1) + 5, xb = cx(i) - 5, p = X.add(g, "path", { d: `M${xa},66 C${xa},42 ${xb},42 ${xb},58` }, strokeCss(C.hot, 3)); X.draw(p, t, 500); X.in(X.arrowHead(g, xb, 68, 90, C.hot, 10), t + 400, { d: 150 }); X.pulse(chip, t, 500, 1.12);
      const k = H[i - 1] / H[i]; X.A(r, [{ opacity: 0, transform: `translate(${-cw}px,0px) scaleY(${k})`, offset: 0 }, { opacity: 1, transform: `translate(${-cw}px,0px) scaleY(${k})`, offset: .03 }, { opacity: 1, transform: `translate(0px,0px) scaleY(${k})`, offset: .5 }, { opacity: 1, transform: "translate(0px,0px) scaleY(1)", offset: 1 }], t + 300, VZ_MOVE_MS + 300); X.pop(lb, t + VZ_MOVE_MS + 500, {}); t += VZ_MOVE_MS + 1000; }); };

  // ---- table: what happens from one y to the next ----
  B.table = (X, d) => { X.boxed = 1; const xs = strs(d.xs, 3, 6, "table xs"), n = xs.length, ys = strs(d.ys, n, n, "table ys"), mk = strs(d.marks, n - 1, n - 1, "table marks"), two = d.kind === "diff2"; if (!["ratio", "diff", "diff2"].includes(d.kind)) throw new Error("table kind"); const m2 = two ? strs(d.marks2, n - 2, n - 2, "table marks2") : null, note = d.say ? String(d.say) : "";
    X.vh(284); const g = X.g(), x0 = 32, cw = (354 - x0) / n, cx = i => x0 + cw * (i + .5), same = a => a.every(s => plain(s) === plain(a[0])), last = m2 || mk, lc = same(last) ? C.good : C.hot;
    const box = X.g(g); X.add(box, "rect", { x: 5, y: 4, width: 350, height: 88, rx: 12 }, `fill:${C.card};stroke:${C.line};stroke-width:2.5`); X.line(box, 5, 46, 355, 46, C.line, 2.5); X.line(box, x0, 4, x0, 92, C.line, 2.5); X.text(box, "x", 18, 25, 20, C.mute, { bold: 1 }); X.text(box, "y", 18, 69, 20, C.mute, { bold: 1 }); X.in(box, VZ_START_MS);
    const fitAll = (a, w, fs) => Math.min(...a.map(s => Math.min(X.fit(s, w, fs, minFs(s)), Math.max(minFs(s), X.fitH(s, 20, fs))))), xf = fitAll(xs, cw - 6, 24), yf = fitAll(ys, cw - 6, 24);
    const yE = ys.map((s, i) => { X.in(X.text(g, s && xs[i], cx(i), 25, xf, C.ink), 450 + i * 150, { dy: -6 }); const e = X.text(g, s, cx(i), 69, yf, C.ink, { bold: 1 }); X.in(e, 550 + i * 150, { dy: -6 }); return e; });
    let t = 1000 + n * 150;
    const level = (marks, at, y, col) => { const f = fitAll(marks, cw - 8, 24), hh = Math.max(...marks.map(s => minFs(s) > 18 ? 22 : 12)), stag = marks.some(s => X.wid(s, f) > cw - 5), my = i => y + 24 + hh + (stag && i % 2 ? hh * 2 : 0);
      const els = marks.map((s, i) => { const xa = at(i) + 5, xb = at(i + 1) - 5, p = X.add(g, "path", { d: `M${xa},${y + 2} C${xa},${y + 25} ${xb},${y + 25} ${xb},${y + 10}` }, strokeCss(col, 3)); X.draw(p, t, 500); X.in(X.arrowHead(g, xb, y + 1, -90, col, 9), t + 400, { d: 150 });
        const e = X.text(g, s, (at(i) + at(i + 1)) / 2, my(i), f, col, { bold: 1 }); X.in(e, t + 350, { dx: -(at(i + 1) - at(i)) * .6, d: 600 }); t += 900; return e; }); return { els, bot: y + 24 + hh * (stag ? 4 : 2) }; };
    const l1 = level(mk, cx, 96, m2 ? C.root : lc), l2 = m2 ? level(m2, i => (cx(i) + cx(i + 1)) / 2, l1.bot + 2, lc) : null;
    if (note) { t += 200; const f = X.fit(note, 316, 22, minFs(note)), w = Math.min(352, X.wid(note, f) + 28), ny = Math.max(l2 ? 262 : 226, (l2 || l1).bot + 24), nx = X.g(g); if (ny > 264) X.vh(ny + 20); (l2 || l1).els.forEach((e, i) => melt(X, g, last[i], e, 180, ny, lc, t, VZ_MOVE_MS - 100));
      X.add(nx, "rect", { x: 180 - w / 2, y: ny - 18, width: w, height: 36, rx: 18 }, `fill:${TINT(lc, 14)};stroke:${lc};stroke-width:3`); X.text(nx, note, 180, ny, f, lc, { bold: 1 }); X.pop(nx, t + VZ_MOVE_MS - 400, {}); nx.style.transformBox = "fill-box"; nx.style.transformOrigin = "center"; } };

  // a finished equation "3x = 6" at the bottom, its two sides coming from the pieces above
  function landEq(X, g, out, src, y, t) { const q = out.split(/\s=\s/); if (q.length !== 2 || !src[1]) { const f = X.fit(out, 340, 40, minFs(out)), e = X.text(g, out, 180, y, f, C.good, { bold: 1 }); fly(X, e, src[0], t, VZ_MOVE_MS + 100, 0, plain(out) !== src[0].textContent); return; }
    const r = run(X, g, [{ s: q[0], c: C.good }, { s: " = " }, { s: q[1], c: C.good }], 180, y, 44, 340); fly(X, r.els[0], src[0], t, VZ_MOVE_MS + 100); fly(X, r.els[2], src[1], t, VZ_MOVE_MS + 100); X.in(r.els[1], t + 500); }

  // ---- bases: same base on both sides, so only the exponents are left ----
  B.bases = (X, d) => { X.boxed = 1; const b = str(d.b, "bases b"), l = str(d.l, "bases l"), r = str(d.r, "bases r"), out = str(d.out, "bases out"); X.vh(276); const g = X.g(), bb = /[\/−-]/.test(b) ? `(${b})` : b;
    const R = run(X, g, [{ s: bb, flat: 1, c: C.hot }, { s: l, k: "sup", c: C.pow }, { s: " = " }, { s: bb, flat: 1, c: C.hot }, { s: r, k: "sup", c: C.pow }], 180, 80, 62, 344), [b1, e1, eq, b2, e2] = R.els; R.els.forEach(e => X.in(e, VZ_START_MS, { dy: -8 }));
    let t = 1200; [b1, b2].forEach(e => { const w = e._w / 2 + 6, h = R.fs * .46; const q = X.add(g, "rect", { x: e._cx - w, y: 80 - h, width: w * 2, height: h * 2, rx: 10 }, `fill:${TINT(C.hot, 14)};stroke:${C.hot};stroke-width:3`); g.insertBefore(q, b1); q.style.opacity = 0; X.A(q, [{ opacity: 0, offset: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .8 }, { opacity: 0, offset: 1 }], t, 1500); });
    say(X, g, "same base, so drop the bases", 250, C.hot, t + 200); t += 1500;
    [b1, b2].forEach(e => { strike(X, g, e, t); const c = X.raw(g, bb, e._cx, e._cy, e._fs, C.hot, { bold: 1, css: "opacity:0;" }); X.A(c, [{ opacity: 0, transform: "translate(0px,0px) rotate(0deg)", offset: 0 }, { opacity: 1, transform: "translate(0px,0px) rotate(0deg)", offset: .02 }, { opacity: 0, transform: "translate(0px,90px) rotate(20deg)", offset: 1 }], t + 400, 900, "ease-in"); fade(X, e, t + 400); }); fade(X, eq, t + 400); t += 1000;
    landEq(X, g, out, [e1, e2], 190, t); };

  // ---- undo: a log and its own base cancel ----
  const SUB = "₀₁₂₃₄₅₆₇₈₉", baseOf = f => { const s = plain(f).trim(); if (s === "ln") return "e"; if (s === "log") return "10"; const m = /^log([₀-₉]+)$/.exec(s); return m ? [...m[1]].map(c => SUB.indexOf(c)).join("") : null; };
  B.undo = (X, d) => { X.boxed = 1; const f = str(d.f, "undo f"), gg = str(d.g, "undo g"), x = str(d.x, "undo x"), out = str(d.out, "undo out"), rev = /^(log|ln)/.test(gg), lg = rev ? gg : f, base = (rev ? f : gg).replace(/\^$/, "").trim(); if (baseOf(lg) !== base) throw new Error("undo base"); X.vh(276); const g = X.g();
    // rev: the base is outside and the log sits in its exponent
    const R = run(X, g, rev ? [{ s: base, c: C.hot }, { s: lg, k: "sup", c: C.root }, { s: " " }, { s: x, k: "sup", c: C.pow }] : [{ s: lg, c: C.root }, { s: " " }, { s: base, c: C.hot }, { s: x, k: "sup", c: C.pow }], 180, 78, 58, 340), A = R.els[0], Bq = R.els[rev ? 1 : 2], xe = R.els[3]; R.els.forEach(e => e && X.in(e, VZ_START_MS, { dy: -8 }));
    let t = 1200; const push = (e, dx) => X.A(e, [{ transform: "translate(0px,0px)", offset: 0 }, { transform: `translate(${-dx * 1.4}px,0px)`, offset: .3 }, { transform: `translate(${dx}px,0px)`, offset: .6 }, { transform: "translate(0px,0px)", offset: 1 }], t, 1000, null, "forwards"); const gapM = Math.max(3, (Bq._cx - A._cx - (A._w + Bq._w) / 2) / 2); push(A, gapM); push(Bq, -gapM);
    say(X, g, `${lg} and ${base} cancel`, 250, C.hot, t + 300); t += 650; const bx = (A._cx + A._w / 2 + Bq._cx - Bq._w / 2) / 2; const spark = X.add(g, "circle", { cx: bx, cy: (A._cy + Bq._cy) / 2, r: 26 }, `fill:none;stroke:${C.hot};stroke-width:4;transform-box:fill-box;transform-origin:center;opacity:0`); X.A(spark, [{ opacity: 0, transform: "scale(.2)", offset: 0 }, { opacity: 1, transform: "scale(.6)", offset: .3 }, { opacity: 0, transform: "scale(1.5)", offset: 1 }], t, 600);
    t += 500; [A, Bq].forEach(e => { strike(X, g, e, t); fade(X, e, t + 200); }); t += 900; landEq(X, g, out, [xe], 188, t); };

  // ---- logs: one log splits in two, or two become one ----
  B.logs = (X, d) => { X.boxed = 1; const one = str(d.one, "logs one"), P = strs(d.parts, 2, 3, "logs parts"), op = String(d.op).replace("-", "−"), join = !!+d.join, n = P.length; if (op !== "+" && op !== "−") throw new Error("logs op"); X.vh(284); const g = X.g(), OPW = 36, PAD = 20;
    const lo = Math.max(...P.map(minFs)); let f = 32; const W = () => P.reduce((a, s) => a + X.wid(s, f) + PAD, 0) + OPW * (n - 1); while (W() > 350 && f > lo) f = Math.max(lo, f - 1); const stack = W() > 350; if (stack) { f = 28; while (Math.max(...P.map(s => X.wid(s, f))) > 270 && f > lo) f--; }
    const hh = stack ? 23 : 28, pit = 54, of = X.fit(one, 324, stack ? 30 : 36, minFs(one)), oy = join ? (stack ? 34 + pit * (n - 1) + 88 : 176) : 34, py = i => stack ? (join ? 28 : 120 - (n - 2) * 14) + i * pit : join ? 40 : 172;
    const tile = (s, x, y, h, fs, col) => { const w = X.wid(s, fs) + PAD, q = X.g(g), r = X.add(q, "rect", { x: x - w / 2, y: y - h, width: w, height: h * 2, rx: 13 }, `fill:${TINT(col, 12)};stroke:${col};stroke-width:3`), e = X.text(g, s, x, y, minFs(s) > 18 ? Math.max(FRAC_MIN_FS, X.fitH(s, h - 3, fs)) : fs, col === C.good ? C.good : C.ink, { bold: 1 }); return { box: q, e, x, y, h, w }; };
    let x = 180 - W() / 2; const parts = P.map((s, i) => { const w = X.wid(s, f) + PAD, cx = stack ? 192 : x + w / 2, r = tile(s, cx, py(i), hh, f, PAL[i]); x += w; if (i) { r.op = X.text(g, op, stack ? 24 : x - w - OPW / 2, py(i), 30, C.hot, { bold: 1 }); } x += OPW; return r; }), O = tile(one, 180, oy, 28, of, join ? C.good : C.ink);
    const links = stack ? [] : parts.map((p, i) => { const s = Math.sign(p.y - oy), a = [180 + (p.x - 180) * .25, oy + s * 32], b = [p.x, p.y - s * 32], q = X.add(g, "path", { d: join ? `M${b[0]},${b[1]} C${b[0]},${(a[1] + b[1]) / 2} ${a[0]},${(a[1] + b[1]) / 2} ${a[0]},${a[1]}` : `M${a[0]},${a[1]} C${a[0]},${(a[1] + b[1]) / 2} ${b[0]},${(a[1] + b[1]) / 2} ${b[0]},${b[1]}` }, strokeCss(PAL[i], 3)); return q; });
    const rule = op === "+" ? (join ? "plus outside → times inside" : "times inside → plus outside") : (join ? "minus outside → divide inside" : "divide inside → minus outside"), ry = stack ? 268 : 246; let t = VZ_START_MS;
    if (join) { parts.forEach((p, i) => { X.in(p.box, t + i * 350, { dy: -8 }); X.in(p.e, t + i * 350, { dy: -8 }); if (p.op) X.in(p.op, t + i * 350); }); t += 1300; X.pulse(parts[1].op, t, 600, 1.4); say(X, g, rule, ry, C.hot, t); t += 700; links.forEach(q => X.draw(q, t, 600)); t += 300; parts.forEach((p, i) => melt(X, g, P[i], p.e, 180 + (p.x - 180) * .2, oy, PAL[i], t, VZ_MOVE_MS)); X.in(O.box, t + 500); X.pop(O.e, t + VZ_MOVE_MS - 250, {}); }
    else { X.in(O.box, t, { dy: -8 }); X.in(O.e, t, { dy: -8 }); t += 1100; say(X, g, rule, ry, C.hot, t); X.pulse(O.e, t, 500, 1.08); t += 700; links.forEach(q => X.draw(q, t, 600)); t += 250; parts.forEach((p, i) => { fly(X, p.e, O.e, t, VZ_MOVE_MS + 100, 0, true); X.in(p.box, t + 600); }); t += VZ_MOVE_MS + 200; parts.forEach(p => { if (p.op) X.pop(p.op, t, {}); }); } };

  // ---- drop: the exponent of a log slides to the front (or climbs back up) ----
  const SUPD = "⁰¹²³⁴⁵⁶⁷⁸⁹", supPlain = s => [...s].map(c => c === "⁻" ? "−" : c === "ⁿ" ? "n" : c === "ˣ" ? "x" : SUPD.indexOf(c)).join("");
  // "log₂ x³" with p 3 → before, exponent, after; "3 log₂ x" → before, front number, after
  const cutPow = (s, p) => { const re = /<sup>(.*?)<\/sup>|([⁰¹²³⁴⁵⁶⁷⁸⁹⁻ⁿˣ]+)/g; let m; while ((m = re.exec(s))) if (plain(m[1] != null ? m[1] : supPlain(m[2])).replace(/-/g, "−") === p) return [s.slice(0, m.index), s.slice(re.lastIndex)]; return null; };
  const cutCoef = (s, p) => { for (const q of [`(${p})`, p]) { let i = -1; while ((i = s.indexOf(q, i + 1)) >= 0) if (/^\s*[·*]?\s*(log|ln)/.test(s.slice(i + q.length)) && !/[\d.\/]$/.test(s.slice(0, i))) return [s.slice(0, i), s.slice(i + q.length), q]; } return null; };
  B.drop = (X, d) => { X.boxed = 1; const up = !!+d.up, p = plain(str(d.p, "drop p")).replace(/-/g, "−"); let from = str(d.from, "drop from"), out = str(d.out, "drop out"); const ok = (a, b) => cutPow(up ? b : a, p) && cutCoef(up ? a : b, p); if (!ok(from, out)) throw new Error("drop"); X.vh(276);
    const g = X.g(), w = cutPow(up ? out : from, p), c = cutCoef(up ? from : out, p), rowP = y => { const r = run(X, g, [{ s: w[0] }, { s: p, k: "sup", c: C.hot }, { s: w[1] }], 180, y, 48, 340); return r; }, rowC = y => run(X, g, [{ s: c[0] }, { s: c[2], c: C.hot }, { s: c[1] }], 180, y, 48, 340), a = up ? rowC(72) : rowP(80), z = up ? rowP(186) : rowC(182);
    a.els.forEach(e => e && X.in(e, VZ_START_MS, { dy: -8 })); let t = 1200; const pe = a.els[1], ring = X.add(g, "ellipse", { cx: pe._cx, cy: pe._cy, rx: pe._w / 2 + 9, ry: Math.max(18, pe._fs * .72) }, `fill:${TINT(C.hot, 12)};stroke:${C.hot};stroke-width:3;opacity:0`); g.insertBefore(ring, g.firstChild); X.A(ring, [{ opacity: 0, offset: 0 }, { opacity: 1, offset: .25 }, { opacity: 1, offset: .8 }, { opacity: 0, offset: 1 }], t, 1300); X.pulse(pe, t, 600, 1.3);
    say(X, g, up ? "the front goes back up" : "exponent slides to the front", 250, C.hot, t + 200); t += 1200;
    z.els.forEach((e, i) => { if (e && i !== 1) X.in(e, t, { dy: a.cy - z.cy, d: 800 }); }); a.els.forEach(e => fade(X, e, t + 300)); t += 500; fly(X, z.els[1], pe, t, VZ_MOVE_MS + 400, 34); };

  // ======================================================================== public API
  const reduced = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
  function clear(el) { const r = el && el._rrv; if (r) { r.anims.forEach(a => { try { a.cancel(); } catch (e) {} }); el._rrv = null; } if (el) el.textContent = ""; }
  // a graph of the very same curve as the step before (and not a from:1 build-up) is simply there: no redraw
  const curveKey = v => { if (!v || v.t !== "graph") return null; if (v.zeros) return JSON.stringify(["z", v.zeros, v.lead]); if (v.end) return JSON.stringify(["e", v.end]); return JSON.stringify(["f", v.f, v.a, v.h || 0, v.k || 0].concat(v.b == null ? [] : [v.b])); };
  const sameCurve = (a, b) => { if (!b || b.from) return false; const ka = curveKey(a), kb = curveKey(b); return !!ka && ka === kb; };
  function render(el, viz, opts) { opts = opts || {}; if (!el) return null; clear(el);
    if (!viz || typeof viz !== "object" || !Object.prototype.hasOwnProperty.call(B, viz.t)) return null;
    try { const X = make(el); X.calm = !!(opts.prev && sameCurve(opts.prev, viz)); try { B[viz.t](X, viz); } catch (e) { clear(el); return null; }
      el._rrv = { anims: X.anims, X }; const ms = Math.round(X.end + 200);
      if (opts.still || (opts.respectMotion !== false && reduced())) X.anims.forEach(a => { try { a.finish(); } catch (e) {} });
      return { ms }; } catch (e) { clear(el); return null; } }
  const each = (el, f) => { const r = el && el._rrv; if (r) r.anims.forEach(a => { try { f(a); } catch (e) {} }); };
  // how long a viz plays: built once off screen
  const msCache = new Map();
  function ms(viz) { let key; try { key = JSON.stringify(viz); } catch (e) { return 0; } if (msCache.has(key)) return msCache.get(key);
    const h = document.createElement("div"); h.style.cssText = "position:fixed;left:-9999px;top:0;width:360px;height:300px;visibility:hidden;pointer-events:none"; (document.body || document.documentElement).appendChild(h);
    let r = null; try { r = render(h, viz, { respectMotion: false }); } catch (e) {} clear(h); h.remove(); const v = r ? r.ms : 0; msCache.set(key, v); return v; }
  window.RRViz = { render, ms, clear, types: Object.keys(B),
    pause: el => each(el, a => { if (a.playState === "running") a.pause(); }), play: el => each(el, a => { if (a.playState === "paused") a.play(); }),
    settle: el => each(el, a => a.finish()), VZ_MIN_FS, VW };
})();
