(function(){
  // Unit D: polynomials (evaluate, degree and end behavior, add/subtract/multiply, divide).
  // All helpers are prefixed fd_. Plain ES2019, no globals except window.RRFin.
  const fd_r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const fd_pick = (a) => a[Math.floor(Math.random() * a.length)];
  const fd_sh = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = fd_r(0, i); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const fd_nz = (a, b) => { let v = 0; while (!v) v = fd_r(a, b); return v; };
  const fd_n = (n) => (n < 0 ? "−" : "") + Math.abs(n);
  const FD_SUP = ["", "", "²", "³", "⁴", "⁵"];
  const fd_xp = (d) => d === 0 ? "" : d === 1 ? "x" : "x" + (d <= 5 ? FD_SUP[d] : "<sup>" + d + "</sup>");
  const FD_FR = [[1 / 3, "⅓", "1/3"], [2 / 3, "⅔", "2/3"], [1 / 2, "½", "1/2"], [1 / 4, "¼", "1/4"], [3 / 4, "¾", "3/4"]];
  const FD_NAMES = ["constant", "linear", "quadratic", "cubic", "quartic", "quintic"];
  const FD_EM = " ";

  // ---- term lists: [{d, v, s?, a?}] ; s = display of |v| (fractions, radicals), a = answer text of |v|
  function fd_body(t) { const a = Math.abs(t.v); const c = (!t.s && a === 1 && t.d >= 1) ? "" : (t.s ? t.s : "" + a); return c + fd_xp(t.d); }
  function fd_tl(T) { if (!T.length) return "0"; return T.map((t, i) => i === 0 ? (t.v < 0 ? "−" : "") + fd_body(t) : (t.v < 0 ? " − " : " + ") + fd_body(t)).join(""); }
  function fd_ca(arr) { const T = []; for (let d = arr.length - 1; d >= 0; d--) if (arr[d]) T.push({ d, v: arr[d] }); return T; }
  const fd_pa = (arr) => fd_tl(fd_ca(arr));
  function fd_ev(arr, x) { let s = 0; for (let d = arr.length - 1; d >= 0; d--) s = s * x + arr[d]; return s; }
  function fd_pmul(A, B) { const R = new Array(A.length + B.length - 1).fill(0); for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) R[i + j] += A[i] * B[j]; return R; }
  const fd_pad = (a, n) => { const r = a.slice(); while (r.length < n) r.push(0); return r; };
  const fd_jn = (items) => items.map((it, i) => i === 0 ? (it.neg ? "−" : "") + it.body : (it.neg ? " − " : " + ") + it.body).join("");
  const fd_neg = (T) => T.map(t => Object.assign({}, t, { v: -t.v }));
  function fd_fin(right, cands, fbf) {
    const seen = new Set([right]); const w = [];
    for (const s of fd_sh(cands)) { if (s != null && s !== "" && s !== "0" && !seen.has(s)) { seen.add(s); w.push(s); if (w.length === 3) break; } }
    let fb = 0;
    for (let k = 1; w.length < 3 && k < 60; k++) { const s = fbf(k); if (!seen.has(s)) { seen.add(s); w.push(s); fb++; } }
    return { w, fb };
  }
  function fd_scramble(T) {
    if (T.length < 2) return T.slice();
    for (let n = 0; n < 60; n++) { const S = fd_sh(T); if (S[0].d !== T[0].d && (T.length < 3 || fd_tl(S) !== fd_tl(T))) return S; }
    return T.slice(1).concat([T[0]]);
  }
  const fd_endStr = (L, R) => "As x → −∞, f(x) → " + L + "; as x → +∞, f(x) → " + R;
  function fd_endLR(deg, pos) { const R = pos ? "+∞" : "−∞"; const L = (deg % 2 === 0) ? R : (pos ? "−∞" : "+∞"); return [L, R]; }

  // =====================================================================
  // Skill 1: evaluate polynomials
  // =====================================================================
  function fd_evLines(arr, x) {
    const T = fd_ca(arr); const xs = x < 0 ? "(" + fd_n(x) + ")" : "" + x; const pr = "(" + fd_n(x) + ")";
    const l1 = [], l2 = [], l3 = []; let tot = 0;
    T.forEach(t => {
      const a = Math.abs(t.v); const v = Math.pow(x, t.d); const P = t.v * v; tot += P;
      let b1, b2;
      if (t.d === 0) { b1 = "" + a; b2 = "" + a; }
      else if (a === 1) { b1 = t.d === 1 ? xs : xs + FD_SUP[t.d]; b2 = v < 0 ? "(" + fd_n(v) + ")" : "" + v; }
      else { b1 = a + pr + (t.d === 1 ? "" : FD_SUP[t.d]); b2 = a + "(" + fd_n(v) + ")"; }
      l1.push({ neg: t.v < 0, body: b1 }); l2.push({ neg: t.v < 0, body: b2 }); l3.push({ neg: P < 0, body: "" + Math.abs(P) });
    });
    return { l1: fd_jn(l1), l2: fd_jn(l2), l3: fd_jn(l3), tot };
  }
  function fd_genEv(tier) {
    let arr, x;
    // Light arithmetic: degree <= 3, coefficients within +-5, x within +-3, value at most FD_EV_MAX.
    const FD_EV_MAX = 30;
    for (let tries = 0; tries < 400; tries++) {
      if (tier === 0) { arr = [fd_nz(-5, 5), fd_nz(-4, 4), fd_r(1, 3)]; x = fd_r(1, 2); }
      else if (tier === 1) {
        do { arr = [fd_nz(-5, 5), Math.random() < 0.8 ? fd_nz(-4, 4) : 0, Math.random() < 0.5 ? fd_nz(-3, 3) : 0, fd_nz(1, 2) * (Math.random() < 0.3 ? -1 : 1)]; } while (arr.filter(Boolean).length < 3);
        x = -fd_r(1, 2);
      } else {
        arr = [fd_nz(-5, 5), fd_nz(-5, 5), Math.random() < 0.5 ? 0 : fd_nz(-3, 3), fd_nz(1, 3) * (Math.random() < 0.5 ? -1 : 1)];
        x = fd_pick([-3, -2, -2, -1]);
      }
      if (Math.abs(fd_ev(arr, x)) <= FD_EV_MAX && fd_ca(arr).every(t => Math.abs(t.v * Math.pow(x, t.d)) <= FD_EV_MAX)) break;
    }
    const right = fd_ev(arr, x); const c = fd_n(right);
    const T = fd_ca(arr); const ax = Math.abs(x); const cands = [];
    const sum = (f) => T.reduce((s, t) => s + f(t), 0);
    if (x < 0) {
      cands.push(sum(t => t.v * ((t.d % 2 === 0 && t.d >= 2) ? -Math.pow(ax, t.d) : Math.pow(x, t.d))));
      cands.push(sum(t => t.v * ((t.d % 2 === 1) ? Math.pow(ax, t.d) : Math.pow(x, t.d))));
      cands.push(fd_ev(arr, -x));
    }
    T.forEach(t => {
      if (t.d >= 2) cands.push(right - t.v * Math.pow(x, t.d) + (t.v + Math.pow(x, t.d)));
      if (t.d === 0) cands.push(right - t.v); else if (t.d === T[0].d) cands.push(right - t.v * Math.pow(x, t.d));
    });
    const lead = T[0]; if (lead.d >= 2 && Math.abs(lead.v) !== 1) cands.push(right - lead.v * Math.pow(x, lead.d) + Math.pow(lead.v * x, lead.d));
    if (arr[0]) cands.push(right - 2 * arr[0]);
    const f = fd_fin(c, cands.map(fd_n), (k) => fd_n(right + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.abs(x) + 1)));
    const L = fd_evLines(arr, x);
    const nm = "f(" + fd_n(x) + ")";
    return {
      q: "Evaluate f(x) for x = " + fd_n(x), ex: "f(x) = " + fd_pa(arr), c, w: f.w, _fb: f.fb, _st: "ev",
      why: "Substitute, do each power first, then multiply and add: " + c + ".",
      walk: [[nm + " = " + L.l1, "Substitute, with parentheses"], ["= " + L.l2, "Do each power first"], ["= " + L.l3, "Multiply each term"], ["= " + c, "Add and subtract"]]
    };
  }

  // =====================================================================
  // Skill 2: degree and end behavior
  // =====================================================================
  function fd_fendPoly(deg, o) {
    const pool = []; for (let d = deg - 1; d >= 0; d--) pool.push(d);
    const nlow = Math.min(pool.length, o.nlow);
    let chosen;
    if (o.rad) chosen = [0].concat(fd_sh(pool.filter(d => d !== 0)).slice(0, Math.max(0, nlow - 1)));
    else chosen = fd_sh(pool).slice(0, nlow);
    chosen.sort((a, b) => b - a);
    let lv = fd_r(1, o.maxLead); if (o.neg && Math.random() < 0.5) lv = -lv;
    let lt = { d: deg, v: lv };
    if (o.frac) { const f = fd_pick(FD_FR); lt = { d: deg, v: (o.neg && Math.random() < 0.5 ? -1 : 1) * f[0], s: f[1], a: f[2] }; }
    const T = [lt];
    chosen.forEach(d => {
      let t = { d, v: fd_nz(1, 9) * (Math.random() < 0.5 ? -1 : 1) };
      if (o.rad && d === 0) { const k = fd_pick([2, 3, 5, 6, 7]); t = { d: 0, v: (Math.random() < 0.3 ? -1 : 1) * Math.sqrt(k), s: "√" + k, a: "√" + k }; }
      T.push(t);
    });
    return T;
  }
  const fd_cans = (t) => (t.v < 0 ? "−" : "") + (t.a ? t.a : "" + Math.abs(t.v));
  function fd_genEnd(tier) {
    const st = tier === 0 ? fd_pick(["deg", "type"]) : tier === 1 ? fd_pick(["std", "deg", "type", "lead", "deg"]) : fd_pick(["end", "end", "end", "lead", "deg", "type"]);
    let deg, o;
    if (tier === 0) { deg = fd_pick([2, 3]); o = { nlow: fd_r(1, 2), maxLead: 4, neg: false }; }
    else if (tier === 1) { deg = fd_pick([3, 4]); o = { nlow: fd_r(2, 3), maxLead: 5, neg: Math.random() < 0.3 }; }
    else { deg = fd_pick([3, 4, 5]); o = { nlow: fd_r(2, 3), maxLead: 6, neg: Math.random() < 0.65, frac: Math.random() < 0.35, rad: Math.random() < 0.25 }; }
    const std = fd_fendPoly(deg, o);
    const given = tier === 0 ? std.slice() : fd_scramble(std);
    const gs = fd_tl(given), ss = fd_tl(std);
    const lead = std[0]; const pos = lead.v > 0; const first = given[0];
    const exs = "f(x) = " + gs;
    const orderStep = tier === 0 ? null : ["f(x) = " + ss, "Biggest exponent first"];
    const exps = given.map(t => t.d).join(", ");
    let q, c, cands, fbf, words = 0, walk, why;
    const nameOf = (d) => FD_NAMES[d];
    const leadAns = fd_cans(lead);
    if (st === "std") {
      q = "Write f(x) in standard form. What is the first term?";
      c = fd_tl([lead]);
      cands = [fd_tl([first]), fd_tl([{ d: lead.d, v: -lead.v, s: lead.s }]), fd_tl([std[std.length - 1]]), fd_tl([std[1]]), fd_tl([std.reduce((m, t) => Math.abs(t.v) > Math.abs(m.v) ? t : m, std[0])])];
      fbf = (k) => fd_tl([{ d: lead.d, v: lead.v > 0 ? lead.v + k : lead.v - k }]);
      why = "Standard form lists the biggest exponent first, so it starts with " + c + ".";
      walk = [["f(x) = " + gs, "The terms are out of order"], ["Exponents: " + exps, "List each exponent"], ["f(x) = " + ss, "Write the biggest exponent first"], ["First term: " + c, "That is the leading term"]];
    } else if (st === "deg") {
      q = "What is the degree of f(x)?"; c = "" + deg;
      cands = ["" + first.d, "" + given.length, "" + (deg + 1), "" + (deg - 1), "" + (deg + 2), "" + Math.abs(lead.v | 0)];
      fbf = (k) => "" + (deg + k + 2);
      why = "The degree is the biggest exponent, which is " + deg + ".";
      walk = [["f(x) = " + gs, "Look at every term"], ["Exponents: " + exps, "A plain number has exponent 0"], ["Degree = " + deg, "The degree is the biggest exponent"]];
    } else if (st === "type") {
      q = "What type of polynomial is f(x)?"; c = nameOf(deg); words = 1;
      cands = [nameOf(first.d), given.length <= 5 ? nameOf(given.length) : null, nameOf(deg - 1), deg + 1 <= 5 ? nameOf(deg + 1) : null, deg >= 2 ? nameOf(deg - 2) : null];
      fbf = (k) => nameOf(Math.max(0, deg - 1 - k)) + "s";
      why = "The biggest exponent is " + deg + ", so it is a " + c + ".";
      walk = [["f(x) = " + gs, "Look at every term"], ["Degree = " + deg, "The degree is the biggest exponent"], ["Degree " + deg + " is a " + c, "Match the degree to its name"]];
    } else if (st === "lead") {
      q = "What is the leading coefficient of f(x)?"; c = leadAns;
      const sec = std[1], lastT = std[std.length - 1];
      cands = [fd_cans(first), fd_cans({ d: 0, v: -lead.v, a: lead.a }), fd_cans(sec), fd_cans(lastT), "" + deg, "" + given.length];
      fbf = (k) => "" + (Math.round(Math.abs(lead.v)) + k + 1);
      why = "In standard form the first term is " + fd_tl([lead]) + ", so the leading coefficient is " + c + ".";
      walk = [["f(x) = " + gs, "Find the biggest exponent"], ["f(x) = " + ss, "Write it first"], ["Leading term: " + fd_tl([lead]), "The first term in standard form"], ["Leading coefficient = " + c, "The number in front of it"]];
    } else {
      q = "Describe the end behavior of f(x)."; words = 1;
      const LR = fd_endLR(deg, pos); c = fd_endStr(LR[0], LR[1]);
      const all = []; ["+∞", "−∞"].forEach(L => ["+∞", "−∞"].forEach(R => all.push(fd_endStr(L, R))));
      cands = all; fbf = (k) => c + " " + k;
      why = "Degree " + deg + " is " + (deg % 2 ? "odd" : "even") + " and the leading coefficient is " + (pos ? "positive" : "negative") + ".";
      walk = [["Leading term: " + fd_tl([lead]), "The biggest exponent decides the ends"], ["Degree " + deg + " is " + (deg % 2 ? "odd" : "even"), deg % 2 ? "Odd: the ends go opposite ways" : "Even: both ends match"], ["Leading coefficient " + (pos ? "" : "−") + (lead.a ? lead.a : Math.abs(lead.v)) + " is " + (pos ? "positive" : "negative"), pos ? "Positive: the right end goes up" : "Negative: the right end goes down"], [c, "Read off both ends"]];
    }
    if (orderStep && st !== "std" && st !== "lead") { /* order is shown only where it helps */ }
    const f = fd_fin(c, cands, fbf);
    return { q, ex: exs, c, w: f.w, words, why, walk, _fb: f.fb, _st: st };
  }

  // =====================================================================
  // Skill 3: add, subtract, multiply polynomials
  // =====================================================================
  function fd_rpoly(deg, n, lo, hi) {
    const a = new Array(deg + 1).fill(0);
    const ds = [deg].concat(fd_sh(Array.from({ length: deg }, (_, i) => i)).slice(0, Math.min(n - 1, deg)));
    ds.forEach(d => { a[d] = fd_nz(lo, hi); });
    return a;
  }
  const fd_isZero = (a) => !a.some(Boolean);
  function fd_genOps(tier) {
    const kind = tier === 0 ? "add" : tier === 1 ? (Math.random() < 0.75 ? "sub" : "add") : fd_pick(["mul", "mul", "add", "sub"]);
    let A, B, R, dispA, dispB;
    for (let tries = 0; tries < 200; tries++) {
      if (kind === "mul") {
        A = [fd_nz(-4, 4), fd_r(1, 3)]; { const bd = fd_pick([1, 2, 2]); B = fd_rpoly(bd, bd + 1, -4, 4); } R = fd_pmul(A, B);
      } else {
        const deg = tier === 0 ? 2 : tier === 1 ? 3 : fd_pick([3, 4]);
        const na = tier === 0 ? fd_r(2, 3) : tier === 1 ? fd_r(3, 4) : 4;
        const nb = tier === 0 ? fd_r(2, 3) : tier === 1 ? fd_r(3, 4) : fd_r(3, 4);
        A = fd_rpoly(deg, na, -9, 9); B = fd_rpoly(deg - (tier === 2 && Math.random() < 0.3 ? 1 : 0), nb, -9, 9);
        R = A.map((v, i) => v + (kind === "add" ? 1 : -1) * (B[i] || 0)); if (B.length > A.length) continue;
        while (R.length && R[R.length - 1] === 0) R.pop();
      }
      if (!fd_isZero(R) && R.filter(Boolean).length >= 2) break;
    }
    const sc = tier >= 1 && kind !== "mul";
    const tlA = sc ? fd_scramble(fd_ca(A)) : fd_ca(A), tlB = sc ? fd_scramble(fd_ca(B)) : fd_ca(B);
    const sA = fd_tl(tlA), sB = fd_tl(tlB);
    const N = 8; const Ap = fd_pad(A, N), Bp = fd_pad(B, N), Rp = fd_pad(R, N);
    const c = fd_pa(R); const cands = [];
    const push = (arr) => { arr = arr.map(v => v || 0); if (arr.length > 6 && arr.slice(6).some(Boolean)) return; if (!fd_isZero(arr)) cands.push(fd_pa(arr)); };
    let ex, q, walk, why;
    if (kind === "add" || kind === "sub") {
      const sg = kind === "add" ? 1 : -1;
      [1, 2].forEach(d => { if (Ap[d] && Bp[d] && Rp[d]) { const R2 = Rp.slice(); R2[2 * d] += Rp[d]; R2[d] = 0; push(R2); } });
      const nzd = []; for (let d = N - 1; d >= 0; d--) if (Rp[d]) nzd.push(d);
      for (let i = 0; i + 1 < nzd.length; i++) { const hi = nzd[i], lo = nzd[i + 1]; const R2 = Rp.slice(); R2[hi] = Rp[hi] + Rp[lo]; R2[lo] = 0; push(R2); const R3 = Rp.slice(); R3[lo] = Rp[hi] + Rp[lo]; R3[hi] = 0; push(R3); }
      for (let d = 0; d < N; d++) if ((Ap[d] !== 0) !== (Bp[d] !== 0) && Rp[d]) { const R2 = Rp.slice(); R2[d] = 0; push(R2); }
      if (kind === "sub") {
        push(Ap.map((v, i) => v + Bp[i]));
        const top = Math.max.apply(null, Bp.map((v, i) => v ? i : -1)); const low = Math.min.apply(null, Bp.map((v, i) => v ? i : 99));
        push(Ap.map((v, i) => v + (i === top ? -Bp[i] : Bp[i])));
        push(Ap.map((v, i) => v + (i === low ? Bp[i] : -Bp[i])));
        push(Bp.map((v, i) => v - Ap[i]));
      } else {
        for (let d = 0; d < N; d++) if (Rp[d]) { const R2 = Rp.slice(); R2[d] = -Rp[d]; push(R2); }
      }
      ex = "(" + sA + ") " + (kind === "add" ? "+" : "−") + " (" + sB + ")";
      q = kind === "add" ? "Add. Write the answer in standard form." : "Subtract. Write the answer in standard form.";
      const merged = tlA.concat(kind === "add" ? tlB : fd_neg(tlB));
      const grouped = merged.map((t, i) => ({ t, i })).sort((x, y) => (y.t.d - x.t.d) || (x.i - y.i)).map(o => o.t);
      walk = [[ex, "Start here"]];
      if (kind === "sub") walk.push([fd_tl(merged), "Subtracting flips every sign in the second"]);
      walk.push([fd_tl(grouped), "Put like terms side by side"]);
      walk.push([c, "Add coefficients, keep the exponent"]);
      why = (kind === "sub" ? "Flip every sign in the second polynomial, then combine like terms: " : "Combine like terms, keeping each exponent: ") + c + ".";
    } else {
      const bn = A[0], an = A[1];
      for (let i = 0; i < 2; i++) for (let j = 0; j < Bp.length; j++) if (Ap[i] && Bp[j]) {
        const R2 = Rp.slice(); R2[i + j] -= Ap[i] * Bp[j]; push(R2);
        const R3 = Rp.slice(); R3[i + j] += (Ap[i] + Bp[j]) - Ap[i] * Bp[j]; push(R3);
      }
      push(fd_pmul([-bn, an], B)); push(fd_pmul([0, an], B)); push(fd_pmul([bn], B));
      const nzd = []; for (let d = N - 1; d >= 0; d--) if (Rp[d]) nzd.push(d);
      for (let i = 0; i + 1 < nzd.length; i++) { const hi = nzd[i], lo = nzd[i + 1]; const R2 = Rp.slice(); R2[hi] = Rp[hi] + Rp[lo]; R2[lo] = 0; push(R2); }
      const bs = fd_pa(A), ps = fd_pa(B);
      ex = "(" + bs + ")(" + ps + ")"; q = "Multiply. Write the answer in standard form.";
      const top = fd_tl([{ d: 1, v: an }]) + "(" + ps + ")" + (bn < 0 ? " − " : " + ") + Math.abs(bn) + "(" + ps + ")";
      const prods = fd_ca(B).map(t => ({ d: t.d + 1, v: t.v * an })).concat(fd_ca(B).map(t => ({ d: t.d, v: t.v * bn })));
      walk = [[ex, "Start here"], [top, "Each binomial term multiplies the whole polynomial"], [fd_tl(prods), "Multiply coefficients, add exponents"], [c, "Combine like terms"]];
      why = "Multiply every term by every term, then combine like terms: " + c + ".";
    }
    const f = fd_fin(c, cands, (k) => { const R2 = Rp.slice(); const d = nzd0(Rp); R2[d] += k * (k % 2 ? 1 : -1); return fd_pa(R2); });
    return { q, ex, c, w: f.w, why, walk, _fb: f.fb, _st: kind };
  }
  function nzd0(a) { for (let d = a.length - 1; d >= 0; d--) if (a[d]) return d; return 0; }

  // =====================================================================
  // Skill 4: divide polynomials
  // =====================================================================
  function fd_ldiv(arr, a, b) {
    const n = arr.length - 1; const cur = arr.slice(); const q = new Array(Math.max(n, 0)).fill(0); const st = [];
    for (let i = n; i >= 1; i--) {
      const c = cur[i]; if (c % a !== 0) return null; const qi = c / a; q[i - 1] = qi;
      cur[i] -= qi * a; cur[i - 1] -= qi * b; st.push({ i, c, qi, rest: cur.slice(0, i) });
    }
    return { q, r: cur[0], st };
  }
  // Synthetic division table, filled one column at a time (upto = bottom cells filled; the newest column is highlighted).
  // Uses the .fsyn CSS from index.html. miss[i] marks a 0 written for a missing power (red).
  const fd_p = (v) => v < 0 ? "(" + fd_n(v) + ")" : "" + v;
  function fd_synRow(k, co) { const B = []; co.forEach((c, i) => B.push(i ? c + B[i - 1] * k : c)); return B; }
  function fd_syn(k, co, upto, miss) {
    const B = fd_synRow(k, co); const n = co.length; const cur = upto - 1;
    const td = (v, cl) => "<td" + (cl ? ' class="' + cl + '"' : "") + ">" + v + "</td>";
    const cls = (i, base) => [base, i === cur && upto > 0 ? "on" : ""].filter(Boolean).join(" ");
    let h = '<table class="fsyn"><tr>' + td(fd_n(k), "k") + co.map((c, i) => td(fd_n(c), cls(i, miss && miss[i] ? "z" : ""))).join("") + "</tr>";
    h += "<tr><td></td>" + co.map((_, i) => td(i >= 1 && i < upto ? fd_n(B[i - 1] * k) : "", cls(i, ""))).join("") + "</tr>";
    h += '<tr class="b"><td></td>' + co.map((_, i) => td(i < upto ? fd_n(B[i]) : "", cls(i, i === n - 1 && i < upto ? "r" : ""))).join("") + "</tr></table>";
    return h;
  }
  const fd_dstr = (a, b) => fd_tl([{ d: 1, v: a }, { d: 0, v: b }].filter(t => t.v));
  function fd_dfmt(cd) {
    const q = cd.q; if (fd_isZero(q)) return null;
    const s = fd_pa(q); if (!cd.r) return s;
    return s + (cd.r < 0 ? " − " : " + ") + Math.abs(cd.r) + (cd.plain ? "" : "/(" + fd_dstr(cd.dv.a, cd.dv.b) + ")");
  }
  function fd_dval(cd, x) { return fd_ev(cd.q, x) + (cd.plain ? cd.r : cd.r / (cd.dv.a * x + cd.dv.b)); }
  function fd_genDiv(tier) {
    const kind = tier === 0 ? "syn0" : tier === 1 ? "syn1" : (Math.random() < 0.5 ? "ph" : "long");
    let arr, a = 1, b;
    if (kind === "syn0") { const k = fd_r(1, 3); b = -k; arr = fd_pmul([b, 1], [fd_nz(-9, 9), fd_r(1, 3)]); }
    else if (kind === "syn1") {
      const k = fd_r(1, 3) * (Math.random() < 0.5 ? -1 : 1); b = -k;
      arr = fd_pmul([b, 1], [fd_nz(-6, 6), fd_nz(-6, 6), fd_r(1, 3)]); arr[0] += (Math.random() < 0.35 ? 0 : fd_nz(-9, 9));
    } else if (kind === "ph") {
      // cubic with one missing term, small k, small remainder
      for (let tries = 0; tries < 2000; tries++) {
        const k = fd_r(1, 3) * (Math.random() < 0.5 ? -1 : 1); b = -k;
        const gap = fd_r(1, 2); arr = [fd_nz(-5, 5), gap === 1 ? 0 : fd_nz(-5, 5), gap === 2 ? 0 : fd_nz(-5, 5), fd_r(1, 2)];
        const T0 = fd_ldiv(arr, 1, b); if (Math.abs(T0.r) <= 9 && T0.q.every(v => Math.abs(v) <= 15)) break;
      }
    } else {
      a = 2; b = fd_pick([1, -1]); arr = fd_pmul([b, 2], [fd_nz(-4, 4), fd_nz(-4, 4), fd_r(1, 2)]); arr[0] += (Math.random() < 0.2 ? 0 : fd_nz(-5, 5));
    }
    const D = fd_ldiv(arr, a, b); const dv = { a, b };
    const right = { q: D.q, r: D.r, dv }; const c = fd_dfmt(right);
    const samples = [2.5, 6.5, 9.25]; const same = (cd) => samples.every(x => Math.abs(fd_dval(cd, x) - fd_dval(right, x)) < 1e-9);
    const cds = [];
    const addc = (cd) => { if (cd && !same(cd)) cds.push(cd); };
    const via = (aa, bb, dvv) => { const L = fd_ldiv(arr, aa, bb); return L ? { q: L.q, r: L.r, dv: dvv || dv } : null; };
    if (a === 1) {
      addc(via(1, -b));
      if (arr.some(v => v === 0)) { const L = fd_ldiv(arr.filter(v => v !== 0), 1, b); if (L) addc({ q: L.q, r: L.r, dv }); }
      if (D.r) { addc({ q: D.q, r: D.r, dv, plain: true }); addc({ q: D.q, r: -D.r, dv }); }
      addc({ q: [D.r].concat(D.q), r: 0, dv }); addc({ q: D.q.slice(1), r: D.r, dv });
      addc(via(1, -1));
    } else {
      addc(via(2, -b)); addc(via(1, b)); addc({ q: D.q, r: D.r, dv: { a: 1, b } });
      addc({ q: D.q.map(v => 2 * v), r: D.r, dv });
      if (D.r) { addc({ q: D.q, r: -D.r, dv }); addc({ q: D.q, r: 0, dv }); addc({ q: D.q, r: D.r, dv, plain: true }); }
    }
    const f = fd_fin(c, cds.map(fd_dfmt), (k) => { const q2 = D.q.slice(); q2[0] += k; return fd_dfmt({ q: q2, r: D.r, dv }); });
    const dstr = fd_dstr(a, b);
    const ex = "(" + fd_pa(arr) + ") ÷ (" + dstr + ")";
    const q = a === 1 ? "Divide. Write any remainder over the divisor." : "Divide using long division. Write any remainder over the divisor.";
    let walk;
    if (a === 1) {
      const k = -b; const co = []; for (let d = arr.length - 1; d >= 0; d--) co.push(arr[d]);
      const miss = co.map((v, i) => v === 0 && i > 0);
      const B = fd_synRow(k, co);
      walk = [[dstr + " = 0  →  x = " + fd_n(k) + "<br>k = " + fd_n(k), "k is the number that makes the divisor 0"],
        [fd_syn(k, co, 1, miss) + "Coefficients: " + co.map(fd_n).join(FD_EM), miss.some(Boolean) ? "Missing powers get a red 0. Drop the first" : "Write the coefficients. Drop the first one down"]];
      for (let i = 1; i < co.length; i++)
        walk.push([fd_syn(k, co, i + 1, miss) + fd_n(B[i - 1]) + " · " + fd_p(k) + " = " + fd_n(B[i - 1] * k) + ",  " + fd_n(co[i]) + " + " + fd_p(B[i - 1] * k) + " = " + fd_n(B[i]),
          i === co.length - 1 ? "Times k, add. The last number is the remainder" : "Times k, then add down the column"]);
      walk.push([B.slice(0, -1).map(fd_n).join(FD_EM) + " | " + fd_n(D.r) + "  →  " + fd_pa(D.q) + (D.r ? ", remainder " + fd_n(D.r) : ""), "Bottom row = answer, one power lower"]);
      walk.push([c, D.r ? "Write the remainder over the divisor" : "No remainder, so the answer is exact"]);
    } else {
      walk = [[ex, "Set up long division"]];
      D.st.forEach(s => {
        const lt = fd_tl([{ d: s.i, v: s.c }]); const qt = fd_tl([{ d: s.i - 1, v: s.qi }]);
        walk.push([lt + " ÷ " + (a === 1 ? "x" : a + "x") + " = " + qt + ";  subtract " + qt + "(" + dstr + ") → " + fd_pa(s.rest), "Divide, multiply, subtract"]);
      });
      walk.push([c, D.r ? "The remainder goes over the divisor" : "No remainder, so the answer is exact"]);
    }
    return { q, ex, c, w: f.w, why: D.r ? "The quotient is " + fd_pa(D.q) + " with remainder " + fd_n(D.r) + "." : "It divides evenly: the quotient is " + fd_pa(D.q) + ".", walk, _fb: f.fb, _st: kind };
  }

  // =====================================================================
  // Lightning makers
  // =====================================================================
  const fd_tf = (s, t, why) => ({ s, t, why });
  function fd_ltEv() {
    return [
      () => { const b = fd_r(1, 4), n = fd_r(2, 5); const val = Math.pow(-b, n); const shown = Math.random() < 0.5 ? val : -val;
        return fd_tf("(" + fd_n(-b) + ")" + FD_SUP[n] + " = " + fd_n(shown), shown === val, "An even power of a negative is positive; an odd power stays negative."); },
      () => { const arr = [fd_nz(-9, 9), fd_nz(-6, 6), fd_r(1, 4)]; const x = fd_r(1, 4); const right = fd_ev(arr, x);
        const shown = Math.random() < 0.5 ? right : right - arr[2] * x * x + (arr[2] + x * x);
        return fd_tf("f(x) = " + fd_pa(arr) + ", so f(" + x + ") = " + fd_n(shown), shown === right, "f(" + x + ") = " + fd_n(right) + ": power first, then multiply."); },
      () => { const arr = [fd_nz(-9, 9), fd_nz(-6, 6), 0, fd_r(1, 3)]; const x = -fd_r(1, 3); const right = fd_ev(arr, x);
        const bad = arr[3] * Math.abs(Math.pow(x, 3)) + arr[1] * x + arr[0]; const shown = Math.random() < 0.5 ? right : bad;
        return fd_tf("f(x) = " + fd_pa(arr) + ", so f(" + fd_n(x) + ") = " + fd_n(shown), shown === right, "f(" + fd_n(x) + ") = " + fd_n(right) + ": (" + fd_n(x) + ")³ is negative."); },
      () => { const arr = [fd_nz(-9, 9), fd_nz(-6, 6), fd_r(1, 5)]; const shown = Math.random() < 0.5 ? arr[0] : arr[2];
        return fd_tf("For f(x) = " + fd_pa(arr) + ", f(0) = " + fd_n(shown), shown === arr[0], "Plugging in 0 kills every x term, so f(0) is the constant: " + fd_n(arr[0]) + "."); },
      () => { const arr = [fd_nz(-9, 9), fd_nz(-6, 6), fd_r(1, 5), fd_nz(1, 4)]; const sum = arr.reduce((s, v) => s + v, 0); const shown = Math.random() < 0.5 ? sum : sum - arr[0];
        return fd_tf("For f(x) = " + fd_pa(arr) + ", f(1) = " + fd_n(shown), shown === sum, "1 to any power is 1, so f(1) is the sum of the coefficients: " + fd_n(sum) + "."); },
      () => { const b = fd_r(2, 5); const t = Math.random() < 0.5; const s = t ? "(−" + b + ")² = " + b * b : "−" + b + "² = " + b * b; const val = t ? Math.pow(-b, 2) : -Math.pow(b, 2);
        return fd_tf(s, val === b * b, "(−" + b + ")² = " + b * b + ", but −" + b + "² = −" + b * b + "."); },
      () => { const x = -fd_r(1, 3); const m = fd_r(1, 4); const arr = [0, -fd_r(1, 4), 0, m]; const right = fd_ev(arr, x); const shown = Math.random() < 0.5 ? right : -right;
        return fd_tf("f(x) = " + fd_pa(arr) + ", so f(" + fd_n(x) + ") = " + fd_n(shown), shown === right, "f(" + fd_n(x) + ") = " + fd_n(right) + "."); }
    ];
  }
  function fd_ltEnd() {
    const rp = () => { const deg = fd_r(2, 5); const o = { nlow: fd_r(1, 2), maxLead: 6, neg: true }; const std = fd_fendPoly(deg, o); return { deg, std, given: fd_scramble(std) }; };
    return [
      () => { const p = rp(); const shown = Math.random() < 0.5 ? p.deg : (Math.random() < 0.5 ? p.given[0].d : p.given.length);
        return fd_tf("f(x) = " + fd_tl(p.given) + " has degree " + shown, shown === p.deg, "The degree is the biggest exponent: " + p.deg + "."); },
      () => { const p = rp(); const shown = Math.random() < 0.5 ? p.deg : p.given[0].d;
        return fd_tf("f(x) = " + fd_tl(p.given) + " is a " + FD_NAMES[shown], shown === p.deg, "Degree " + p.deg + " is a " + FD_NAMES[p.deg] + "."); },
      () => { const p = rp(); const lead = p.std[0]; const shown = Math.random() < 0.5 ? lead : p.given[0];
        return fd_tf("The leading coefficient of " + fd_tl(p.given) + " is " + fd_n(shown.v), shown.v === lead.v, "Standard form starts " + fd_tl([lead]) + ", so it is " + fd_n(lead.v) + "."); },
      () => { const deg = fd_r(2, 5); const c = fd_nz(-4, 4); const left = Math.random() < 0.5; const LR = fd_endLR(deg, c > 0); const shown = Math.random() < 0.5 ? "+∞" : "−∞"; const real = left ? LR[0] : LR[1];
        return fd_tf("Degree " + deg + ", leading coefficient " + fd_n(c) + ": as x → " + (left ? "−∞" : "+∞") + ", f(x) → " + shown, shown === real, "Even degree: ends match. Odd: opposite. Positive lead: right end up."); },
      () => { const deg = fd_r(1, 5); const same = Math.random() < 0.5;
        return fd_tf("Degree " + deg + ": both ends point " + (same ? "the same way" : "opposite ways"), same === (deg % 2 === 0), "Even degrees have matching ends; odd degrees have opposite ends."); },
      () => { const p = rp(); const std = fd_tl(p.std); const asc = fd_tl(p.std.slice().reverse()); const shown = Math.random() < 0.5 ? std : asc;
        return fd_tf(fd_tl(p.given) + "  →  standard form: " + shown, shown === std, "Standard form puts the biggest exponent first."); },
      () => { const p = rp(); const n = p.given.length; const t = n === p.deg;
        return fd_tf("f(x) = " + fd_tl(p.given) + " has " + n + " terms, so its degree is " + n, t, "Degree is the biggest exponent (" + p.deg + "), not the number of terms."); }
    ];
  }
  function fd_ltOps() {
    return [
      () => { const a = fd_r(2, 8), b = fd_r(2, 8); const sameExp = Math.random() < 0.5; return fd_tf(a + "x² + " + b + "x² = " + (a + b) + "x" + (sameExp ? "²" : "⁴"), sameExp, "Adding like terms adds coefficients; the exponent stays the same."); },
      () => { const d1 = fd_r(1, 3); const d2 = Math.random() < 0.5 ? d1 : d1 + 1; const a = fd_r(2, 8), b = fd_r(2, 8);
        return fd_tf(a + fd_xp(d1) + " + " + b + fd_xp(d2) + " = " + (a + b) + fd_xp(d1), d1 === d2, "Only terms with the same exponent combine."); },
      () => { const A = fd_rpoly(2, 3, -6, 6), B = fd_rpoly(2, 3, -6, 6); const right = A.map((v, i) => v - B[i]); const bad = A.map((v, i) => v + B[i]);
        const shown = Math.random() < 0.5 ? right : bad; if (fd_isZero(right) || fd_isZero(bad)) return fd_tf("x² − x² = 0", true, "Same terms cancel.");
        return fd_tf("(" + fd_pa(A) + ") − (" + fd_pa(B) + ") = " + fd_pa(shown), fd_pa(shown) === fd_pa(right), "Flip every sign in the second polynomial: " + fd_pa(right) + "."); },
      () => { const a = fd_r(1, 6), b = fd_r(1, 6); const mids = [a + b, a * b]; const s = Math.random() < 0.5 ? a + b : a * b; const prod = fd_pmul([a, 1], [b, 1]);
        return fd_tf("(x + " + a + ")(x + " + b + ") = x² + " + s + "x + " + a * b, s === prod[1], "The middle term adds the two cross products: " + prod[1] + "x."); },
      () => { const A = [fd_nz(-9, 9), fd_nz(-9, 9)]; const right = [-A[0], -A[1]]; const bad = [A[0], -A[1]]; const shown = Math.random() < 0.5 ? right : bad;
        return fd_tf("−(" + fd_pa(A) + ") = " + fd_pa(shown), fd_pa(shown) === fd_pa(right), "The minus flips every term, including the last."); },
      () => { const na = fd_r(2, 3), nb = fd_r(2, 3); const shown = Math.random() < 0.5 ? na * nb : na + nb;
        return fd_tf("A polynomial with " + na + " terms times one with " + nb + " terms makes " + shown + " products before combining", shown === na * nb, "Every term meets every term: " + na + " × " + nb + " = " + na * nb + "."); },
      () => { const d = fd_pick([[1, 2], [1, 3], [1, 4]]); const sh = Math.random() < 0.5 ? d[0] + d[1] : d[0] * d[1];
        return fd_tf(fd_xp(d[0]) + " · " + fd_xp(d[1]) + " = x" + FD_SUP[sh], sh === d[0] + d[1], "Multiplying adds the exponents: " + (d[0] + d[1]) + "."); }
    ];
  }
  function fd_ltDiv() {
    const mk = (k, deg) => { const q = []; for (let i = 0; i < deg; i++) q.push(i === deg - 1 ? fd_r(1, 3) : fd_nz(-5, 5)); return q; };
    return [
      () => { const b = fd_nz(-6, 6); const shown = Math.random() < 0.5 ? -b : b; return fd_tf("To divide by " + fd_dstr(1, b) + ", use k = " + fd_n(shown), shown === -b, "x " + (b < 0 ? "−" : "+") + " " + Math.abs(b) + " means k = " + fd_n(-b) + "."); },
      () => { const c1 = fd_r(1, 3), c2 = fd_nz(-6, 6), c3 = fd_nz(-6, 6); const full = [c1, 0, c2, c3].map(fd_n).join(" "); const bad = [c1, c2, c3].map(fd_n).join(" "); const t = Math.random() < 0.5;
        return fd_tf(fd_pa([c3, c2, 0, c1]) + ": synthetic row " + (t ? full : bad), t, "The missing x² needs a 0 placeholder."); },
      () => { const k = fd_nz(-4, 4); const q = mk(0, 2); const rr = Math.random() < 0.5 ? 0 : fd_nz(-6, 6); const arr = fd_pmul([-k, 1], q); arr[0] += rr; const L = fd_ldiv(arr, 1, -k);
        const shownq = Math.random() < 0.5 ? L.q : fd_ldiv(arr, 1, k).q; const t = fd_pa(shownq) === fd_pa(L.q);
        return fd_tf("(" + fd_pa(arr) + ") ÷ (" + fd_dstr(1, -k) + ") has quotient " + fd_pa(shownq), t, "Use k = " + k + " in synthetic division: quotient " + fd_pa(L.q) + "."); },
      () => { const n = fd_r(3, 4); const sh = Math.random() < 0.5 ? n - 1 : n; return fd_tf("Dividing a degree " + n + " polynomial by x − 2 gives a quotient of degree " + sh, sh === n - 1, "Dividing by a degree 1 divisor lowers the degree by 1."); },
      () => { const k = fd_nz(-4, 4); const q = mk(0, 2); const rr = Math.random() < 0.5 ? 0 : fd_nz(-6, 6); const arr = fd_pmul([-k, 1], q); arr[0] += rr;
        const L = fd_ldiv(arr, 1, -k); const shown = Math.random() < 0.5 ? L.r : fd_ldiv(arr, 1, k).r;
        return fd_tf("(" + fd_pa(arr) + ") ÷ (" + fd_dstr(1, -k) + ") has remainder " + fd_n(shown), shown === L.r, "The remainder is the last number in the synthetic row: " + fd_n(L.r) + "."); },
      () => { const k = fd_nz(-4, 4); const q = mk(0, 2); const rr = Math.random() < 0.5 ? 0 : fd_nz(-6, 6); const arr = fd_pmul([-k, 1], q); arr[0] += rr;
        const L = fd_ldiv(arr, 1, -k); const claim = Math.random() < 0.5;
        return fd_tf("(" + fd_pa(arr) + ") ÷ (" + fd_dstr(1, -k) + ") leaves remainder " + fd_n(L.r) + ", so " + fd_dstr(1, -k) + (claim ? " is" : " is not") + " a factor", claim === (L.r === 0), "A factor divides evenly: the remainder must be 0."); },
      () => { const a = fd_pick([2, 3]); const qd = fd_r(2, 3); const cq = fd_nz(1, 4); const c = a * cq; const right = fd_tl([{ d: qd - 1, v: cq }]); const bad = Math.random() < 0.5 ? fd_tl([{ d: qd - 1, v: c }]) : fd_tl([{ d: qd, v: cq }]);
        const shown = Math.random() < 0.5 ? right : bad;
        return fd_tf(fd_tl([{ d: qd, v: c }]) + " ÷ " + a + "x = " + shown, shown === right, "Divide the coefficients and subtract 1 from the exponent: " + right + "."); },
      () => { const k = fd_nz(-4, 4); const q = mk(0, 2); const arr = fd_pmul([-k, 1], q); arr[0] += fd_nz(-6, 6); const L = fd_ldiv(arr, 1, -k); const shown = Math.random() < 0.5 ? L.r : L.q[0];
        return fd_tf("Dividing by " + fd_dstr(1, -k) + ", the remainder of " + fd_pa(arr) + " is " + fd_n(shown), shown === L.r, "The remainder equals f(" + k + ") = " + fd_n(L.r) + "."); }
    ];
  }

  // =====================================================================
  // Lessons
  // =====================================================================
  const fd_chk = (q, o, a, why) => ({ q, o, a, why });
  const fd_endOpts = (a, b) => { const all = []; ["+∞", "−∞"].forEach(L => ["+∞", "−∞"].forEach(R => all.push(fd_endStr(L, R)))); return all; };
  const LESSON_END = fd_endLR(4, false);
  const EOPT = [fd_endStr("+∞", "+∞"), fd_endStr("+∞", "−∞"), fd_endStr(LESSON_END[0], LESSON_END[1]), fd_endStr("−∞", "+∞")];

  const U = { skills: [
    {
      key: "fpev", tag: "Evaluate polynomials", hw: "#33-34",
      rule: "Put the number in for every <b>x</b>, in parentheses. Do the <b>powers</b> first, then multiply, then add. A negative to an <b>even</b> power is positive; to an <b>odd</b> power it stays negative.",
      ex: "f(x) = 2x³ + 5x − 4, x = 2<br>= 2(8) + 10 − 4<br>= 22",
      gen: fd_genEv,
      lessons: [
        { hw: "Final #33 · Evaluate", t: "Plug in and compute", rule: "Replace every x with the number. Powers first, then multiply, then add and subtract.",
          prob: "f(x) = 2x² + 3x − 5, x = 3",
          steps: [["f(3) = 2(3)² + 3(3) − 5", "Put 3 in for every x"], ["= 2(9) + 3(3) − 5", "Do the power first"], ["= 18 + 9 − 5", "Multiply"], ["= 22", "Add and subtract"]],
          chk: fd_chk("Evaluate f(x) = 3x² + x − 2 for x = 2", ["12", "16", "10", "36"], 0, "3(4) + 2 − 2 = 12.") },
        { hw: "Final #34 · Negative x", t: "Negative inputs and powers", rule: "Wrap a negative input in parentheses. An even power makes it positive; an odd power keeps the minus.",
          prob: "f(x) = x⁴ + 3x³ − 5, x = −2",
          steps: [["f(−2) = (−2)⁴ + 3(−2)³ − 5", "Wrap the negative in parentheses"], ["= 16 + 3(−8) − 5", "Even power positive, odd power negative"], ["= 16 − 24 − 5", "Multiply"], ["= −13", "Add and subtract"]],
          chk: fd_chk("Evaluate f(x) = x⁴ − 2x² + 1 for x = −3", ["64", "−98", "100", "63"], 0, "(−3)⁴ = 81 and −2(9) = −18, so 81 − 18 + 1 = 64.") }
      ],
      lt: fd_ltEv()
    },
    {
      key: "fend", tag: "Degree and end behavior", hw: "#31-32",
      rule: "Write the terms with the biggest exponent first. That exponent is the <b>degree</b>; its coefficient is the <b>leading coefficient</b>. Even degree: both ends match. Odd: they go opposite ways. Positive lead: the right end goes up.",
      ex: "3x⁴ + 18x² + 2x − 15<br>degree 4, quartic, leading coefficient 3<br>both ends up",
      gen: fd_genEnd,
      lessons: [
        { hw: "Final #31-32 · Degree", t: "Standard form, degree, name", rule: "Put the biggest exponent first. That exponent is the degree. Its coefficient is the leading coefficient.",
          prob: "f(x) = 5x + 2x³ − 7",
          steps: [["f(x) = 5x + 2x³ − 7", "The terms are out of order"], ["f(x) = 2x³ + 5x − 7", "Write the biggest exponent first"], ["Degree = 3", "The first exponent is the degree"], ["Leading coefficient = 2", "The number in front of it"], ["Type: cubic", "Degree 3 is a cubic"]],
          chk: fd_chk("What is the degree of f(x) = 4x + 9x⁵ − 2x²?", ["5", "1", "3", "9"], 0, "The biggest exponent is 5, even though 4x is written first.") },
        { hw: "Final #31-32 · Ends", t: "How the ends behave", rule: "Only the leading term decides the ends. Even degree: ends match. Odd degree: ends go opposite ways. Positive lead: right end up.",
          prob: "f(x) = −2x³ + 5x − 1",
          steps: [["Leading term: −2x³", "The biggest exponent decides the ends"], ["Degree 3 is odd", "Odd: the ends go opposite ways"], ["Leading coefficient −2 is negative", "Negative: the right end goes down"], [fd_endStr("+∞", "−∞"), "Left end up, right end down"]],
          chk: fd_chk("Describe the end behavior of f(x) = −x⁴ + 3x − 2", EOPT, 2, "Degree 4 is even, so the ends match. The lead is negative, so both go down.") }
      ],
      lt: fd_ltEnd()
    },
    {
      key: "fpops", tag: "Add, subtract, multiply", hw: "#35-37",
      rule: "<b>Add:</b> combine like terms and keep the exponent. <b>Subtract:</b> flip the sign of every term in the second polynomial first. <b>Multiply:</b> every term times every term, adding exponents, then combine.",
      ex: "(3x − 2)(x² + 2x)<br>= 3x³ + 6x² − 2x² − 4x<br>= 3x³ + 4x² − 4x",
      gen: fd_genOps,
      lessons: [
        { hw: "Final #35-36 · Add and subtract", t: "Combine like terms", rule: "To subtract, flip every sign in the second polynomial. Then combine like terms. The exponents stay the same.",
          prob: "(5x² + 3x − 2) − (2x² − 4x + 1)",
          steps: [["(5x² + 3x − 2) − (2x² − 4x + 1)", "Subtract the second polynomial"], ["5x² + 3x − 2 − 2x² + 4x − 1", "Flip the sign of every term"], ["(5x² − 2x²) + (3x + 4x) + (−2 − 1)", "Group like terms"], ["3x² + 7x − 3", "Combine; exponents stay the same"]],
          chk: fd_chk("Subtract (4x² + x) − (x² − 3x)", ["3x² + 4x", "3x² − 2x", "5x² + 4x", "3x⁴ + 4x"], 0, "4x² − x² = 3x² and x + 3x = 4x.") },
        { hw: "Final #37 · Multiply", t: "Every term meets every term", rule: "Give each term of the first factor a turn on the whole second factor. Multiply coefficients, add exponents, then combine like terms.",
          prob: "(2x + 3)(x² + 4x)",
          steps: [["2x(x² + 4x) + 3(x² + 4x)", "Each binomial term multiplies everything"], ["2x³ + 8x² + 3x² + 12x", "Multiply coefficients, add exponents"], ["2x³ + 11x² + 12x", "Combine like terms"]],
          chk: fd_chk("Multiply (x + 2)(x² + 3x)", ["x³ + 5x² + 6x", "x³ + 3x² + 6x", "x³ + 5x² + 5x", "x³ + 5x² + 6"], 0, "x³ + 3x² + 2x² + 6x = x³ + 5x² + 6x.") }
      ],
      lt: fd_ltOps()
    },
    {
      key: "fdiv", tag: "Divide polynomials", hw: "#38-40",
      rule: "Divide by <b>x − k</b> with synthetic division: k makes the divisor 0 (for x + 4, k = −4). Write 0 for missing terms, then drop, times k, add. The last number is the remainder, written r/(divisor). For a divisor like <b>2x + 1</b>, use long division.",
      ex: "(x² + 5x − 6) ÷ (x − 1)<br>k = 1: 1 6 | 0<br>= x + 6",
      gen: fd_genDiv,
      lessons: [
        { hw: "Final #39-40 · Synthetic division", t: "Synthetic division: drop, times, add", added: 1,
          rule: "Find k, the number that makes the divisor 0. Then repeat three moves: <b>drop</b>, <b>times k</b>, <b>add</b>. The bottom row is the answer, one power lower.",
          prob: "(x² + 5x + 6) ÷ (x + 2)",
          steps: [["x + 2 = 0  →  x = −2<br>k = −2", "k makes the divisor 0. Flip the sign"],
            [fd_syn(-2, [1, 5, 6], 0), "Write k, then the coefficients"],
            [fd_syn(-2, [1, 5, 6], 1), "Drop: bring the first number straight down"],
            [fd_syn(-2, [1, 5, 6], 2) + "1 · (−2) = −2,  5 + (−2) = 3", "Times k, write it under. Add down"],
            [fd_syn(-2, [1, 5, 6], 3) + "3 · (−2) = −6,  6 + (−6) = 0", "Same two moves again. Last number = remainder"],
            ["1  3 | 0  →  x + 3", "Bottom row = answer, one power lower"],
            ["(x + 2)(x + 3) = x² + 5x + 6", "Check: multiply back to the start"]],
          chk: fd_chk("Divide (x² + 7x + 10) ÷ (x + 5)", ["x + 2", "x + 12", "x − 2", "x + 2 + 20/(x + 5)"], 0, "k = −5: drop 1, 1 · (−5) = −5, 7 − 5 = 2, 2 · (−5) = −10, 10 − 10 = 0.") },
        { hw: "Final #39-40 · Synthetic division", t: "Missing powers and remainders", rule: "Write 0 for every missing power, or the columns slip. A last number that is not 0 is the remainder: write it over the divisor.",
          prob: "(x³ − 4x + 5) ÷ (x + 2)",
          steps: [["x + 2 = 0  →  k = −2", "Divisor x + 2 means k = −2"],
            [fd_syn(-2, [1, 0, -4, 5], 0, [0, 1, 0, 0]) + "x³ + 0x² − 4x + 5", "No x² term, so write a red 0"],
            [fd_syn(-2, [1, 0, -4, 5], 2, [0, 1, 0, 0]), "Drop the 1. Times −2, add: −2"],
            [fd_syn(-2, [1, 0, -4, 5], 4, [0, 1, 0, 0]), "Keep going: times −2, add"],
            ["1  −2  0 | 5  →  x² − 2x + 0, remainder 5", "Last number is the remainder"],
            ["x² − 2x + 5/(x + 2)", "Write the remainder over the divisor"]],
          chk: fd_chk("Divide (x² + 2x − 3) ÷ (x + 3)", ["x − 1", "x + 5 + 12/(x + 3)", "x + 1", "x − 5"], 0, "k = −3: the row is 1, −1, 0. Quotient x − 1, no remainder.") },
        { hw: "Final #38 · Long division", t: "Long division by 2x + 1", rule: "Divide the first terms, multiply back, subtract, and repeat. The divisor 2x + 1 is not x − k, so synthetic division does not apply directly.",
          prob: "(4x³ − 8x² + 3x − 4) ÷ (2x + 1)",
          steps: [["(4x³ − 8x² + 3x − 4) ÷ (2x + 1)", "Set up long division"], ["4x³ ÷ 2x = 2x²;  subtract 2x²(2x + 1) → −10x² + 3x − 4", "Divide, multiply, subtract"], ["−10x² ÷ 2x = −5x;  subtract −5x(2x + 1) → 8x − 4", "Repeat with what is left"], ["8x ÷ 2x = 4;  subtract 4(2x + 1) → −8", "Repeat again"], ["2x² − 5x + 4 − 8/(2x + 1)", "The remainder goes over the divisor"]],
          chk: fd_chk("Divide (2x² + 5x + 3) ÷ (2x + 1)", ["x + 2 + 1/(2x + 1)", "x + 2 + 1/(x + 1)", "2x + 4 + 1/(2x + 1)", "x + 2 − 1/(2x + 1)"], 0, "x · (2x + 1), then 2 · (2x + 1), leaves remainder 1.") }
      ],
      lt: fd_ltDiv()
    }
  ] };

  (window.RRFin = window.RRFin || { units: [] }).units.push(U);
  if (typeof module !== "undefined") module.exports = U;
})();
