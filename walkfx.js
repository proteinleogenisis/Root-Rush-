// Dec 14 (student: "include that for the answers when I get something wrong ... it covers my whole screen until I'm
// finished watching"): a full-screen animated walkthrough. Each walkthrough line is split into tokens; tokens that
// stay the same slide to their new place, changed ones morph or fade in (new ones arrive in the accent color), graphs
// draw themselves. Your wrong pick shows first in red and is struck out; the step where you slipped pauses longer.
// A side drawer lists the steps as text; tapping one replays that step. Soft sounds follow the app's Sound setting.
// Window.RRWalkFx.play({p, pk, steps, here, sound(), ac(), onDone}).
(function(){
  const WFX_STEP_MS = 3400;        // time per step (move + read)
  const WFX_SLIP_EXTRA_MS = 1400;  // extra pause on the step where you slipped
  const WFX_MOVE_MS = 1000;        // slide / morph time
  const WFX_FONT_MAX = 30, WFX_FONT_MIN = 15;
  const WFX_OUT_FRAC = 0.25;       // a changing piece: old one fades in the first 25% of the move (so it never sits on top of other text)
  const WFX_LEFT_FRAC = 0.3;       // a leftover piece fades over the first 30% while it heads into its target
  const WFX_IN_AT = 0.6;           // new pieces fade in over the last 40%, once they are nearly in place
  const WFX_TRAIL = 3;             // how many past steps the side card lists
  const WFX_SWIPE_PX = 45;        // how far a swipe must go to skip
  const WFX_VOL = 0.06;            // sound loudness (soft)
  const SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻", "−": "⁻", "n": "ⁿ" };
  const OPS = new Set(["+", "−", "-", "=", "×", "·", "÷", "→", "±", "≥", "≤", ">", "<", "or", "and", "≠", "⇒"]);
  let O = null, timers = [], audio = null;

  const css = `#wfx{position:fixed;inset:0;z-index:9000;background:var(--bg);color:var(--ink);display:flex;flex-direction:column;
    padding:calc(env(safe-area-inset-top) + 14px) 18px calc(env(safe-area-inset-bottom) + 84px);opacity:0;transition:opacity .35s;overflow:hidden}
  #wfx.on{opacity:1}
  #wfx .top{display:flex;align-items:center;justify-content:space-between;gap:10px}
  #wfx .lbl{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:var(--hot)}
  #wfx .txtb{font:inherit;font-size:14px;padding:6px 14px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--ink)}
  #wfx .mis{margin-top:10px;min-height:0;text-align:center;font-size:15px;color:var(--mute);transition:opacity .4s,transform .6s}
  #wfx .mis{font-size:15px}
  #wfx .mis b.pk{display:inline-block;font-family:ui-monospace,Menlo,monospace;font-size:20px;color:var(--bad);position:relative;padding:0 4px}
  #wfx .mis b.pk:after{content:"";position:absolute;left:0;right:0;top:52%;height:2px;background:var(--bad);transform:scaleX(0);transform-origin:left;transition:transform .5s}
  #wfx .mis.x b.pk:after{transform:scaleX(1)}
  #wfx .mis .tr{display:block;font-size:14px;margin-top:4px}
  #wfx .mis .tr b{font-family:ui-monospace,Menlo,monospace;font-weight:500;color:var(--ink)}
  #wfx .stg{position:relative;flex:0 0 auto;margin-top:18px;transition:height .5s}
  #wfx .wtk{position:absolute;left:0;top:0;white-space:pre;font-family:ui-monospace,Menlo,monospace;line-height:1.2;
    font-size:${WFX_FONT_MAX}px;transform-origin:0 0;transition:transform ${WFX_MOVE_MS}ms cubic-bezier(.4,0,.2,1),opacity ${Math.round(WFX_MOVE_MS*.7)}ms ease,color 1.2s ease;will-change:transform,opacity}
  #wfx .wtk .win{display:inline-block}
  #wfx .wtk.nw{color:var(--hot)}#wfx .wtk.ans{color:var(--good)}
  @media (prefers-reduced-motion:no-preference){#wfx .wtk.wpop .win{animation:wfxpop .7s ease}
    @keyframes wfxpop{0%{transform:scale(1)}45%{transform:scale(1.3)}100%{transform:scale(1)}}}
  #wfx .cap{margin-top:14px;text-align:center;font-size:17px;min-height:26px;transition:opacity .35s}
  #wfx .cap .slip{display:block;color:var(--hot);font-size:14px;margin-top:4px}
  #wfx .gr{margin:14px auto 0;width:100%;max-width:420px;flex:1 1 0;min-height:140px;overflow:hidden;display:flex;align-items:flex-start;justify-content:center;transition:opacity .5s}
  #wfx .gr svg{width:auto;height:calc(100% - 10px);max-width:100%;max-height:calc(100% - 10px)}
  #wfx .gr table{max-height:100%}
  #wfx .dots{display:flex;gap:6px;justify-content:center;margin:10px 0}
  #wfx .dots i{width:8px;height:8px;border-radius:50%;background:var(--line);transition:background .4s}
  #wfx .dots i.on{background:var(--hot)}
  #wfx .og{margin-top:10px;border:1px solid var(--line);border-radius:12px;padding:8px 12px;background:var(--card)}
  #wfx .og .h{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--mute)}
  #wfx .og .qq{font-size:16px;line-height:1.35;margin-top:2px}
  #wfx .og .q{font-family:ui-monospace,Menlo,monospace;font-size:20px;overflow-wrap:anywhere;margin-top:2px}
  #wfx .og .q:empty{display:none}
  #wfx .og .tr2{display:flex;flex-direction:column;gap:2px;margin-top:4px}
  #wfx .og .ogr{font-size:12.5px;color:var(--mute);display:flex;gap:6px;align-items:baseline;opacity:0;transform:translateY(-4px);transition:opacity .5s,transform .5s}
  #wfx .og .ogr.on{opacity:1;transform:none}
  #wfx .og .ogr .m{font-family:ui-monospace,Menlo,monospace;color:var(--ink);overflow-wrap:anywhere}
  #wfx .og .ogr.now .a{color:var(--hot)}
  #wfx .pz{position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;align-items:center;gap:8px;
    padding:11px 22px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-size:16px;z-index:3}
  #wfx .pz svg{width:16px;height:16px;fill:currentColor}
  #wfx .pz.hide{display:none}
  #wfx.paused .stg,#wfx.paused .cap{opacity:.75}
  #wfx .bef{margin-top:14px;text-align:center;opacity:0;transition:opacity .4s;min-height:22px}
  #wfx .bef.on{opacity:1}
  #wfx .bl{display:block;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--mute);margin-bottom:2px}
  #wfx .bm{font-family:ui-monospace,Menlo,monospace;font-size:18px;color:var(--mute);overflow-wrap:anywhere}
  #wfx .bm .chg{color:var(--hot);background:color-mix(in srgb,var(--hot) 16%,transparent);border-radius:4px;padding:0 1px}
  #wfx .aft{text-align:center;margin-top:8px;opacity:0;transition:opacity .4s}
  #wfx .aft.on{opacity:1}
  #wfx .aft .bl{margin:0}
  #wfx .hint{text-align:center;font-size:12px;color:var(--mute);margin:-4px 0 10px}
  #wfx{touch-action:pan-y}
  #wfx .end{position:absolute;left:18px;right:18px;bottom:calc(env(safe-area-inset-bottom) + 16px);background:var(--bg);padding-top:10px;display:flex;flex-direction:column;gap:10px;opacity:0;transform:translateY(12px);transition:opacity .5s,transform .5s;pointer-events:none}
  #wfx .end.on{opacity:1;transform:none;pointer-events:auto}
  #wfx .rem{font-size:14px;color:var(--mute);text-align:center}
  #wfx .go{font:inherit;font-size:17px;padding:14px;border-radius:14px;border:0;background:var(--ink);color:var(--bg)}
  #wfx .rp{font:inherit;font-size:14px;padding:8px;border-radius:10px;border:1px solid var(--line);background:transparent;color:var(--ink)}
  #wfx .side{position:absolute;top:0;right:0;bottom:0;width:min(86%,360px);background:var(--card);border-left:1px solid var(--line);
    transform:translateX(102%);transition:transform .4s cubic-bezier(.65,0,.35,1);padding:calc(env(safe-area-inset-top) + 16px) 16px 16px;overflow:auto;z-index:2}
  #wfx .side.on{transform:none}
  #wfx .side h3{margin:0 0 10px;font-size:16px;font-weight:500;display:flex;justify-content:space-between;align-items:center}
  #wfx .side .st{display:block;width:100%;text-align:left;font:inherit;background:transparent;border:1px solid var(--line);border-radius:10px;padding:10px;margin-bottom:8px;color:var(--ink)}
  #wfx .side .st small{display:block;color:var(--mute);margin-top:4px}
  #wfx .side .st.here{border-color:var(--hot)}
  #wfx .side .st .m{font-family:ui-monospace,Menlo,monospace;font-size:14px;overflow-wrap:anywhere}
  #wfx .side .st svg{max-width:100%;height:auto}
  #wfx .ms{position:absolute;visibility:hidden;white-space:pre;font-family:ui-monospace,Menlo,monospace}`;

  function el(tag, cls, html){ const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  // HTML math → plain text (sup digits become superscript characters) + the first picture block (svg/table), if any.
  function parse(html){ const d = el("div", null, String(html == null ? "" : html)); let block = null;
    d.querySelectorAll("svg,table").forEach(b => { if (!block) block = b.outerHTML; b.remove(); });
    d.querySelectorAll("sup").forEach(s => { s.textContent = [...s.textContent].map(c => SUP[c] || c).join(""); });
    d.querySelectorAll("br").forEach(b => b.replaceWith(" "));
    return { text: d.textContent.replace(/\s+/g, " ").trim(), block }; }
  // tokens keep whether a space came before them, so word lines keep their spaces
  function tokens(text){ const out = []; const re = /(\s*)(\d+(?:\.\d+)?|[a-zA-Z]+|[⁰¹²³⁴⁵⁶⁷⁸⁹⁻ⁿ]+|\S)/g; let m;
    while ((m = re.exec(text))) out.push({ t: m[2], sp: m[1].length > 0 }); return out; }
  // Longest common subsequence: which tokens stay (slide) between two lines.
  function lcs(a, b){ const n = a.length, m = b.length, T = Array.from({ length: n + 1 }, () => new Int16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = a[i] === b[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
    const pairs = []; let i = 0, j = 0; while (i < n && j < m) { if (a[i] === b[j]) { pairs.push([i, j]); i++; j++; } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++; }
    return pairs; }

  // ---------- sound (Web Audio, soft) ----------
  function snd(kind){ if (!O || !O.sound()) return; const ac = O.ac(); if (!ac) return; try {
    const t = ac.currentTime, g = ac.createGain(); g.connect(ac.destination);
    if (kind === "whoosh") { const len = 0.32, buf = ac.createBuffer(1, Math.floor(ac.sampleRate * len), ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / d.length);
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = buf; f.type = "bandpass"; f.Q.value = 1.2;
      f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(2400, t + len); g.gain.value = WFX_VOL * 1.4; s.connect(f).connect(g); s.start(t); return; }
    const o = ac.createOscillator(); o.connect(g);
    const tone = (f, f2, d, type, v) => { o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d); o.start(t); o.stop(t + d + 0.02); };
    if (kind === "pop") tone(520, 880, 0.12, "sine", WFX_VOL);
    else if (kind === "miss") tone(260, 170, 0.35, "triangle", WFX_VOL * 1.2);
    else if (kind === "slip") tone(330, 300, 0.4, "triangle", WFX_VOL);
    else if (kind === "chime") { tone(660, 0, 0.5, "sine", WFX_VOL); const o2 = ac.createOscillator(), g2 = ac.createGain(); o2.type = "sine";
      o2.frequency.value = 990; g2.gain.setValueAtTime(0.0008, t); g2.gain.linearRampToValueAtTime(WFX_VOL, t + 0.14); g2.gain.exponentialRampToValueAtTime(0.0008, t + 0.8);
      o2.connect(g2).connect(ac.destination); o2.start(t + 0.12); o2.stop(t + 0.85); }
  } catch (e) {} }

  // ---------- the token stage ----------
  // Every token is drawn at one base size and only moved with transform (translate + scale), so phones animate it
  // on the GPU without re-laying out text. A changed token crossfades: the old one fades out on its way to the new
  // spot while the new one fades in from the old spot.
  let toks = [], stage, meas, seq = 0; const wCache = new Map();
  function wBase(t){ if (!wCache.has(t)) { meas.style.fontSize = WFX_FONT_MAX + "px"; meas.textContent = t; wCache.set(t, meas.offsetWidth); } return wCache.get(t); }
  function layout(list){ const W = stage.clientWidth || 340, L = list.map(o => o.t); let fs = WFX_FONT_MAX, lines;
    const pad = i => isOp(L, i) ? 0.55 : 0, gap = i => (list[i].sp && i > 0 && !isOp(L, i) && !isOp(L, i - 1)) ? 0.32 : 0;
    const wOf = (i, f) => wBase(L[i]) * f / WFX_FONT_MAX + (pad(i) + gap(i)) * f;
    for (;;) { lines = [[]]; let x = 0; L.forEach((t, i) => { const w = wOf(i, fs); if (x + w > W && lines[lines.length - 1].length) { lines.push([]); x = 0; } lines[lines.length - 1].push([i, w]); x += w; });
      if (lines.length === 1 || fs <= WFX_FONT_MIN) break; fs = Math.max(WFX_FONT_MIN, fs - 2); if (lines.length <= 2 && fs <= 22) break; }
    const P = [], lh = fs * 1.5;
    lines.forEach((Ln, r) => { const first = Ln[0] ? Ln[0][0] : 0, tot = Ln.reduce((a, [i, w]) => a + w, 0) - gap(first) * fs; let x = (W - tot) / 2 - gap(first) * fs;
      Ln.forEach(([i, w]) => { P[i] = { x: x + (gap(i) + (isOp(L, i) ? 0.275 : 0)) * fs, y: r * lh, s: fs / WFX_FONT_MAX }; x += w; }); });
    return { P, h: lines.length * lh }; }
  // a minus right after "(", "=", a comma or another operator is a negative sign: no spaces around it
  function isOp(list, i){ const t = list[i]; if (!OPS.has(t)) return false;
    if ((t === "−" || t === "-") && (i === 0 || OPS.has(list[i - 1]) || /^[(,\[]$/.test(list[i - 1]))) return false; return true; }
  const tf = (p, dy = 0) => `translate(${p.x}px,${p.y + dy}px) scale(${p.s})`;
  function mk(t, at, cls){ const e = el("span", "wtk" + (cls ? " " + cls : "")); e.appendChild(el("span", "win")); e.firstChild.textContent = t;
    e.style.opacity = 0; e.style.transform = at; stage.appendChild(e); e.getBoundingClientRect(); return e; }
  function fadeOut(e, to){ if (window.__wfxLog) __wfxLog.push({ k: "vanish", t: e.textContent }); e.style.opacity = 0; if (to) e.style.transform = to; setTimeout(() => e.remove(), WFX_MOVE_MS + 100); }
  // Changing a line: tokens that stay slide; a changed token crossfades on the move; leftover old tokens fly INTO the
  // new token that replaces them (shrinking as they arrive) and extra new tokens come OUT of the old ones, so the old
  // text visibly merges into the new text instead of fading away.
  const ease = "cubic-bezier(.4,0,.2,1)";
  const colorOf = e => e.classList.contains("ans") ? "ans" : e.classList.contains("nw") ? "nw" : "";
  const setColor = (e, c) => { e.classList.remove("nw", "ans"); if (c) e.classList.add(c); };
  // an old token travelling into its replacement: same path, same color change; a crossfade partner fades evenly over
  // the whole move (so the two letters read as one changing), a leftover keeps its shape until it arrives, then shrinks in
  function merge(e, to, c, cross, into){ const M = WFX_MOVE_MS; if (window.__wfxLog) __wfxLog.push({ k: "merge", t: e.textContent, from: e.style.transform, to, c, cross, into });
    e.style.transition = `transform ${M}ms ${ease},color ${M}ms linear,opacity ${cross ? `${Math.round(M * WFX_OUT_FRAC)}ms ease-out` : `${Math.round(M * WFX_LEFT_FRAC)}ms ease-out`}`;
    setColor(e, c); e.style.transform = cross ? to : to.replace(/scale\(([\d.]+)\)/, (m, k) => `scale(${(k * 0.5).toFixed(3)})`); e.style.opacity = 0;
    setTimeout(() => e.remove(), M + 150); }
  function emerge(e, cross){ const M = WFX_MOVE_MS; e.style.transition = `transform ${M}ms ${ease},color ${M}ms linear,opacity ${Math.round(M * (1 - WFX_IN_AT))}ms ease-out ${Math.round(M * WFX_IN_AT)}ms`; }
  function setLine(text, opts = {}){ const next = tokens(text), nT = next.map(o => o.t), prev = toks.map(o => o.t), pairs0 = lcs(prev, nT);
    const { P, h } = layout(next);
    // a piece that changes row would sweep across the whole line over other text: treat it as a change (crossfade) instead
    const yOf = t => { const m = String(t).match(/translate\([-\d.e]+px,\s*([-\d.e]+)px\)/); return m ? +m[1] : 0; };
    const pairs = pairs0.filter(([i, j]) => Math.abs(yOf(toks[i].e.style.transform) - P[j].y) < 2); stage.style.height = Math.max(h, 40) + "px";
    const keep = new Map(pairs.map(([i, j]) => [j, i])), nt = new Array(nT.length), want = opts.ans ? "ans" : opts.quiet ? "" : "nw";
    const oldTf = toks.map(o => o.e.style.transform), oldC = toks.map(o => colorOf(o.e)), news = [], merges = [];
    nT.forEach((t, j) => { if (keep.has(j)) { const e = toks[keep.get(j)].e; e.style.transform = tf(P[j]); e.style.opacity = 1; setColor(e, opts.ans ? "ans" : ""); nt[j] = { t, e, sp: next[j].sp }; } });
    const gaps = []; let pi = 0, pj = 0; [...pairs, [prev.length, nT.length]].forEach(([a, b]) => { gaps.push([pi, a, pj, b]); pi = a + 1; pj = b + 1; });
    gaps.forEach(([a0, a1, b0, b1]) => { const nOld = a1 - a0, nNew = b1 - b0;
      // nearest place for leftovers to go, and nearest old spot for extra new tokens to come from
      const glued = k => toks[a0 + k] && toks[a0 + k].sp === false;   // like ² on x²: it melts into the token it is attached to
      const tgt = k => nNew ? b0 + Math.min(nNew - 1, Math.round(k * nNew / Math.max(1, nOld))) : (glued(k) && b0 > 0) || b1 >= nT.length ? b0 - 1 : b1;
      const src = k => nOld ? a0 + Math.min(nOld - 1, Math.round(k * nOld / Math.max(1, nNew))) : a1 < prev.length ? a1 : a0 - 1;
      for (let k = 0; k < nNew; k++) { const j = b0 + k, si = k < nOld ? a0 + k : src(k), cross = k < nOld;
        const e = mk(nT[j], si >= 0 ? oldTf[si] : tf(P[j], 14), si >= 0 ? oldC[si] : want); emerge(e, cross); news.push([e, j]); nt[j] = { t: nT[j], e, sp: next[j].sp };
        if (cross) merges.push([toks[a0 + k].e, j, true]); }
      for (let k = nNew; k < nOld; k++) merges.push([toks[a0 + k].e, tgt(k), false]); });
    news.forEach(([e, j]) => { e.style.transform = tf(P[j]); e.style.opacity = 1; setColor(e, want); });
    merges.forEach(([e, j, cross]) => { const k = j >= 0 && P[j] ? j : nt.length ? 0 : -1;
      if (k < 0) { fadeOut(e, e.style.transform); return; } merge(e, tf(P[k]), nt[k] ? colorOf(nt[k].e) : want, cross, nt[k] && nt[k].e); });
    nt.forEach(o => { if (opts.ans) { o.e.classList.remove("wpop"); void o.e.offsetWidth; o.e.classList.add("wpop"); } });
    const my = ++seq; setTimeout(() => { if (my === seq) nt.forEach(o => { if (!opts.ans) { o.e.style.transition = ""; o.e.classList.remove("nw"); } }); }, WFX_MOVE_MS + 1400);
    toks = nt; }
  function clearLine(){ toks.forEach(o => o.e.remove()); toks = []; }

  // ---------- pictures: graphs draw themselves ----------
  let gr;
  function showBlock(html){ if (!html) { gr.style.opacity = 0; return; } gr.style.opacity = 0;
    setTimeout(() => { gr.innerHTML = html; gr.style.opacity = 1;
      gr.querySelectorAll("path,polyline,line,circle,ellipse").forEach((s, i) => { try {
        const st = getComputedStyle(s); if (!st.stroke || st.stroke === "none") return; const L = s.getTotalLength(); if (!L || L < 12) return;
        s.style.strokeDasharray = L; s.style.strokeDashoffset = L; s.getBoundingClientRect();
        s.style.transition = `stroke-dashoffset ${Math.min(1600, 500 + L * 2)}ms ease ${Math.min(i * 40, 400)}ms`; s.style.strokeDashoffset = 0; } catch (e) {} });
      snd("whoosh"); }, 250); }

  // ---------- the player ----------
  function close(){ if (!O) return; timers.forEach(clearTimeout); timers = []; const root = O.root, done = O.onDone; root.classList.remove("on");
    setTimeout(() => root.remove(), 380); O = null; toks = []; done && done(); }
  function plan(steps){ return steps.map(s => ({ ...parse(s[0]), cap: s[1] || "" })); }
  function runFrom(k, S, here, onEnd){ timers.forEach(clearTimeout); timers = []; let t = 0;
    for (let i = k; i < S.length; i++) { const s = S[i], at = t;
      timers.push(setTimeout(() => step(i, S, here), at));
      t += durOf(s, i, here); }
    timers.push(setTimeout(onEnd, t)); }
  // Before row: the line this step starts from, with the pieces that change marked, so before and after sit together
  function showBefore(i, S){ const prev = i > 0 ? (S.slice(0, i).reverse().find(s => s.text) || {}).text : O.q0, cur = S[i].text;
    const words = t => /[A-Za-z]{3,}/.test(t);   // a sentence step ("Look for a squared factor") has no before/after to compare
    const on = !!(prev && cur && prev !== cur && !words(prev) && !words(cur)); O.bef.classList.toggle("on", on); O.aft.classList.toggle("on", on); if (!on) { O.bef.querySelector(".bm").innerHTML = ""; return; }
    const a = tokens(prev), b = tokens(cur).map(o => o.t), keep = new Set(lcs(a.map(o => o.t), b).map(([x]) => x));
    O.bef.querySelector(".bm").innerHTML = a.map((o, k) => (o.sp && k ? " " : "") + (keep.has(k) ? o.t : `<span class="chg">${o.t}</span>`)).join(""); }
  const durOf = (s, i, here) => WFX_STEP_MS + (i === here ? WFX_SLIP_EXTRA_MS : 0) + (s.block && !s.text ? 600 : 0);
  function step(i, S, here){ if (!O) return; const s = S[i], last = i === S.length - 1; O.cur = i; O.t0 = Date.now(); O.dur = durOf(s, i, here);
    if (s.text) { setLine(s.text, { ans: last }); snd(last ? "chime" : "whoosh"); } else if (last) snd("chime");
    if (s.block) showBlock(s.block); else if (i === 0) showBlock(null);
    const capSeq = O.capSeq = (O.capSeq || 0) + 1; showBefore(i, S);
    O.cap.style.opacity = 0; setTimeout(() => { if (!O || O.capSeq !== capSeq) return; O.cap.innerHTML = (i > 0 || O.bef.classList.contains("on") ? "↓ " : "") + (s.cap || "") + (i === here ? `<span class="slip">Your slip was here</span>` : ""); O.cap.style.opacity = 1; if (i === here) snd("slip"); }, 260);
    [...O.dots.children].forEach((d, j) => d.classList.toggle("on", j <= i));
    // side card: the original problem stays put; under it, what has happened to it so far (last WFX_TRAIL steps)
    const tr = O.root.querySelector(".og .tr2"), done = S.slice(0, i + 1).map((x, j) => [x, j]).filter(([x]) => x.cap || x.text).slice(-WFX_TRAIL);
    tr.innerHTML = done.map(([x, j]) => `<div class="ogr${j === i ? " now" : ""}"><span class="a">${j === i ? "▸" : "↓"}</span><span>${x.cap || ""}${x.text && j < i ? `: <span class="m">${x.text}</span>` : ""}</span></div>`).join("");
    requestAnimationFrame(() => tr.querySelectorAll(".ogr").forEach(r => r.classList.add("on")));
    O.side.querySelectorAll(".st").forEach((b, j) => b.style.opacity = j <= i ? 1 : 0.5); }

  // the question as asked (words), without the Rule / Formula cards and mode tags; the math line shows under it
  function qWords(p){ const d = el("div", null, String(p.q || "")); d.querySelectorAll(".fml,.nxq,.nxh,svg,table").forEach(x => x.remove());
    let t = d.textContent.replace(/\s+/g, " ").trim(); const ex = parse(p.ex || "").text; if (ex && t.endsWith(ex)) t = t.slice(0, -ex.length).replace(/[:\s]+$/, ""); return t; }
  function play(cfg){ if (O) close(); if (!document.getElementById("wfxcss")) { const s = el("style"); s.id = "wfxcss"; s.textContent = css; document.head.appendChild(s); }
    const { p, pk = {}, steps = [], here = -1 } = cfg; const S = plan(steps.length ? steps : [[p.c, "The answer"]]);
    // the last line should be the answer itself
    if (S.length && parse(p.c).text && S[S.length - 1].text !== parse(p.c).text && !S[S.length - 1].text.endsWith(parse(p.c).text)) S.push({ text: parse(p.c).text, block: null, cap: "The answer" });
    const root = el("div"); root.id = "wfx";
    const mine = pk.idk ? `Let's see how to get it` : `You picked <b class="pk">${parse(pk.text).text || "?"}</b>`;
    const trap = !pk.idk && p.trap && pk.text != null && p.trap[pk.text] ? `<span class="tr">${p.trap[pk.text]}</span>` : "";
    root.innerHTML = `<div class="top"><span class="lbl">${pk.idk ? "Watch how" : "Let's fix it"}</span><button class="txtb">Text steps</button></div>
      <div class="og"><div class="h">The question</div><div class="qq">${qWords(p)}</div><div class="q">${parse(p.ex || "").text || ""}</div><div class="tr2"></div></div>
      <div class="mis">${mine}${trap}</div><div class="bef"><span class="bl">Before</span><span class="bm"></span></div><div class="cap"></div>
      <div class="aft"><span class="bl">After</span></div><div class="stg"><span class="ms"></span></div><div class="gr"></div>
      <div class="dots">${S.map(() => "<i></i>").join("")}</div><div class="hint">Swipe ← → to skip a step</div><button class="pz"></button>
      <div class="end"><div class="rem">${p.why ? "Remember: " + p.why : ""}</div><button class="go">Got it, keep going</button><button class="rp">Watch again</button></div>
      <div class="side"><h3>Steps as text <button class="txtb cl">Close</button></h3>${S.map((s, i) => `<button class="st${i === here ? " here" : ""}"><span class="m">${steps[i] ? steps[i][0] : s.text}</span><small>${s.cap}${i === here ? " · your slip was here" : ""}</small></button>`).join("")}</div>`;
    document.body.appendChild(root); root.getBoundingClientRect(); root.classList.add("on");
    O = { root, q0: parse(p.ex || "").text, bef: root.querySelector(".bef"), aft: root.querySelector(".aft"), onDone: cfg.onDone, sound: cfg.sound || (() => true), ac: cfg.ac || (() => null), cap: root.querySelector(".cap"), dots: root.querySelector(".dots"), side: root.querySelector(".side") };
    stage = root.querySelector(".stg"); meas = root.querySelector(".ms"); gr = root.querySelector(".gr"); toks = [];
    const side = O.side, end = root.querySelector(".end"), mis = root.querySelector(".mis");
    root.querySelector(".top .txtb").onclick = () => side.classList.add("on"); side.querySelector(".cl").onclick = () => side.classList.remove("on");
    const pz = root.querySelector(".pz"), PAUSE_IC = `<svg viewBox="0 0 16 16"><rect x="3" y="2" width="3.5" height="12" rx="1"/><rect x="9.5" y="2" width="3.5" height="12" rx="1"/></svg>Pause`,
      PLAY_IC = `<svg viewBox="0 0 16 16"><path d="M4 2.2v11.6c0 .6.7 1 1.2.6l8.4-5.8c.4-.3.4-1 0-1.3L5.2 1.6C4.7 1.2 4 1.6 4 2.2z"/></svg>Play`;
    const setPaused = v => { O.paused = v; root.classList.toggle("paused", v); pz.innerHTML = v ? PLAY_IC : PAUSE_IC; };
    const finish = () => { end.classList.add("on"); pz.classList.add("hide"); setPaused(false); };
    // pause: stop the step clock (a move already on its way finishes); play: carry on with what was left of this step
    pz.onclick = () => { if (!O) return; if (!O.paused) { timers.forEach(clearTimeout); timers = []; O.left = O.cur == null ? 0 : Math.max(0, O.dur - (Date.now() - O.t0)); setPaused(true); snd("pop"); return; }
      setPaused(false); snd("pop"); const k = O.cur == null ? 0 : O.cur + 1, wait = Math.max(400, O.left || 0);
      timers = [setTimeout(() => { if (O) k >= S.length ? finish() : runFrom(k, S, here, finish); }, wait)]; };
    setPaused(false);
    side.querySelectorAll(".st").forEach((b, i) => b.onclick = () => { side.classList.remove("on"); end.classList.remove("on");
      // replay just this step: show the line before it, then animate into it
      const prevText = i > 0 ? (S.slice(0, i).reverse().find(s => s.text) || {}).text : parse(p.ex || "").text;
      clearLine(); if (prevText) setLine(prevText, { quiet: true }); timers.forEach(clearTimeout); pz.classList.remove("hide"); setPaused(false);
      timers = [setTimeout(() => step(i, S, here), 700), setTimeout(finish, 700 + WFX_STEP_MS)]; });
    root.querySelector(".go").onclick = close;
    root.querySelector(".rp").onclick = () => { end.classList.remove("on"); pz.classList.remove("hide"); clearLine(); start(); };
    // swipe left = next step now, swipe right = step back (WFX_SWIPE_PX); not while the text drawer is open
    let x0 = null, y0 = 0;
    root.addEventListener("pointerdown", e => { if (e.target.closest("button")) { x0 = null; return; } x0 = e.clientX; y0 = e.clientY; });
    root.addEventListener("pointerup", e => { if (x0 == null || !O || side.classList.contains("on")) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
      if (Math.abs(dx) < WFX_SWIPE_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return; jump(dx < 0 ? 1 : -1); });
    function jump(d){ timers.forEach(clearTimeout); timers = []; const k = (O.cur == null ? -1 : O.cur) + d;
      if (k >= S.length) { finish(); return; } end.classList.remove("on"); pz.classList.remove("hide"); snd("pop");
      // while paused a swipe shows that one step and stays paused
      if (O.paused) { step(Math.max(0, k), S, here); O.left = O.dur; return; } runFrom(Math.max(0, k), S, here, finish); }
    function start(){ O.cur = null; const q0 = parse(p.ex || "").text; if (q0) setLine(q0, { quiet: true }); showBlock(parse(p.ex || "").block);
      O.capSeq = (O.capSeq || 0) + 1; O.bef.classList.remove("on"); O.aft.classList.remove("on"); O.cap.textContent = "The problem"; timers.forEach(clearTimeout); timers = [setTimeout(() => runFrom(0, S, here, finish), 1300)]; }
    // your pick first: red, then struck out, then it lifts away
    snd(pk.idk ? "pop" : "miss");
    if (!pk.idk) { timers.push(setTimeout(() => mis.classList.add("x"), 700)); }
    timers.push(setTimeout(() => { if (O) start(); }, pk.idk ? 300 : 900)); }

  window.RRWalkFx = { play, close, _parse: parse, _tokens: tokens, _setLine: (t) => { setLine(t); return { h: stage.offsetHeight, fs: toks.length ? WFX_FONT_MAX * parseFloat((toks[0].e.style.transform.match(/scale\(([\d.]+)/) || [0, 1])[1]) : 0, n: toks.length }; }, WFX_STEP_MS };
})();
