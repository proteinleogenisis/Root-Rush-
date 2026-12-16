// Step buttons (Dec 15, student: "a selection of steps... if I click X method it does it for me, then I click opposite of
// each number, and I get the answer, so I don't need paper"). window.RRSteps.mount(host, p, opts) puts buttons under a
// Finals question. He decides WHICH step comes next; the app does the arithmetic. Every step, line and picture comes from
// the question's own walkthrough (p.walk), so the work always matches the teacher's method in fin/SHEET.md.
// A wrong step costs nothing. Add a rule here whenever a generator in fin/s1-s3.js gets a new caption (tests: node fin/check-steps.mjs).
(function () {
  "use strict";
  const STP_PIC_SPEED = 2;      // pictures play this many times faster than in the wrong-answer walkthrough
  const STP_GLUE_MS = 450;      // pause between lines when one tap writes several lines
  const STP_HINT_AFTER = 2;     // wrong taps in a row before the right button lights up
  const STP_MAX_WRONG = 2;      // how many steps that are not needed sit among the buttons
  const STP_TRAIL = 2;          // earlier lines kept on screen

  const ADD = "Add to both sides", SUB = "Subtract from both sides", DIV = "Divide both sides", MUL = "Multiply both sides";
  const FLIP = { [ADD]: SUB, [SUB]: ADD, [DIV]: MUL, [MUL]: DIV };
  const X = "X method", OPP = "Opposite of each number", ZERO = "Make one side 0", GCF = "Take out the GCF", SQRT = "Square root both sides";
  const PAIRS = "Take pairs out of the root", NEG = "Flip it (negative exponent)", FL2 = "Flip the signs in bracket 2", SPLIT = "Split the middle term";
  const FRONT = "Read the number in front", INSIDE = "Read the number inside", END = "Read the number at the end", TOG = "Put it together", NUM = "Work out the number";
  const EVERY = "Multiply every term", EACH = "Multiply each part", GRP = "Add each group", I2 = "Change i² to −1", ONE = "Multiply under one root", OUT1 = "Take one out of the root", EQF = "Find equal factors";
  const PM = "Root both sides, with ±", NOPM = "Root both sides", XPART = "Change the x part", VERT = "x = −b ÷ 2a";
  // [caption pattern, button, only these sheet problems]. Button 1 = written by the tap before it; 2 = same, and its picture is the one to show.
  const BOTH = [[/^Add .* both sides/, ADD], [/^Subtract .* both sides/, SUB], [/^Divide both sides/, DIV], [/^Multiply both sides/, MUL]];
  const RULES = {
    fvert: [[/^Read a and b/, "Read a and b"], [/^Put a and b/, VERT], [/^Work out the bottom/, 2], [/^Put x = /, "Plug x in to get y"], [/^Work out each piece/, 2],
      [/line through the vertex/, "Write the vertex and axis"], [/^Flip the sign inside/, "Flip the sign inside, keep the end"], [/^The vertex is/, "Write the vertex"], [/^The axis is/, "Draw the line through it"]],
    ftrans: [[/in front stretches|^Minus flips it; the size|minus in front flips/, FRONT], [/^Vertex: flip/, "Find the vertex"], [/^Inside, the move/, INSIDE], [/^Positive a opens/, "Up or down?"],
      [/number at the end moves/, END], [/^Put the moves/, TOG], [/^Domain: x/, "Find the domain"], [/^Range: y/, "Find the range"], [/^Domain and range/, 1],
      [/^Reflect over/, "Put a minus in front"], [/^Stretch by/, "Multiply by the stretch number"], [/^(Left|Right) .*replace x/, XPART], [/^(Up|Down) .*at the end/, "Add or subtract at the end"],
      [/^Multiply .* by each part/, 1], [/^(Add|Combine) the plain numbers/, "Combine the plain numbers"], [/^Write it as g/, 1], [/^Write out f/, "Write f(x), then the shift"],
      [/^Write f\(x\) in brackets/, "Put f(x) in brackets"], [/^Multiply every term/, EVERY]],
    ffac: [[/^Two numbers/, X], [/^Each number goes/, "Put them in brackets"], [/^Multiply a and c/, "Multiply a · c"], [/^Split the middle/, SPLIT], [/^Take out what each/, "Take out what each pair shares"],
      [/^The shared bracket/, "Write the two brackets"], [/^Find what is squared/, "Find the two squares"], [/^Plus in one/, "One plus, one minus"], [/^Pull out the biggest/, GCF],
      [/^Divide each term/, 1], [/^Write the GCF/, 1], [/^Check what is left|is a square minus a square$/, "Can it factor more?"]],
    fqsol: [[/both sides$/, ZERO, [13]], [/^Two numbers/, X], [/^Each number goes/, OPP], [/^One of the brackets/, 2], [/^Solve each one/, 1], [/^Multiply a and c/, "Multiply a · c"], [/^Split the middle/, SPLIT],
      [/^Take out what each/, "Take out what each pair shares"], [/^Each bracket can/, "Set each bracket to 0"], [/^Solve each:/, "Solve each one"], [/^Square root both/, SQRT], [/, because /, 1], ...BOTH],
    fzero: [[/^A crossing|^Every zero is/, "Look at the crossings"], [/^A bounce|^No bounce/, "Look for a bounce"], [/^Bounce means/, "Is anything repeated?"], [/^Pull out the GCF/, GCF],
      [/^Two numbers/, X], [/^Each number goes/, OPP], [/^Set each factor/, 2], [/so 0 is repeated|so none repeat/, "Does a zero repeat?"]],
    fcpx: [[/^Pull the minus/, "Pull out i"], [/pair under the root|^Pairs come out/, PAIRS], [/^Put the number in front/, 1], [/^Multiply the numbers in front/, "Multiply the numbers in front"],
      [/^Minus flips every/, FL2], [/^Plain numbers together/, "Group plain and i"], [/^Add each group/, GRP]],
    fcmul: [[/^Multiply (the number in front|each part) by each/, EACH], [/^i² is/, I2], [/^Put the plain number/, 1], [/^A square means/, "Write the bracket twice"], [/^Plain numbers together/, "Group plain and i"], [/^Add each group/, GRP]],
    fdisc: [[/^Move everything/, ZERO], [/^Put a, b and c/, "Plug into b² − 4ac"], [/^Work out the square/, 2], [/^(Positive|Zero|Negative):/, "Is it +, 0 or −?"]],
    fqf: [[/^Move everything/, ZERO], [/^Put a, b and c/, "Plug into the formula"], [/^Work out the root's/, "Work out under the root"], [/^Take the square root/, "Take the square root"], [/^Do the plus|^Plus .* one answer/, "Do the plus, then the minus"]],
    fpev: [[/^Put .* every x/, "Plug in for x"], [/^Do the powers/, "Do the powers"], [/^Multiply each term/, "Multiply each term"], [/^Add from left/, "Add it all up"]],
    fend: [[/^Write the powers/, "Put powers in order"], [/biggest power/i, "Find the biggest power"], [/^That number is/, FRONT], [/^(Odd|Even) degree/, "Odd or even?"], [/^(Positive|Negative) coefficient/, "Plus or minus in front?"],
      [/^Put it together/, TOG], [/^Read the left end/, "Read both ends"]],
    fpops: [[/^Minus flips every/, FL2], [/^Multiply every term/, EVERY], [/^Group the terms/, "Group like terms"], [/^Add each group/, GRP]],
    froot: [[/^Find .* equal factors|^An odd number of minus/, EQF], [/factors under the|^One .* comes out of the root/, OUT1], [/^Take the .* root first$|^Bottom number/, "Do the root (bottom number)"],
      [/^Then raise|^Top number/, "Do the power (top number)"], [/^Root first, then|^Put .* under the/, 1], [/^Negative exponent: flip/, NEG], [/root of both sides; add ±/, PM], [/root of both sides$/, NOPM],
      [/^Calculator/, "Type it in the calculator"], [/one comes out of the root$/, 1], [/^Split into/, "Split + and −, then solve"], ...BOTH],
    fprop: [[/add the exponents$/, "Combine the exponents"], [/one step at a time$|^Work out .* first$/, NUM], [/subtract the exponents/, "Subtract the exponents"], [/^Negative exponent/, NEG], [/so it stays on top$/, 1],
      [/^The power .* goes on/, "Power on number and letter"], [/^Put .* under the/, 1], [/^Multiply the numbers under/, ONE], [/^Break .* into small factors|^Write the number and letters|^Break the number/, "Break into factors"],
      [/^Find .* equal factors/, EQF], [/pair escapes the root/i, PAIRS], [/^Each pair of/, 1], [/^(A|Each) group of . equal factors/, "Take groups of 3 out"], [/^Each group of/, 1], [/one comes out of the root$/, OUT1], [/^Put the pieces/, TOG]],
    frad: [[/^Cube .* first/, "Cube both sides"], [/^Cube both/, 2], [/^Square both/, "Square both sides"], [/^(Add|Subtract) \d*x (to|from) both/, "Move the x terms together", [65]], [/from both sides$|to both sides$/, ZERO, [67]],
      [/^Check/, "Check the answer"], [/^Raise both/, "Raise to the flipped power"], [/^Square root of/, 2], [/^Multiply \(x/, "Multiply out the bracket"], [/^Two numbers/, X], [/^Set each bracket/, OPP], ...BOTH],
    finv: [[/^Swap/, "Swap x and y"], [/^Square root both/, SQRT], [/^Raise both/, "Raise to the power"], [/root of both sides$/, NOPM], [/^Rename y/, "Write f⁻¹(x)"], [/^Multiply the .* into/, 1], [/^Same as|^It differs/, "Compare with g(x)"], ...BOTH]
  };
  // Steps that do not help on that problem: classic slips first. Never a step that would really get the answer.
  const WRONG = { 1: [VERT, SQRT], 2: [VERT, SQRT], 3: ["Swap x and y", X], 4: ["Swap x and y", X], 5: [VERT, SQRT], 6: [VERT, SQRT], 7: ["Swap x and y", SQRT], 8: ["Keep the sign inside", X],
    9: ["One plus, one minus", SQRT], 10: ["Put them in brackets", SQRT], 11: [SPLIT, SQRT], 12: [X, SPLIT], 13: [SPLIT, SQRT], 14: [OPP, SQRT], 15: [SPLIT], 16: [X],
    17: ["Square it", I2], 18: ["Square it", I2], 19: ["Square it", I2], 20: ["Square it", I2], 21: [EACH, I2], 22: [FL2, I2], 23: [FL2, "Pull out i"], 24: ["Square each part", FL2], 25: ["Square each part", FL2],
    26: [SQRT, "Swap x and y"], 27: [SQRT, "Swap x and y"], 28: [SQRT, "Swap x and y"], 29: ["Square both sides", "Swap x and y"], 30: ["Square both sides", "Swap x and y"],
    31: [X, "Read the last number"], 32: [X, "Read the last number"], 33: ["Set it equal to 0", GCF], 34: ["Set it equal to 0", GCF], 35: [FL2, EVERY], 36: ["Flip the signs in bracket 1", EVERY], 37: [FL2, GCF],
    45: [X, "Read the y-intercept"], 46: [SQRT, SPLIT], 47: [EVERY, XPART], 48: [XPART, "Add or subtract at the end"],
    49: ["Divide a by n", "Multiply a by n"], 50: ["Divide a by n", "Multiply a by n"], 51: ["Multiply by the fraction", NEG], 52: ["Multiply by the fraction", "Make the answer negative"], 53: [PM], 54: [PM], 55: [NOPM, "Divide by the power"],
    56: ["Add the bases", NEG], 57: ["Add the exponents", "Divide the bases"], 58: ["Flip the number too", "Make the answer negative"], 59: ["Power on the letter only", "Make the answer negative"], 60: ["Add under one root", "Square both"],
    61: ["Add under one root", "Multiply the root numbers"], 62: ["Add under one root", "Take groups of 3 out"], 63: ["Add under one root", PAIRS],
    64: ["Square both sides"], 65: ["Cube both sides"], 66: ["Square both sides"], 67: ["Cube both sides", SPLIT], 68: ["Put 1 over it"], 69: ["Put 1 over it"], 70: ["Put 1 over it"] };
  // These do not depend on each other, so any order is fine.
  const FREE = new Set([FRONT, INSIDE, END, "Find the vertex", "Up or down?", "Find the domain", "Find the range", "Look at the crossings", "Look for a bounce"]);

  const plain = h => String(h == null ? "" : h).replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
  // The question's steps as taps: [{label, lines:[[math, caption]], viz}], or null if a caption has no rule.
  function plan(p) {
    const R = p && RULES[p.key]; if (!R || !p._n || !(p.walk || []).length) return null; const out = [];
    for (const s of p.walk.slice(1)) {
      const r = R.find(r => r[0].test(s[1]) && (!r[2] || r[2].includes(p._n))); if (!r) return null;
      if (typeof r[1] === "number") { const g = out[out.length - 1]; if (!g) return null; g.lines.push(s); if (r[1] === 2 && s[2] || !g.viz) g.viz = s[2] || g.viz; }
      else out.push({ label: r[1], lines: [s], viz: s[2] || null });
    }
    return out.length ? out : null;
  }
  function buttons(p, moves, rnd) {
    const need = [...new Set(moves.map(m => m.label))], no = [];
    need.forEach(l => { if (FLIP[l] && !need.includes(FLIP[l]) && no.length < 1) no.push(FLIP[l]); });
    (WRONG[p._n] || []).forEach(l => { if (no.length < STP_MAX_WRONG && !need.includes(l) && !no.includes(l)) no.push(l); });
    const a = need.concat(no); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor((rnd || Math.random)() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a;
  }

  const CSS = `.stp{margin:10px 0 2px}.stp-h{display:flex;justify-content:space-between;align-items:center;font-size:13px;color:var(--mute);margin-bottom:7px;min-height:32px;gap:8px}
.stp-h button{font-size:13px;padding:5px 10px;flex:none}.stp-m.bad{color:var(--bad);font-weight:600}.stp-m.good{color:var(--good);font-weight:700}
.stp-b{display:grid;grid-template-columns:1fr 1fr;gap:6px}.stp-b button{font-size:14px;line-height:1.15;font-weight:600;padding:5px 8px;min-height:44px;border-radius:12px;background:var(--bg);border:1px solid var(--line);color:var(--ink)}
.stp-b button.used{opacity:.35}.stp-b button.not{animation:stpno .3s;border-color:var(--bad);color:var(--bad)}.stp-b button.hint{border-color:var(--root);box-shadow:0 0 0 2px var(--root)}
@keyframes stpno{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}@keyframes stpin{from{opacity:0;transform:translateY(8px)}}
.stp-b button:last-child:nth-child(odd){grid-column:1/-1}.stp-w{margin-top:8px}.stp-w:empty{display:none}body.stepping .race,body.stepping #vs,body.stepping .calc-fab,body.stepping #qm{display:none}body.stepping .hud .stat{padding-top:5px;padding-bottom:5px}body.plugged .fml,body.stepping .fml:not(:has(.mf)){display:none}body.stepping .ex{padding:8px 6px}.stp-l{text-align:center;font-size:15px;color:var(--mute);padding:2px 4px;white-space:nowrap}.stp-l.now{font-size:22px;color:var(--ink);font-weight:600;padding:6px 4px;animation:stpin .35s}.stp-l.end{color:var(--good)}
.stp-l.wrap{white-space:normal;text-wrap:balance}.stp-c{text-align:center;font-size:13px;color:var(--mute);margin-bottom:2px}
.stp-v{height:165px;margin-top:2px;display:flex;justify-content:center;align-items:center}.stp-v:empty{display:none}.stp-v svg{width:100%;height:100%;max-height:165px}
#opts.stp-off{display:none}@media (max-height:740px){.stp-v,.stp-v svg{height:150px;max-height:150px}.stp-b button{font-size:13px;min-height:40px;padding:4px 8px}}
@media (prefers-reduced-motion:reduce){.stp-l.now,.stp-b button.not{animation:none}}`;
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  let cur = null;
  function clear() { if (!cur) return; cur.dead = true; cur.ts.forEach(clearTimeout); if (window.RRViz) RRViz.clear(cur.v); cur.v.remove(); document.body.classList.remove("stepping", "plugged"); cur.host.innerHTML = ""; cur.opts.classList.remove("stp-off"); cur = null; }
  // o: {opts: the answer list, can(): taps allowed, beep(f), start: question line}
  function mount(host, p, o) {
    clear(); const todo = plan(p); if (!todo) return false;
    if (!document.getElementById("stpCss")) { const s = el("style", "", CSS); s.id = "stpCss"; document.head.appendChild(s); }
    const S = cur = { host, opts: o.opts, ts: [], todo, log: [], miss: 0, busy: false, dead: false, moved: false, v: el("div", "stp-v") };
    const box = el("div", "stp"), w = el("div", "stp-w"), hd = el("div", "stp-h"), msg = el("span", "stp-m", "Tap a step. The app does the math."), tg = el("button", "small hidden", "Show answers"), bs = el("div", "stp-b");
    hd.append(msg, tg); box.append(hd, bs, w, S.v); host.appendChild(box);
    const say = (t, c) => { msg.textContent = t; msg.className = "stp-m " + (c || ""); };
    const show = on => { o.opts.classList.toggle("stp-off", !on); tg.textContent = on ? "Hide answers" : "Show answers"; };
    tg.onclick = () => show(o.opts.classList.contains("stp-off"));
    if (plain(p.walk[0][0]) !== plain(p.ex)) S.log.push(p.walk[0]);
    const fit = e => { let f = parseFloat(getComputedStyle(e).fontSize); while (e.scrollWidth > e.clientWidth + 1 && f > 14) e.style.fontSize = (--f) + "px"; if (e.scrollWidth > e.clientWidth + 1) { e.classList.add("wrap"); while (e.scrollWidth > e.clientWidth + 1 && f > 9) e.style.fontSize = (--f) + "px"; } };
    const draw = () => { w.innerHTML = ""; S.log.slice(-(S.log.slice(-3).some(s => window.RRMath && (RRMath.parse(s[0]) || []).some(u => u.n)) ? 1 : STP_TRAIL) - 1).forEach((s, i, A) => { const last = i === A.length - 1; const e = el("div", "stp-l mono" + (last ? " now" + (S.todo.length || S.busy ? "" : " end") : ""), window.RRMath ? RRMath.html(s[0]) : s[0]);
      if (last) w.appendChild(el("div", "stp-c", s[1])); w.appendChild(e); fit(e); }); };
    const pic = z => { if (!window.RRViz) return; RRViz.clear(S.v); S.v.innerHTML = ""; if (!z) return; const r = RRViz.render(S.v, z, {}); if (!r) { S.v.innerHTML = ""; return; } S.v.getAnimations({ subtree: true }).forEach(a => { a.playbackRate = STP_PIC_SPEED; }); };
    const right = () => S.todo[0] && S.todo[0].label;
    const tap = (label, b) => {
      if (S.dead || S.busy || !S.todo.length || (o.can && !o.can())) return;
      let i = S.todo.findIndex(m => m.label === label); const free = i > 0 && S.todo.slice(0, i + 1).every(m => FREE.has(m.label));
      if (i !== 0 && !free) { S.miss++; b.classList.remove("not"); void b.offsetWidth; b.classList.add("not"); S.ts.push(setTimeout(() => b.classList.remove("not"), 700));
        say(i > 0 ? "Not yet. Another step comes first." : b.classList.contains("used") ? "Already done." : "Not needed on this one.", "bad"); if (o.beep) o.beep(190);
        if (S.miss >= STP_HINT_AFTER) [...bs.children].forEach(x => x.classList.toggle("hint", x.textContent === right())); return; }
      S.miss = 0; const m = S.todo.splice(i, 1)[0]; [...bs.children].forEach(x => { x.classList.remove("hint", "not"); if (x === b && !S.todo.some(t => t.label === label)) x.classList.add("used"); });
      if (!S.moved) { S.moved = true; document.body.classList.add("stepping"); tg.classList.remove("hidden"); show(false); }
      if (/^Plug into|^x = −b/.test(label)) document.body.classList.add("plugged"); S.busy = true; say("Which step is next?"); const viz = i > 0 || S.swapped ? (S.swapped = true, m.viz && m.viz.from && m.viz.from !== 1 ? null : m.viz) : m.viz; pic(viz);
      let k = 0; const line = () => { if (S.dead) return; S.log.push(m.lines[k++]); if (k >= m.lines.length) S.busy = false; draw(); if (o.beep) o.beep(520 + S.log.length * 45);
        if (S.busy) S.ts.push(setTimeout(line, STP_GLUE_MS)); else if (!S.todo.length) { say("Done. Tap your answer.", "good"); bs.style.display = "none"; o.opts.after(S.v); tg.classList.add("hidden"); show(true); } };
      line();
    };
    buttons(p, todo).forEach(l => { const b = el("button", "", l); b.type = "button"; b.onclick = () => tap(l, b); bs.appendChild(b); });
    return true;
  }
  // once answered, the work stays but the buttons go
  function lock() { if (!cur) return; cur.dead = true; cur.ts.forEach(clearTimeout); cur.opts.classList.remove("stp-off"); cur.host.querySelectorAll(".stp-b,.stp-h").forEach(e => e.remove()); }
  const api = { mount, lock, clear, plan, buttons, RULES, WRONG, next: () => cur && cur.todo[0] && cur.todo[0].label };
  if (typeof window !== "undefined") window.RRSteps = api; if (typeof module !== "undefined") module.exports = api;
})();
