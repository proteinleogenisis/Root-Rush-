// Dec 14 (student: "include that for the answers when I get something wrong ... it covers my whole screen until I'm
// finished watching"): a full-screen animated walkthrough. Each walkthrough line is split into tokens; tokens that
// stay the same slide to their new place, changed ones morph or fade in (new ones arrive in the accent color), graphs
// draw themselves. Your wrong pick shows first in red and is struck out; the step where you slipped pauses longer.
// A side drawer lists the steps as text; tapping one replays that step. Soft sounds follow the app's Sound setting.
// Window.RRWalkFx.play({p, pk, steps, here, sound(), ac(), onDone}).
(function(){
  const WFX_STEP_MS = 3400;        // time per step (move + read)
  const WFX_SLIP_EXTRA_MS = 1400;  // extra pause on the step where you slipped
  const WFX_PTY_MS = 350;          // plain line turning into stacked fractions / root signs
  const WFX_MOVE_MS = 1000;        // slide / morph time
  const WFX_FONT_MAX = 30, WFX_FONT_MIN = 15;
  const WFX_OUT_FRAC = 0.25;       // a changing piece: old one fades in the first 25% of the move (so it never sits on top of other text)
  const WFX_LEFT_FRAC = 0.3;       // a leftover piece fades over the first 30% while it heads into its target
  const WFX_IN_AT = 0.6;           // new pieces fade in over the last 40%, once they are nearly in place
  const WFX_VIZ_READ_MS = 1800;    // a step with a picture lasts the picture's animation plus this reading pause
  const WFX_VZ_FONT_MAX = 26;      // the line under the caption is a little smaller when a picture shares the screen
  const WFX_VIZ_SWAP_MS = 320;     // the old picture fades out under the new one over this long
  const WFX_TRAIL = 3;             // how many past steps the side card lists
  const WFX_SWIPE_PX = 45;        // how far a swipe must go to skip
  const WFX_VOL = 0.06;            // sound loudness (soft)
  const SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻", "−": "⁻", "n": "ⁿ", "x": "ˣ", "+": "⁺" };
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
  #wfx .pty{position:absolute;left:0;right:0;top:0;text-align:center;white-space:nowrap;font-family:ui-monospace,Menlo,monospace;line-height:1.35;opacity:0;transition:opacity ${WFX_PTY_MS}ms ease}#wfx .pty.on{opacity:1}#wfx .pty.wr{white-space:normal;text-wrap:balance}#wfx .pty.ans{color:var(--good)}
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
  #wfx .how{width:100%;border:1px solid var(--line);border-radius:14px;background:var(--card);padding:12px 14px;align-self:flex-start}
  #wfx .how .hh{font-size:15px;font-weight:600;margin-bottom:8px}
  #wfx .how .hr,#wfx .how .hf{font-family:ui-monospace,Menlo,monospace;font-size:15px;line-height:1.35;padding:4px 8px;border-radius:8px;opacity:0;animation:wfxhow .45s ease forwards}
  #wfx .how .hr .pr{display:inline-block;min-width:7.2em}
  #wfx .how .hr.ok{background:color-mix(in srgb,var(--good) 18%,transparent)}
  #wfx .how .hr.no{color:var(--mute)}
  #wfx .how .hf{font-family:inherit;font-size:14px;color:var(--mute);margin-top:6px}
  #wfx .how b.o{color:var(--hot);font-weight:600}#wfx .how b.g{color:var(--good);font-weight:600}
  @keyframes wfxhow{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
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
  #wfx .ms{position:absolute;visibility:hidden;white-space:pre;font-family:ui-monospace,Menlo,monospace}
  #wfx .gr .vzc{position:absolute;inset:0}
  #wfx.vzw .gr{position:relative;margin-top:6px;min-height:0;align-items:stretch}
  #wfx.vzw .og .tr2,#wfx.vzw .bef,#wfx.vzw .aft,#wfx.vzw .hint,#wfx.vzw .og .h{display:none}
  #wfx.vzw .og{margin-top:6px;padding:6px 12px}
  #wfx.vzw .og .qq{font-size:14px;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  #wfx.vzw .og .q{font-size:17px;margin-top:0}
  #wfx.vzw .mis{margin-top:4px;font-size:13px}#wfx.vzw .mis b.pk{font-size:16px}#wfx.vzw .mis .tr{font-size:13px;margin-top:2px}
  #wfx.vzw .cap{text-wrap:balance;margin-top:8px;font-size:21px;line-height:1.2;min-height:0}
  #wfx.vzw .cap .sn{display:block;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--mute);margin-bottom:2px}
  #wfx.vzw .stg{margin-top:8px}
  #wfx.vzw .dots{margin:6px 0}`;

  function el(tag, cls, html){ const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  // pretty(text): the same line with stacked fractions and root signs (mathfmt.js), or null when there is nothing to stack
  const raws = new Map(); const pretty = t => { const r = raws.get(t) || t, h = window.RRMath ? RRMath.html(r) : r; return h === t ? null : h; };
  // HTML math → plain text (sup digits become superscript characters) + the first picture block (svg/table), if any.
  function parse(html){ const d = el("div", null, String(html == null ? "" : html)); let block = null;
    d.querySelectorAll("svg,table").forEach(b => { if (!block) block = b.outerHTML; b.remove(); });
    d.querySelectorAll("sup").forEach(s => { s.textContent = [...s.textContent].map(c => SUP[c] || c).join(""); });
    d.querySelectorAll("br").forEach(b => b.replaceWith(" "));
    const text = d.textContent.replace(/\s+/g, " ").trim(); if (!block && !/<(?!\/?sup>)/.test(String(html))) raws.set(text, String(html)); return { text, block }; }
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
  function layout(list){ const W = stage.clientWidth || 340, L = list.map(o => o.t); let fs = O && O.vz ? WFX_VZ_FONT_MAX : WFX_FONT_MAX, lines;
    const pad = i => isOp(L, i) ? 0.55 : 0, gap = i => (list[i].sp && i > 0 && !isOp(L, i) && !isOp(L, i - 1)) ? 0.32 : 0;
    const wOf = (i, f) => wBase(L[i]) * f / WFX_FONT_MAX + (pad(i) + gap(i)) * f;
    const dep = []; let dd = 0, alt = null; L.forEach((t, i) => { if (/[)\]]/.test(t)) dd--; dep[i] = dd; if (/[(\[]/.test(t)) dd++; });
    for (;;) { lines = [[]]; let x = 0; L.forEach((t, i) => { const w = wOf(i, fs); let cur = lines[lines.length - 1]; if (x + w > W && cur.length) { const b = breakAt(list, dep, cur[0][0], i), mv = b < i ? cur.splice(cur.findIndex(q => q[0] === b)) : []; cur = mv; lines.push(cur); x = cur.reduce((a, q) => a + q[1], 0); } cur.push([i, w]); x += w; });
      const cut = lines.some((Ln, r) => r && dep[Ln[0][0]] > 0);   // a bracket is split: keep shrinking, it may fit whole
      if (lines.length === 1) break; if (lines.length <= 2 && fs <= 22) { if (!cut) break; if (!alt) alt = [lines, fs]; }
      if (fs <= WFX_FONT_MIN) { if (cut && alt) [lines, fs] = alt; break; } fs = Math.max(WFX_FONT_MIN, fs - (fs <= 22 ? 1 : 2)); }
    const P = [], lh = fs * 1.5;
    lines.forEach((Ln, r) => { const first = Ln[0] ? Ln[0][0] : 0, tot = Ln.reduce((a, [i, w]) => a + w, 0) - gap(first) * fs; let x = (W - tot) / 2 - gap(first) * fs;
      Ln.forEach(([i, w]) => { P[i] = { x: x + (gap(i) + (isOp(L, i) ? 0.275 : 0)) * fs, y: r * lh, s: fs / WFX_FONT_MAX }; x += w; }); });
    return { P, h: lines.length * lh }; }
  // where a line that is too long may split: before =, "and", "or" first, then before a top-level + or −, then at any
  // space; a bracket or a term is cut only when nothing else fits
  function breakAt(list, dep, from, i){ const L = list.map(o => o.t), word = t => /^(=|≈|and|or)$/.test(t), op = j => (isOp(L, j) || L[j] === "±") && L[j] !== "/" && !(L[j] === "-" && !list[j].sp);
    const ok = [j => dep[j] === 0 && /^(and|or)$/.test(L[j]), j => dep[j] === 0 && word(L[j]), j => dep[j] === 0 && op(j), j => dep[j] === 0 && list[j].sp, j => dep[j] === 0 && L[j] === "(" && L[j - 1] === ")", j => dep[j] === 1 && op(j), op, j => list[j].sp];
    for (const f of ok) for (let j = i; j > from; j--) if (f(j) && !word(L[j - 1]) && !(j === from + 1 && L[from] === "−")) return j;
    return i; }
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
  // Pieces slide as plain text; once they have landed the line turns into its stacked form (.pty) in the same place.
  let pty = null;
  function dropPretty(){ if (!pty) return; const p = pty; pty = null; clearTimeout(p._t); p.remove(); toks.forEach(o => { o.e.style.transition = "none"; o.e.style.opacity = 1; void o.e.offsetWidth; o.e.style.transition = ""; }); }
  function addPretty(text, cls, plainH){ const h = pretty(text); if (!h) return plainH; const W = stage.clientWidth || 340, e = el("div", "pty " + cls, h); stage.appendChild(e); let f = O && O.vz ? WFX_VZ_FONT_MAX : WFX_FONT_MAX; e.style.fontSize = f + "px";
    while (e.scrollWidth > W && f > WFX_FONT_MIN) e.style.fontSize = (--f) + "px"; if (e.scrollWidth > W) { e.classList.add("wr"); while (e.scrollWidth > W && f > 9) e.style.fontSize = (--f) + "px"; }
    const H = Math.max(plainH, e.offsetHeight + 4); pty = e; e._t = setTimeout(() => { if (pty !== e) return; e.classList.add("on"); toks.forEach(o => { o.e.style.transition = `opacity ${WFX_PTY_MS}ms ease`; o.e.style.opacity = 0; }); }, WFX_MOVE_MS + 80); return H; }
  function setLine(text, opts = {}){ dropPretty(); const next = tokens(text), nT = next.map(o => o.t), prev = toks.map(o => o.t), pairs0 = lcs(prev, nT);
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
    toks = nt; stage.style.height = addPretty(text, opts.ans ? "ans" : "", Math.max(h, 40)) + "px"; }
  function clearLine(){ dropPretty(); toks.forEach(o => o.e.remove()); toks = []; }

  // ---------- pictures: graphs draw themselves ----------
  let gr;
  function fitHow(){ const gr = O && O.root.querySelector(".gr"); if (!gr) return;
    const hw = gr.querySelector(".how"); const tall = () => hw.getBoundingClientRect().bottom > gr.getBoundingClientRect().bottom - 4; if (hw) { let f = parseFloat(hw.style.fontSize) || 15; while (tall() && f > WFX_HOW_MIN_FONT) { f -= 1; hw.style.fontSize = f + "px"; hw.querySelectorAll(".hr,.hf,.hh").forEach(x => x.style.fontSize = (x.classList.contains("hh") ? f : x.classList.contains("hf") ? f - 1 : f) + "px"); hw.style.padding = f < 13 ? "8px 10px" : ""; }
        // still too tall: drop the footnote, then the rows that only say "stays" / wrong pairs
        for (const sel of [".hf", ".hr.no"]) if (tall()) hw.querySelectorAll(sel).forEach(x => x.style.display = "none"); }
  }
  let gseq = 0;
  function showBlock(html){ const mine = ++gseq; if (!html) { gr.style.opacity = 0; return; } gr.style.opacity = 0;
    setTimeout(() => { if (mine !== gseq || !O) return; gr.innerHTML = html; gr.style.opacity = 1;
      // a How panel that is taller than the space left shrinks its text until it fits (never below WFX_HOW_MIN_FONT)
      fitHow(); setTimeout(fitHow, 700); setTimeout(fitHow, 1300);   // again once the line above has finished growing
      gr.querySelectorAll("path,polyline,line,circle,ellipse").forEach((s, i) => { try {
        const st = getComputedStyle(s); if (!st.stroke || st.stroke === "none") return; const L = s.getTotalLength(); if (!L || L < 12) return;
        s.style.strokeDasharray = L; s.style.strokeDashoffset = L; s.getBoundingClientRect();
        s.style.transition = `stroke-dashoffset ${Math.min(1600, 500 + L * 2)}ms ease ${Math.min(i * 40, 400)}ms`; s.style.strokeDashoffset = 0; } catch (e) {} });
      snd("whoosh"); }, 250); }

  // ---------- the player ----------
  function close(){ if (!O) return; if (O.vzc && window.RRViz) RRViz.clear(O.vzc); timers.forEach(clearTimeout); timers = []; const root = O.root, done = O.onDone; root.classList.remove("on");
    setTimeout(() => root.remove(), 380); O = null; toks = []; done && done(); }
  // ---- "How" panels (Dec 14, student: "explain the second step, like pull out the GCF or factor the trinomial") ----
  // Worked out from the walk lines themselves: a GCF pull-out shows each term divided by the GCF, a trinomial
  // shows the hunt for two numbers (times = c, plus = b), a square minus a square shows a and b in the formula.
  const WFX_HOW_EXTRA_MS = 2600;   // extra reading time on a step that has a How panel
  const WFX_HOW_ROW_MS = 380;      // how fast the rows of a How panel appear, one after another
  const WFX_HOW_MAX_ROWS = 6;      // most factor pairs listed
  const WFX_HOW_MIN_FONT = 11;     // smallest text a How panel shrinks to on a short screen
  const SUPN = { "²": 2, "³": 3, "⁴": 4, "⁵": 5 }, SUPC = { 2: "²", 3: "³", 4: "⁴", 5: "⁵" };
  const neg = s => s.replace(/−/g, "-"), mi = n => n < 0 ? "−" + -n : "" + n, pn = n => n < 0 ? "(−" + -n + ")" : "" + n;
  // "2x² + 8x − 6" -> [{c:2,n:2},{c:8,n:1},{c:-6,n:0}], letter v; null if it is not a plain polynomial
  function poly(str){ const s = neg(str).replace(/\s+/g, ""); if (!s || /[^0-9a-z²³⁴⁵+\-]/.test(s)) return null; let v = null; const out = [];
    const re = /([+\-]?)(\d*)([a-z]?)([²³⁴⁵]?)/g; let m, pos = 0;
    while (pos < s.length) { re.lastIndex = pos; m = re.exec(s); if (!m || m.index !== pos || !m[0] || (!m[2] && !m[3])) return null;
      if (m[3]) { if (v && v !== m[3]) return null; v = m[3]; } if (m[4] && !m[3]) return null;
      const c = (m[1] === "-" ? -1 : 1) * (m[2] ? +m[2] : 1), n = m[3] ? (SUPN[m[4]] || 1) : 0; out.push({ c, n }); pos += m[0].length;
      if (pos < s.length && !/[+\-]/.test(s[pos])) return null; }
    return out.length ? { t: out, v: v || "x" } : null; }
  const term = (c, n, v, first) => { const a = Math.abs(c), body = (n === 0 ? "" + a : (a === 1 ? "" : a) + v + (SUPC[n] || "")); return first ? (c < 0 ? "−" : "") + body : (c < 0 ? " − " : " + ") + body; };
  const one = (c, n, v) => term(c, n, v, true);
  // "4x" -> {c:4,n:1}; "2" -> {c:2,n:0}; "x" -> {c:1,n:1}
  function mono(s){ const p = poly(s); return p && p.t.length === 1 ? { ...p.t[0], v: p.v } : null; }
  const strip0 = s => s.replace(/\s*=\s*0$/, "").trim();
  // G(inner) or G(inner)(…) at the start of a line
  function gcfOf(line){ const m = strip0(line).match(/^(−?\d*[a-z]?[²³⁴]?)\(([^()]+)\)$/); if (!m || !m[1]) return null; const g = mono(m[1]), inn = poly(m[2]); return g && inn ? { g, inn, gs: m[1] } : null; }
  // the binomial factors of a line, like (x + 3)(x + 6) or 2x(x − 3)(x + 1): only monic ones
  function pairOf(line){ const m = strip0(line).match(/\(([a-z]) ([+−]) (\d+)\)\(([a-z]) ([+−]) (\d+)\)$/); if (!m || m[1] !== m[4]) return null;
    return { v: m[1], p: (m[2] === "−" ? -1 : 1) * +m[3], q: (m[5] === "−" ? -1 : 1) * +m[6] }; }
  // a monic trinomial x² + bx + c (alone, inside G(...), or before "= 0")
  function triOf(line){ const g = gcfOf(line); const p = g ? g.inn : poly(strip0(line)); if (!p) return null; const t = p.t;
    if (t.length === 3 && t[0].c === 1 && t[0].n === 2 && t[1].n === 1 && t[2].n === 0) return { b: t[1].c, c: t[2].c, v: p.v };
    if (t.length === 2 && t[0].c === 1 && t[0].n === 2 && t[1].n === 0) return { b: 0, c: t[1].c, v: p.v };
    return null; }
  function pairsFor(b, c){ const out = [], A = Math.abs(c); if (!A) return out;
    for (let m = 1; m * m <= A; m++) if (A % m === 0) { const n = A / m;
      if (c > 0) { const s = b < 0 ? -1 : 1; out.push([s * m, s * n]); }
      else { out.push([m, -n]); if (m !== n) out.push([-m, n]); } }
    const k = out.findIndex(([x, y]) => x + y === b); if (k < 0) return null;
    let rows = out.slice(0, WFX_HOW_MAX_ROWS); if (k >= WFX_HOW_MAX_ROWS) rows = out.slice(k - WFX_HOW_MAX_ROWS + 1, k + 1); return rows; }
  const H = (title, rows, foot) => `<div class="how"><div class="hh">${title}</div>${rows.map((r, i) => `<div class="hr${r.ok ? " ok" : ""}${r.no ? " no" : ""}" style="animation-delay:${i * WFX_HOW_ROW_MS}ms">${r.h}</div>`).join("")}${foot ? `<div class="hf" style="animation-delay:${rows.length * WFX_HOW_ROW_MS}ms">${foot}</div>` : ""}</div>`;
  const o = s => `<b class="o">${s}</b>`, gd = s => `<b class="g">${s}</b>`;
  function addHow(S, q0, p){ if (p && p._n) return; const texts = S.map(s => s.text || ""); const prevText = j => { for (let k = j - 1; k >= 0; k--) if (texts[k]) return texts[k]; return q0 || ""; };
    const put = (i, h) => { if (i >= 0 && S[i] && !S[i].block && !S[i].viz && !S[i].how) S[i].how = h; };
    moreHow(S, q0, texts, prevText, put);
    for (let j = 0; j < S.length; j++) { const L = texts[j]; if (!L) continue; const P = prevText(j);
      // 1) pull out the GCF: P = G·(inner)
      const G = gcfOf(L), pp = poly(strip0(P));
      if (G && pp && pp.t.length === G.inn.t.length && pp.t.every((t, k) => t.c === G.g.c * G.inn.t[k].c && t.n === G.g.n + G.inn.t[k].n)) { const v = pp.v, gs = one(G.g.c, G.g.n, v);
        const div = pp.t.map((t, k) => ({ h: `${one(t.c, t.n, v)} ÷ ${o(gs)} = ${gd(one(G.inn.t[k].c, G.inn.t[k].n, v))}` }));
        const has = pp.t.map((t, k) => { const it = one(G.inn.t[k].c, G.inn.t[k].n, v); return { h: `${one(t.c, t.n, v)} = ${o(gs)} · ${G.inn.t[k].c < 0 ? "(" + it + ")" : it}` }; });
        const before = j > 0 && texts[j - 1] && strip0(texts[j - 1]) === strip0(P);
        if (before) put(j - 1, H(`Every term has ${o(gs)} inside it`, has, `So ${o(gs)} can come out front`));
        put(j, H(`Divide each term by ${o(gs)}`, div, `${o(gs)} goes out front, the answers go in the ( )`)); continue; }
      // 2) the two-number hunt for a monic trinomial, and where the numbers go
      const F = pairOf(L);
      if (F && !pairOf(P)) { let ti = -1, T = null; for (let k = j - 1; k >= -1; k--) { const t = triOf(k >= 0 ? texts[k] : (q0 || "")); if (t && t.b === F.p + F.q && t.c === F.p * F.q) { ti = k; T = t; break; } }
        if (T && T.b !== 0) { const rows = pairsFor(T.b, T.c); if (rows) {
          let i = j; for (let k = Math.max(ti, 0); k < j; k++) if (/two numbers|need two|multipl|times/i.test(S[k].cap || "")) { i = k; break; }
          const tab = H(`Two numbers that times to ${o(mi(T.c))} and add to ${o(mi(T.b))}`, rows.map(([x, y]) => { const ok = x + y === T.b;
            return { ok, no: !ok, h: `<span class="pr">${mi(x)} · ${pn(y)}</span>&nbsp;&nbsp;${mi(x)} + ${pn(y)} = ${ok ? gd(mi(T.b)) + " ✓" : mi(x + y) + " ✗"}` }; }), `Every pair times to ${mi(T.c)}. Only ${gd(mi(F.p))} and ${gd(mi(F.q))} add to ${mi(T.b)}`);
          put(i, tab);
          if (i !== j) put(j, H(`The two numbers go in the brackets`, [{ h: `${gd(mi(F.p))} and ${gd(mi(F.q))}` }, { h: `(${T.v} ${F.p < 0 ? "−" : "+"} ${gd(Math.abs(F.p))})(${T.v} ${F.q < 0 ? "−" : "+"} ${gd(Math.abs(F.q))})` }], `Check: multiply it back to get the start`));
          continue; } }
        // 3) a square minus a square: x² − b² -> (x + b)(x − b)
        if (T && T.b === 0 && F.p === -F.q) { const b = Math.abs(F.p);
          put(j, H(`Square minus square`, [{ h: `a² − b² = (a + b)(a − b)` }, { h: `a = ${o(T.v)}, b = ${o(b)} &nbsp;(${b * b} = ${b}²)` }, { h: `(${T.v} + ${gd(b)})(${T.v} − ${gd(b)})` }], `Same two parts, one +, one −`)); } } } }
  // ---- more How panels: the other steps that jump (student: "and stuff like that, not just those 2") ----
  // tiny arithmetic: + − · / ( ) ² ³, implicit multiply like 2(3) or (−2)(4)
  function ev(src){ const s = neg(String(src)).replace(/·/g, "*").replace(/\s+/g, ""); let i = 0;
    const sup = () => { let k = 1; if (s[i] === "²") { i++; k = 2; } else if (s[i] === "³") { i++; k = 3; } else if (s[i] === "⁴") { i++; k = 4; } return k; };
    function atom(){ if (s[i] === "(") { i++; const v = add(); if (s[i] !== ")") throw 0; i++; return v; } const m = /^\d+(\.\d+)?/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return +m[0]; }
    function pw(){ let v = atom(), k = sup(); return Math.pow(v, k); }
    function un(){ if (s[i] === "-") { i++; return -un(); } if (s[i] === "+") { i++; return un(); } return pw(); }
    function mul(){ let v = un(); for (;;) { if (s[i] === "*") { i++; v *= un(); } else if (s[i] === "/") { i++; v /= un(); } else if (s[i] === "(") v *= pw(); else return v; } }
    function add(){ let v = mul(); for (;;) { if (s[i] === "+") { i++; v += mul(); } else if (s[i] === "-") { i++; v -= mul(); } else return v; } }
    const v = add(); if (i !== s.length || !isFinite(v)) throw 0; return v; }
  const evq = s => { try { return ev(s); } catch (e) { return null; } };
  const isNum = s => /^−?\d+$/.test(s.trim());
  // split at top-level " + " / " − " (binary ops are spaced; a sign stuck to a number is part of it)
  function terms(s){ const out = []; let d = 0, cur = "", sign = "+"; const t = s.trim();
    for (let k = 0; k < t.length; k++) { const ch = t[k]; if (ch === "(" ) d++; if (ch === ")") d--;
      if (d === 0 && t[k] === " " && (t[k + 1] === "+" || t[k + 1] === "−") && t[k + 2] === " ") { out.push([sign, cur.trim()]); sign = t[k + 1] === "+" ? "+" : "−"; cur = ""; k += 2; continue; }
      cur += ch; }
    out.push([sign, cur.trim()]); return out.filter(x => x[1]); }
  // "2(2)²" -> "2 · 4 = 8"; "(−3)²" -> "(−3)(−3) = 9"; "4(1)(−2)" -> "4 · 1 · (−2) = −8"
  function explainTerm(t){ if (isNum(t)) return null; if (!/^[\d()−²³·\s]+$/.test(t)) return null; const v = evq(t); if (v == null || v !== Math.round(v)) return null;
    const pm = t.match(/^\((−?\d+)\)([²³])$|^(\d+)([²³])$/);
    if (pm) { const b = pm[1] || pm[3], k = pm[2] ? (pm[2] === "²" ? 2 : 3) : (pm[4] === "²" ? 2 : 3), B = /^−/.test(b) ? `(${b})` : b; return `${t} = ${Array(k).fill(B).join(/^−/.test(b) ? "" : " · ")} = ${mi(v)}`; }
    const parts = []; let rest = t; const re = /^(\(?−?\d+\)?)([²³]?)/; let m;
    while (rest && (m = re.exec(rest)) && m[0]) { let x = m[1].replace(/[()]/g, ""); let val = +neg(x); if (m[2]) val = Math.pow(val, m[2] === "²" ? 2 : 3); parts.push(val); rest = rest.slice(m[0].length); }
    if (rest || parts.length < 2) return null;
    return `${t} = ${parts.map((x, k) => k && x < 0 ? `(${mi(x)})` : mi(x)).join(" · ")} = ${mi(v)}`; }
  function evalRows(E, final){ const T = terms(E); const rows = []; for (const [, t] of T) { const x = explainTerm(t); if (x) rows.push({ h: x }); }
    const vals = T.map(([sg, t]) => { const v = evq(t); return v == null ? null : (sg === "−" ? -v : v); }); if (vals.some(v => v == null)) return null;
    const sum = vals.reduce((a, b) => a + b, 0); if (final != null && Math.abs(sum - final) > 1e-9) return null;
    if (T.length > 1 && (final != null)) rows.push({ ok: true, h: `${vals.map((v, k) => k ? (v < 0 ? " − " + -v : " + " + v) : mi(v)).join("")} = ${gd(mi(sum))}` });
    return rows.length ? rows : null; }
  const tail = s => s.replace(/^=\s*/, "").split(" = ").pop().trim();
  const noName = s => s.replace(/^[a-zA-Z]\([^()]*\) = /, "").trim();
  function moreHow(S, q0, texts, prevText, put){
    for (let j = 0; j < S.length; j++) { const L = texts[j]; if (!L) continue; const P = prevText(j); let m;
      // read a, b, c off ax² + bx + c = 0
      if ((m = L.match(/^a = (−?\d+), b = (−?\d+), c = (−?\d+)$/))) { const src = [P, q0].map(x => noName(strip0(x || ""))).find(x => poly(x)); const pp = src && poly(src);
        if (pp) { const v = pp.v, f = n => (pp.t.find(t => t.n === n) || { c: 0 }).c; if (f(2) === +neg(m[1]) && f(1) === +neg(m[2]) && f(0) === +neg(m[3])) {
          put(j, H(`Read a, b, c from ${src} = 0`, [{ h: `a = number in front of ${v}² → ${o(mi(f(2)))}` }, { h: `b = number in front of ${v} → ${o(mi(f(1)))}` }, { h: `c = plain number → ${o(mi(f(0)))}` }], `Keep the sign that sits in front of each`)); continue; } } }
      // vertex form: x + 3 → h = −3
      if ((m = L.match(/^([a-z]) ([+−]) (\d+) → h = (−?\d+)$/))) { const h = m[2] === "+" ? -m[3] : +m[3];
        put(j, H(`Vertex form has (${m[1]} − h)`, [{ h: `${m[1]} ${m[2]} ${m[3]} = ${m[1]} − ${o(pn(h))}` }, { h: `so h = ${gd(mi(h))}` }], `h is always the opposite of the number you see`)); continue; }
      // plug x back in: g(−3) = 0
      if ((m = L.match(/^([a-z])\((−?\d+)\) = (−?\d+)$/))) { const src = (q0 || "").match(new RegExp("^" + m[1] + "\\(x\\) = (.+)$")); const pp = src && poly(src[1]);
        if (pp) { const x = m[2], E = pp.t.map((t, k) => { const coef = t.n === 0 ? mi(Math.abs(t.c)) : (Math.abs(t.c) === 1 ? "" : Math.abs(t.c)) + `(${x})` + (SUPC[t.n] || ""); const body = coef === "" ? `(${x})` : coef; return (k ? (t.c < 0 ? " − " : " + ") : (t.c < 0 ? "−" : "")) + body; }).join("");
          const rows = evalRows(E.replace(/^−/, "0 − "), +neg(m[3])); if (rows) { put(j, H(`Put ${o(x)} in for x`, [{ h: `${m[1]}(${x}) = ${E}` }, ...rows]), null); continue; } } }
      // substitute: f(x) = 3x² − 4x + 1  ->  f(1) = 3(1)² − 4(1) + 1
      if ((m = L.match(/^([a-z])\((−?\d+)\) = (.+)$/)) && /\(x\) = /.test(P) && !isNum(m[3])) { put(j, H(`Put ${o(m[2])} in for every x`, [{ h: noName(P) }, { h: m[3].replace(new RegExp("\\(" + m[2].replace(/[−]/g, "−") + "\\)", "g"), x => `<b class="o">${x}</b>`) }], `Keep the ( ) so the sign and the power stay right`)); continue; }
      // FOIL / distribute: (a + bi)(c + di) or i(3 + 3i) -> every product written out
      if ((m = P.match(/^(?:\(([^()]+)\)|(−?\d*[a-z]))\(([^()]+)\)$/)) && !/\(/.test(L)) { const A = poly(m[1] || m[2]), B = poly(m[3]);
        if (A && B && A.t.length * B.t.length <= 4) { const v = A.v === "x" && B.v !== "x" ? B.v : A.v, names = A.t.length === 2 && B.t.length === 2 ? ["First", "Outer", "Inner", "Last"] : null; const rows = []; let k = 0;
          for (const x of A.t) for (const y of B.t) { const xs = one(x.c, x.n, v), ys = one(y.c, y.n, v), pr = one(x.c * y.c, x.n + y.n, v); rows.push({ h: `${names ? names[k] + ": " : ""}${xs} · ${y.c < 0 ? "(" + ys + ")" : ys} = ${gd(pr)}` }); k++; }
          put(j, H(names ? `Times every part by every part` : `Times each part by ${o(one(A.t[0].c, A.t[0].n, v))}`, rows, names ? `4 products: First, Outer, Inner, Last` : null)); continue; } }
      // i² = −1: −12i² becomes 12
      if ((m = P.match(/(?:^|(−) |(−))(\d*)i²/)) && (!/i²/.test(L) || /^i² = −1$/.test(L)) && !/^i² =/.test(P)) { m = [m[0], m[1] || m[2], m[3]]; const c = (m[1] ? -1 : 1) * (m[2] ? +m[2] : 1);
        put(j, H(`Swap i² for −1`, [{ h: `i² = ${o("−1")}` }, { h: `${one(c, 2, "i")} = ${c === 1 || c === -1 ? (c < 0 ? "−" : "") : mi(c) + " · "}(−1) = ${gd(mi(-c))}` }], `i² is just the number −1`)); continue; }
      // group and add: (−2 + 12) + (−8 − 3)i  or  9 + 4 and 6i + 9i
      if ((m = P.match(/^\(([^()]+)\) \+ \(([^()]+)\)i$/)) || (m = P.match(/^(.+) and (.+)$/))) { const r1 = evq(m[1]), p2 = poly(m[2]);
        const r2 = p2 && p2.v === "i" ? p2.t.reduce((a, t) => a + t.c, 0) : evq(m[2]);
        if (r1 != null && r2 != null) { put(j, H(`Add each group`, [{ h: `Plain numbers: ${m[1]} = ${gd(mi(r1))}` }, { h: `i parts: ${p2 && p2.v === "i" ? p2.t.map((t, k) => k ? (t.c < 0 ? " − " + -t.c : " + " + t.c) : mi(t.c)).join("") : m[2]} = ${gd(mi(r2))} → ${gd(mi(r2) + "i")}` }], `Write it as plain number + i part`)); continue; } }
      // under the root first (quadratic formula)
      if (/^√\(/.test(L) && (m = P.match(/√\((.+)\)\)?\/?/))) { let d = 0, k = P.indexOf("√(") + 2, st = k; for (; k < P.length; k++) { if (P[k] === "(") d++; if (P[k] === ")") { if (!d) break; d--; } }
        const E = P.slice(st, k), rows = evalRows(E, evq(L.match(/^√\((.+?)\)/)[1]));
        if (rows) { put(j, H(`Work out what is under the √`, rows, `Then take the square root`)); continue; } }
      // arithmetic steps: "= 9 + 8 = 17", "= 2(4) + 2 − 1"
      if (P && /=/.test(P) && (/^= /.test(L) || /^[a-z]\(−?\d+\) = /.test(P))) { const E = tail(P), F = tail(L); const fv = evq(F);
        if (!/[a-z]/.test(E) && fv != null) { const rows = evalRows(E, isNum(F) ? fv : null); if (rows && evq(E) === fv) { put(j, H(isNum(F) ? `Work it out piece by piece` : `Do the powers and times first`, rows)); continue; } } }
      // the minus in front of ( ) flips every sign inside
      if ((m = P.match(/^(?:[a-z]\(x\) = )?\((.+)\) − \((.+)\)$/)) && !/\(/.test(L)) { const T = terms(m[2]);
        put(j, H(`The minus flips every sign in the second ( )`, T.map(([sg, t]) => { const neg1 = (sg === "−") !== t.startsWith("−"), body = t.replace(/^−/, ""); return { h: `${neg1 ? "−" : "+"}${body} → ${o((neg1 ? "+" : "−") + body)}` }; }), `Then combine like terms`)); continue; }
      // combine like terms
      { const Pp = poly(noName(P)), Lp = poly(noName(L));
        if (Pp && Lp && Pp.t.length > Lp.t.length) { const g = {}; Pp.t.forEach(t => (g[t.n] = g[t.n] || []).push(t)); const sums = Object.keys(g).map(Number).sort((a, b) => b - a).map(n => ({ n, ts: g[n], c: g[n].reduce((a, t) => a + t.c, 0) }));
          const want = sums.filter(x => x.c).map(x => x.c + "|" + x.n).join(","), got = Lp.t.map(t => t.c + "|" + t.n).join(",");
          if (want === got) { const v = Pp.v; put(j, H(`Add the numbers in front of matching terms`, sums.map(x => x.ts.length > 1 ? { h: `${x.ts.map((t, k) => term(t.c, t.n, v, !k)).join("")} = ${x.c ? gd(one(x.c, x.n, v)) : gd("0")}` } : { no: true, h: `${one(x.ts[0].c, x.n, v)} stays` }), `Same letter and power = matching terms`)); continue; } } }
      // two things times to 0
      if (/^\(.+\)\(.+\) = 0$/.test(P) && /^[a-z] = /.test(L)) { const fs = [...P.matchAll(/\(([^()]+)\)/g)].map(x => x[1]); const rows = [];
        for (const fc of fs) { const q = fc.match(/^(\d*)([a-z]) ([+−]) (\d+)$/); if (!q) { rows.length = 0; break; } const a = q[1] ? +q[1] : 1, n = q[3] === "+" ? -q[4] : +q[4]; rows.push({ h: `${fc} = 0 → ${q[2]} = ${gd(a === 1 ? mi(n) : n % a === 0 ? mi(n / a) : mi(n) + "/" + a)}` }); }
        if (rows.length) { put(j, H(`Two things times to 0, so one of them is 0`, rows, `Set each ( ) to 0 and undo the number`)); continue; } }
      if (/^\(.+\)\(.+\) = 0$/.test(P) && / or /.test(L)) { put(j, H(`Two things times to 0`, [{ h: `One of them must be 0` }, ...L.split(" or ").map(x => ({ h: o(x) }))], `So set each ( ) equal to 0`)); continue; }
      // solve each piece: x + 1 = 0 → x = −1
      if (/ or /.test(P) && / or /.test(L) && /= 0/.test(P)) { const rows = []; for (const piece of P.split(" or ")) { const q = piece.match(/^(\d*)([a-z]) ([+−]) (\d+) = 0$/); if (!q) { rows.length = 0; break; }
          const a = q[1] ? +q[1] : 1, n = q[3] === "+" ? -q[4] : +q[4], fr = a === 1 ? mi(n) : (n % a === 0 ? mi(n / a) : `${mi(n)}/${a}`);
          rows.push({ h: a === 1 ? `${piece} → ${q[2]} = ${gd(fr)}` : `${piece} → ${a}${q[2]} = ${mi(n)} → ${q[2]} = ${gd(fr)}` }); }
        if (rows.length) { put(j, H(`Undo the number next to x`, rows, `Move it across: + becomes −, − becomes +`)); continue; } }
      // ±: x + 2 = ±4 → two answers
      if ((m = P.match(/^([a-z]) ([+−]) (\d+) = ±(\d+)$/))) { const a = m[2] === "+" ? -m[3] : +m[3], r = +m[4];
        put(j, H(`± means two answers`, [{ h: `${m[1]} = ${mi(a)} + ${r} = ${gd(mi(a + r))}` }, { h: `${m[1]} = ${mi(a)} − ${r} = ${gd(mi(a - r))}` }], `Move the ${m[3]} across, then do + and − once each`)); continue; }
      // square root, both signs
      if ((m = L.match(/= ±(\d+)$/)) && /² = (\d+)$/.test(P)) { const r = +m[1], N = r * r;
        put(j, H(`What times itself is ${o(N)}?`, [{ h: `${r} · ${r} = ${N}` }, { h: `(−${r})(−${r}) = ${N}` }], `Both work, so write ±${r}`)); continue; }
      if (/±√\d+$/.test(L) && (m = P.match(/² = (\d+)$/))) { put(j, H(`Undo the square`, [{ h: `square root of both sides` }, { h: `two numbers square to ${m[1]}: one + and one −` }], `That is why it is ±√${m[1]}`)); continue; }
      // divide both sides
      if ((m = P.match(/^(\d+)(.+) = (\d+)$/)) && L === `${m[2]} = ${m[3] / m[1]}`) { put(j, H(`Divide both sides by ${o(m[1])}`, [{ h: `${m[1]}${m[2]} ÷ ${m[1]} = ${m[2]}` }, { h: `${m[3]} ÷ ${m[1]} = ${gd(m[3] / m[1])}` }], `Do the same to both sides`)); continue; }
    } }
  function plan(steps){ return steps.map(s => ({ ...parse(s[0]), cap: s[1] || "", viz: s[2] || null })); }
  // the picture of a step (viz.js): the new one is drawn over the old one, which fades out under it; never an empty moment
  function showViz(viz){ const mine = ++gseq; gr.style.opacity = 1; const olds = [...gr.querySelectorAll(".vzc")];
    olds.slice(0, -1).forEach(o => { RRViz.clear(o); o.remove(); }); [...gr.children].forEach(c => { if (!c.classList.contains("vzc")) c.remove(); });
    const old = olds[olds.length - 1], c = el("div", "vzc"); gr.appendChild(c); const r = RRViz.render(c, viz, { prev: O.lastViz });
    if (!r) { c.remove(); return; }
    O.vzc = c; O.lastViz = viz; if (O.paused) RRViz.settle(c);
    if (old) { const a = old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: WFX_VIZ_SWAP_MS, fill: "forwards" }); a.onfinish = () => { RRViz.clear(old); old.remove(); }; }
    snd("whoosh"); }
  function runFrom(k, S, here, onEnd){ timers.forEach(clearTimeout); timers = []; let t = 0;
    for (let i = k; i < S.length; i++) { const s = S[i], at = t;
      timers.push(setTimeout(() => step(i, S, here), at));
      t += durOf2(s, i, here); }
    timers.push(setTimeout(onEnd, t)); }
  // Before row: the line this step starts from, with the pieces that change marked, so before and after sit together
  function showBefore(i, S){ if (S[i].viz) { O.bef.classList.remove("on"); O.aft.classList.remove("on"); return; } const prev = i > 0 ? (S.slice(0, i).reverse().find(s => s.text) || {}).text : O.q0, cur = S[i].text;
    const words = t => /[A-Za-z]{3,}/.test(t);   // a sentence step ("Look for a squared factor") has no before/after to compare
    const on = !!(prev && cur && prev !== cur && !words(prev) && !words(cur)); O.bef.classList.toggle("on", on); O.aft.classList.toggle("on", on); if (!on) { O.bef.querySelector(".bm").innerHTML = ""; return; }
    const pv = pretty(prev); if (pv) { O.bef.querySelector(".bm").innerHTML = pv; return; }
    const a = tokens(prev), b = tokens(cur).map(o => o.t), keep = new Set(lcs(a.map(o => o.t), b).map(([x]) => x));
    O.bef.querySelector(".bm").innerHTML = a.map((o, k) => (o.sp && k ? " " : "") + (keep.has(k) ? o.t : `<span class="chg">${o.t}</span>`)).join(""); }
  const durOf = (s, i, here) => WFX_STEP_MS + (i === here ? WFX_SLIP_EXTRA_MS : 0) + (s.block && !s.text ? 600 : 0) + (s.how ? WFX_HOW_EXTRA_MS : 0);
  const durOf2 = (s, i, here) => s.viz && s.vms ? Math.max(durOf(s, i, here), s.vms + WFX_VIZ_READ_MS + (i === here ? WFX_SLIP_EXTRA_MS : 0)) : durOf(s, i, here);
  function step(i, S, here){ if (!O) return; const s = S[i], last = i === S.length - 1; O.cur = i; O.t0 = Date.now(); O.dur = durOf2(s, i, here);
    if (s.text) { setLine(s.text, { ans: last }); snd(last ? "chime" : "whoosh"); } else if (last) snd("chime");
    if (s.viz) showViz(s.viz); else if (s.block) showBlock(s.block); else if (s.how) showBlock(s.how); else if (i === 0 || (i > 0 && S[i - 1].how)) showBlock(null);
    const capSeq = O.capSeq = (O.capSeq || 0) + 1; showBefore(i, S);
    O.cap.style.opacity = 0; setTimeout(() => { if (!O || O.capSeq !== capSeq) return; O.cap.innerHTML = (O.vz ? `<span class="sn">Step ${i + 1} of ${S.length}</span>` : (i > 0 || O.bef.classList.contains("on") ? "↓ " : "")) + (s.cap || "") + (i === here ? `<span class="slip">Your slip was here</span>` : ""); O.cap.style.opacity = 1; if (i === here) snd("slip"); }, 260);
    [...O.dots.children].forEach((d, j) => d.classList.toggle("on", j <= i));
    // side card: the original problem stays put; under it, what has happened to it so far (last WFX_TRAIL steps)
    const tr = O.root.querySelector(".og .tr2"), done = S.slice(0, i + 1).map((x, j) => [x, j]).filter(([x]) => x.cap || x.text).slice(-WFX_TRAIL);
    tr.innerHTML = done.map(([x, j]) => `<div class="ogr${j === i ? " now" : ""}"><span class="a">${j === i ? "▸" : "↓"}</span><span>${x.cap || ""}${x.text && j < i ? `: <span class="m">${pretty(x.text) || x.text}</span>` : ""}</span></div>`).join("");
    requestAnimationFrame(() => tr.querySelectorAll(".ogr").forEach(r => r.classList.add("on")));
    O.side.querySelectorAll(".st").forEach((b, j) => b.style.opacity = j <= i ? 1 : 0.5); }

  // the question as asked (words), without the Rule / Formula cards and mode tags; the math line shows under it
  function qWords(p){ const d = el("div", null, String(p.q || "")); d.querySelectorAll(".fml,.nxq,.nxh,svg,table").forEach(x => x.remove());
    let t = d.textContent.replace(/\s+/g, " ").trim(); const ex = parse(p.ex || "").text; if (ex && t.endsWith(ex)) t = t.slice(0, -ex.length).replace(/[:\s]+$/, ""); return t; }
  function play(cfg){ if (O) close(); if (!document.getElementById("wfxcss")) { const s = el("style"); s.id = "wfxcss"; s.textContent = css; document.head.appendChild(s); }
    const { p, pk = {}, steps = [], here = -1 } = cfg; const S = plan(steps.length ? steps : [[p.c, "The answer"]]);
    // the last line should be the answer itself
    if (S.length && parse(p.c).text && S[S.length - 1].text !== parse(p.c).text && !S[S.length - 1].text.endsWith(parse(p.c).text)) S.push({ text: parse(p.c).text, block: null, cap: "The answer" });
    S.forEach(s => { if (s.viz) { s.vms = window.RRViz ? RRViz.ms(s.viz) : 0; if (!s.vms) s.viz = null; } }); const hasViz = S.some(s => s.viz);
    try { addHow(S, parse(p.ex || "").text, p); } catch (e) {}
    const root = el("div", hasViz ? "vzw" : ""); root.id = "wfx";
    const mine = pk.idk ? `Let's see how to get it` : `You picked <b class="pk">${(t => pretty(t) || t)(parse(pk.text).text || "?")}</b>`;
    const trap = !pk.idk && p.trap && pk.text != null && p.trap[pk.text] ? `<span class="tr">${p.trap[pk.text]}</span>` : "";
    root.innerHTML = `<div class="top"><span class="lbl">${pk.idk ? "Watch how" : "Let's fix it"}</span><button class="txtb">Text steps</button></div>
      <div class="og"><div class="h">The question</div><div class="qq">${qWords(p)}</div><div class="q">${(t => pretty(t) || t)(parse(p.ex || "").text || "")}</div><div class="tr2"></div></div>
      <div class="mis">${mine}${trap}</div><div class="bef"><span class="bl">Before</span><span class="bm"></span></div><div class="cap"></div>
      <div class="aft"><span class="bl">After</span></div><div class="stg"><span class="ms"></span></div><div class="gr"></div>
      <div class="dots">${S.map(() => "<i></i>").join("")}</div><div class="hint">Swipe ← → to skip a step</div><button class="pz"></button>
      <div class="end"><div class="rem">${p.why ? "Remember: " + p.why : ""}</div><button class="go">Got it, keep going</button><button class="rp">Watch again</button></div>
      <div class="side"><h3>Steps as text <button class="txtb cl">Close</button></h3>${S.map((s, i) => `<button class="st${i === here ? " here" : ""}"><span class="m">${steps[i] ? (window.RRMath ? RRMath.html(steps[i][0]) : steps[i][0]) : s.text}</span><small>${s.cap}${i === here ? " · your slip was here" : ""}</small></button>`).join("")}</div>`;
    document.body.appendChild(root); root.getBoundingClientRect(); root.classList.add("on");
    O = { vz: hasViz, root, q0: parse(p.ex || "").text, bef: root.querySelector(".bef"), aft: root.querySelector(".aft"), onDone: cfg.onDone, sound: cfg.sound || (() => true), ac: cfg.ac || (() => null), cap: root.querySelector(".cap"), dots: root.querySelector(".dots"), side: root.querySelector(".side") };
    stage = root.querySelector(".stg"); meas = root.querySelector(".ms"); gr = root.querySelector(".gr"); toks = [];
    const side = O.side, end = root.querySelector(".end"), mis = root.querySelector(".mis");
    root.querySelector(".top .txtb").onclick = () => side.classList.add("on"); side.querySelector(".cl").onclick = () => side.classList.remove("on");
    const pz = root.querySelector(".pz"), PAUSE_IC = `<svg viewBox="0 0 16 16"><rect x="3" y="2" width="3.5" height="12" rx="1"/><rect x="9.5" y="2" width="3.5" height="12" rx="1"/></svg>Pause`,
      PLAY_IC = `<svg viewBox="0 0 16 16"><path d="M4 2.2v11.6c0 .6.7 1 1.2.6l8.4-5.8c.4-.3.4-1 0-1.3L5.2 1.6C4.7 1.2 4 1.6 4 2.2z"/></svg>Play`;
    const setPaused = v => { O.paused = v; if (O.vzc && window.RRViz) { if (v) RRViz.pause(O.vzc); else RRViz.play(O.vzc); } root.classList.toggle("paused", v); pz.innerHTML = v ? PLAY_IC : PAUSE_IC; };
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
      timers = [setTimeout(() => step(i, S, here), 700), setTimeout(finish, 700 + durOf2(S[i], i, here))]; });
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

  window.RRWalkFx = { play, close, _parse: parse, _pos: () => toks.map(o => { const n = (/translate\(([^)]*)\)/.exec(o.e.style.transform) || [0, ""])[1].split(",").map(parseFloat); return { t: o.t, x: n[0] || 0, y: n[1] || 0 }; }), _tokens: tokens, _setLine: (t) => { setLine(t); return { h: stage.offsetHeight, fs: toks.length ? WFX_FONT_MAX * parseFloat((toks[0].e.style.transform.match(/scale\(([\d.]+)/) || [0, 1])[1]) : 0, n: toks.length }; }, WFX_STEP_MS };
})();
